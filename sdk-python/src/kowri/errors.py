class KowriError(Exception):
    def __init__(self, message: str, status_code: str | None = None):
        super().__init__(message)
        self.status_code = status_code


class AuthError(KowriError):
    pass


class ValidationError(KowriError):
    pass


class RateLimitError(KowriError):
    pass
