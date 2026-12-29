import { NextRequest, NextResponse } from 'next/server';
import { getAnalyticsSummary } from '@/lib/analyticsStore';
import { verifySignedToken, timingSafeMatch } from '@/lib/authCrypto';

export async function GET(req: NextRequest) {
  const expectedPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!expectedPassword) {
    return NextResponse.json(
      { error: 'ADMIN_PASSWORD environment variable is not configured.' },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get('authorization') || req.headers.get('x-admin-token');
  let isAuthorized = false;

  if (authHeader) {
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.replace('Bearer ', '').trim()
      : authHeader.trim();

    if (verifySignedToken(token, expectedPassword)) {
      isAuthorized = true;
    } else if (timingSafeMatch(token, expectedPassword)) {
      isAuthorized = true;
    }
  }

  // Also check query parameter if passed: ?token=...
  const queryToken = req.nextUrl.searchParams.get('token')?.trim();
  if (queryToken) {
    if (verifySignedToken(queryToken, expectedPassword) || timingSafeMatch(queryToken, expectedPassword)) {
      isAuthorized = true;
    }
  }

  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized: Invalid or expired admin credentials.' }, { status: 401 });
  }

  const summary = await getAnalyticsSummary();
  return NextResponse.json(summary, {
    headers: {
      'Cache-Control': 'private, max-age=30',
    },
  });
}
