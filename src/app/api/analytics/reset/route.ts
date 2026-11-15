import { NextRequest, NextResponse } from 'next/server';
import { resetAnalyticsData } from '@/lib/analyticsStore';
import { verifySignedToken, timingSafeMatch } from '@/lib/authCrypto';

export async function POST(req: NextRequest) {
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

    if (verifySignedToken(token, expectedPassword) || timingSafeMatch(token, expectedPassword)) {
      isAuthorized = true;
    }
  }

  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await resetAnalyticsData();
  return NextResponse.json({ ok: true, message: 'Analytics reset successfully' });
}
