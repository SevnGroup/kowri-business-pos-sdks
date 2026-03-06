export class KowriError extends Error {
  constructor(message: string, public readonly statusCode?: string) {
    super(message);
    this.name = 'KowriError';
  }
}

export class AuthError extends KowriError {
  constructor(message: string, statusCode?: string) {
    super(message, statusCode);
    this.name = 'AuthError';
  }
}

export class RateLimitError extends KowriError {
  constructor(message: string) {
    super(message, 'RATE_LIMIT');
    this.name = 'RateLimitError';
  }
}

export class ValidationError extends KowriError {
  constructor(message: string, statusCode?: string) {
    super(message, statusCode);
    this.name = 'ValidationError';
  }
}
