import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";
import { ZodError } from "zod";
export const errorHandler = (err, req, res, next) => {
    const isDev = env.NODE_ENV === "dev";
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            statusCode: err.statusCode,
            message: err.message,
            ...(err.errors !== undefined && { errors: err.errors }),
            ...(isDev && { stack: err.stack }),
        });
        return;
    }
    // 2. Safety net: in case schema.parse() directly somewhere
    if (err instanceof ZodError) {
        res.status(400).json({
            success: false,
            statusCode: 400,
            message: "Validation failed",
            errors: err.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            })),
            ...(isDev && { stack: err.stack }),
        });
        return;
    }
    const fallbackError = err instanceof Error ? err : new Error("Internal Server Error");
    res.status(500).json({
        success: false,
        statusCode: 500,
        message: isDev ? fallbackError.message : "Internal Server Error",
        ...(isDev && { stack: fallbackError.stack }),
    });
};
//# sourceMappingURL=errorHandler.js.map