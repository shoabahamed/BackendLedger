import type { Request, Response, NextFunction, RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/AppError.ts";

interface ValidateSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

interface ValidationErrorItem {
  location: "body" | "params" | "query";
  field: string;
  message: string;
}

export function validate(schemas: ValidateSchemas): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: ValidationErrorItem[] = [];

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body ?? {});
      if (!result.success) {
        errors.push(
          ...result.error.issues.map((issue) => ({
            location: "body" as const,
            field: issue.path.join("."),
            message: issue.message,
          })),
        );
      } else {
        // Save cleaned/trimmed data back onto req.body (unknown keys are stripped)
        req.body = result.data;
      }
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        errors.push(
          ...result.error.issues.map((issue) => ({
            location: "params" as const,
            field: issue.path.join("."),
            message: issue.message,
          })),
        );
      } else {
        Object.assign(req.params, result.data);
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        errors.push(
          ...result.error.issues.map((issue) => ({
            location: "query" as const,
            field: issue.path.join("."),
            message: issue.message,
          })),
        );
      } else {
        // Express 5: req.query is read-only, so store validated query on res.locals
        res.locals.query = result.data;
      }
    }

    if (errors.length > 0) {
      next(new AppError("Validation failed", 400, errors));
      return;
    }

    next();
  };
}