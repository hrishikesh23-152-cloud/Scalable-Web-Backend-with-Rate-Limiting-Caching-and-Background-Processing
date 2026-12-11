export class Apperror extends Error {
    public readonly statusCode: number;
    public readonly isOperational: boolean;
    public readonly errors?: any[];

    constructor(statusCode: number, message: string, errors?: any[], isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        this.errors = errors;
        Object.setPrototypeOf(this, new.target.prototype);
        Error.captureStackTrace(this, this.constructor);
    }
}

export class BadRequestError extends Apperror {
    constructor(message: string = "Bad Request", errors?: any[]) {
        super(400, message, errors);
    }
}

export class UnauthorizedError extends Apperror {
    constructor(message: string = "Unauthorized") {
        super(401, message);
    }
}

export class ForbiddenError extends Apperror {
    constructor(message: string = "Forbidden") {
        super(403, message);
    }
}

export class NotFoundError extends Apperror {
    constructor(message: string = "Not Found") {
        super(404, message);
    }
}

export class ConflictError extends Apperror {
    constructor(message: string = "Conflict") {
        super(409, message);
    }
}

export class ValidationError extends Apperror {
    constructor(message: string = "Validation Error", errors?: any[]) {
        super(400, message, errors);
    }
}

export class InternalServerError extends Apperror {
    constructor(message: string = "Internal Server Error") {
        super(500, message, undefined, false);
    }
}