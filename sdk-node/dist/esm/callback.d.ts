export type CallbackVerificationMode = 'strict' | 'permissive';
/**
 * Verify Kowri payment callback payload.
 * Future: HMAC-SHA256 signatures will be supported.
 * - strict: Reject callbacks without valid signature
 * - permissive: Accept callbacks without signature (current behavior)
 */
export declare function verifyCallback(rawBody: string, options: {
    mode: CallbackVerificationMode;
    secret?: string;
    signatureHeader?: string;
    timestampHeader?: string;
}): {
    valid: boolean;
    payload?: Record<string, unknown>;
    error?: string;
};
