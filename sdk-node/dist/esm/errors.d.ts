export declare class KowriError extends Error {
    readonly statusCode?: string | undefined;
    constructor(message: string, statusCode?: string | undefined);
}
export declare class AuthError extends KowriError {
    constructor(message: string, statusCode?: string);
}
export declare class RateLimitError extends KowriError {
    constructor(message: string);
}
export declare class ValidationError extends KowriError {
    constructor(message: string, statusCode?: string);
}
