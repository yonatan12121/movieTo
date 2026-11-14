import { NextRequest, NextResponse } from 'next/server';
import { timingSafeMatch, generateSignedToken } from '@/lib/authCrypto';
import { checkRateLimit, recordFailedAttempt, resetAttempts } from '@/lib/rateLimit';

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return '127.0.0.1';
}

export async function POST(req: NextRequest) {
  try {
    const expectedPassword = process.env.ADMIN_PASSWORD?.trim();
    if (!expectedPassword) {
      return NextResponse.json(
        {
          authenticated: false,
          error: 'Security alert: ADMIN_PASSWORD is not configured in server environment. Please set ADMIN_PASSWORD in your environment variables.',
        },
        { status: 503 }
      );
    }

    const clientIp = getClientIp(req);
    const rateCheck = checkRateLimit(clientIp);

    if (!rateCheck.allowed) {
      const minutes = Math.ceil((rateCheck.lockedForSeconds || 900) / 60);
      return NextResponse.json(
        {
          authenticated: false,
          error: `Too many failed login attempts. IP temporarily locked for ${minutes} minutes.`,
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const providedPassword = (body.password || '').trim();

    // Check optional access key if configured
    const expectedAccessKey = process.env.ADMIN_ACCESS_KEY?.trim();
    if (expectedAccessKey) {
      const providedKey = (body.accessKey || '').trim();
      if (!timingSafeMatch(providedKey, expectedAccessKey)) {
        recordFailedAttempt(clientIp);
        await new Promise((resolve) => setTimeout(resolve, 800));
        return NextResponse.json(
          { authenticated: false, error: 'Access denied: Invalid security clearance key.' },
          { status: 403 }
        );
      }
    }

    // Verify Password with timing-safe comparison
    const isPasswordValid = timingSafeMatch(providedPassword, expectedPassword);

    if (isPasswordValid) {
      resetAttempts(clientIp);
      const token = generateSignedToken(expectedPassword);
      return NextResponse.json({ authenticated: true, token });
    }

    // Failed attempt: record and delay to prevent automated brute-forcing
    const attemptResult = recordFailedAttempt(clientIp);
    await new Promise((resolve) => setTimeout(resolve, 800));

    if (attemptResult.isLocked) {
      return NextResponse.json(
        {
          authenticated: false,
          error: 'Account locked for 15 minutes due to multiple failed attempts.',
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        authenticated: false,
        error: `Invalid admin passcode. ${attemptResult.remainingAttempts} attempt(s) remaining before temporary lockout.`,
      },
      { status: 401 }
    );
  } catch {
    return NextResponse.json({ error: 'Authentication service error' }, { status: 400 });
  }
}
