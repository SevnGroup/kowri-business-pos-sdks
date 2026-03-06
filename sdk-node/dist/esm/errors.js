export class KowriError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.name = 'KowriError';
    }
}
export class AuthError extends KowriError {
    constructor(message, statusCode) {
        super(message, statusCode);
        this.name = 'AuthError';
    }
}
export class RateLimitError extends KowriError {
    constructor(message) {
        super(message, 'RATE_LIMIT');
        this.name = 'RateLimitError';
    }
}
export class ValidationError extends KowriError {
    constructor(message, statusCode) {
        super(message, statusCode);
        this.name = 'ValidationError';
    }
}
