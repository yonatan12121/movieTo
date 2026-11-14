import crypto from 'crypto';

/**
 * Timing-safe string comparison to prevent side-channel timing attacks
 */
export function timingSafeMatch(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    // Constant time dummy comparison of same length to prevent timing leaks
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

interface TokenPayload {
  role: 'admin';
  iat: number;
  exp: number;
}

/**
 * Generate a cryptographically signed HMAC token valid for 24 hours
 */
export function generateSignedToken(secret: string): string {
  const now = Date.now();
  const payload: TokenPayload = {
    role: 'admin',
    iat: now,
    exp: now + 24 * 60 * 60 * 1000, // 24 hours
  };
  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(payloadBase64)
    .digest('base64url');

  return `${payloadBase64}.${signature}`;
}

/**
 * Verify signed token signature and expiration
 */
export function verifySignedToken(token: string, secret: string): boolean {
  try {
    if (!token || !secret) return false;
    const parts = token.split('.');
    if (parts.length !== 2) return false;

    const [payloadBase64, providedSignature] = parts;
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payloadBase64)
      .digest('base64url');

    // Timing-safe check of signature
    if (!timingSafeMatch(providedSignature, expectedSignature)) {
      return false;
    }

    const payload: TokenPayload = JSON.parse(
      Buffer.from(payloadBase64, 'base64url').toString('utf-8')
    );

    // Check expiration
    if (Date.now() > payload.exp) {
      return false;
    }

    return payload.role === 'admin';
  } catch {
    return false;
  }
}
