import { Response, Request, NextFunction } from "express";
import { ZodError, ZodIssue } from "zod";
import { logger } from "../lib/logger";
import { Apperror } from "../errors/Apperror";

export function errorHandler(
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
): void {
    logger.error(`Error: ${err.message} | Stack: ${err.stack}`);

    if (err instanceof ZodError) {
        const formattedErrors = err.issues.map((issue: ZodIssue) => ({
            field: issue.path.join('.'),
            message: issue.message
        }));

        res.status(400).json({
            success: false,
            message: "Validation Error",
            errors: formattedErrors
        });
        return;
    }

    if (err instanceof Apperror) {
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            ...(err.errors ? { errors: err.errors } : {})
        });
        return;
    }

    if (err instanceof SyntaxError && 'status' in err && (err as any).status === 400) {
        res.status(400).json({
            success: false,
            message: "Invalid JSON payload"
        });
        return;
    }

    res.status(500).json({
        success: false,
        message: 'Internal server error'
    });
}