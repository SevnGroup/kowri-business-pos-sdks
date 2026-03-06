import * as crypto from 'crypto';

export type CallbackVerificationMode = 'strict' | 'permissive';

/**
 * Verify Kowri payment callback payload.
 * Future: HMAC-SHA256 signatures will be supported.
 * - strict: Reject callbacks without valid signature
 * - permissive: Accept callbacks without signature (current behavior)
 */
export function verifyCallback(
  rawBody: string,
  options: {
    mode: CallbackVerificationMode;
    secret?: string;
    signatureHeader?: string;
    timestampHeader?: string;
  }
): { valid: boolean; payload?: Record<string, unknown>; error?: string } {
  const payload = JSON.parse(rawBody) as Record<string, unknown>;
  const { mode, secret, signatureHeader, timestampHeader } = options;

  if (mode === 'permissive') {
    return { valid: true, payload };
  }

  if (mode === 'strict') {
    if (!secret || !signatureHeader || !timestampHeader) {
      return { valid: false, error: 'Strict mode requires secret, signatureHeader, timestampHeader' };
    }
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${timestampHeader}:${rawBody}`)
      .digest('hex');
    if (signatureHeader !== expected) {
      return { valid: false, error: 'Invalid signature' };
    }
    return { valid: true, payload };
  }

  return { valid: false, error: 'Invalid mode' };
}
