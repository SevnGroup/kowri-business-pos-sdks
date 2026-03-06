"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationError = exports.RateLimitError = exports.AuthError = exports.KowriError = void 0;
class KowriError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.name = 'KowriError';
    }
}
exports.KowriError = KowriError;
class AuthError extends KowriError {
    constructor(message, statusCode) {
        super(message, statusCode);
        this.name = 'AuthError';
    }
}
exports.AuthError = AuthError;
class RateLimitError extends KowriError {
    constructor(message) {
        super(message, 'RATE_LIMIT');
        this.name = 'RateLimitError';
    }
}
exports.RateLimitError = RateLimitError;
class ValidationError extends KowriError {
    constructor(message, statusCode) {
        super(message, statusCode);
        this.name = 'ValidationError';
    }
}
exports.ValidationError = ValidationError;
