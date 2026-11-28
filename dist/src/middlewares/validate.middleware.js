import { AppError } from "../utils/AppError.js";
export function validate(schemas) {
    return (req, res, next) => {
        const errors = [];
        if (schemas.body) {
            const result = schemas.body.safeParse(req.body ?? {});
            if (!result.success) {
                errors.push(...result.error.issues.map((issue) => ({
                    location: "body",
                    field: issue.path.join("."),
                    message: issue.message,
                })));
            }
            else {
                // Save cleaned/trimmed data back onto req.body (unknown keys are stripped)
                req.body = result.data;
            }
        }
        if (schemas.params) {
            const result = schemas.params.safeParse(req.params);
            if (!result.success) {
                errors.push(...result.error.issues.map((issue) => ({
                    location: "params",
                    field: issue.path.join("."),
                    message: issue.message,
                })));
            }
            else {
                Object.assign(req.params, result.data);
            }
        }
        if (schemas.query) {
            const result = schemas.query.safeParse(req.query);
            if (!result.success) {
                errors.push(...result.error.issues.map((issue) => ({
                    location: "query",
                    field: issue.path.join("."),
                    message: issue.message,
                })));
            }
            else {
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
//# sourceMappingURL=validate.middleware.js.map