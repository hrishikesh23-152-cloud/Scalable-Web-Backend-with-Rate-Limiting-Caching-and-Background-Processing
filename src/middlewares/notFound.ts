import { Response, Request, NextFunction } from "express";
import { NotFoundError } from "../errors/Apperror";

export function notFound(
    _req: Request,
    _res: Response,
    next: NextFunction
): void {
    next(new NotFoundError("Route not found"));
}