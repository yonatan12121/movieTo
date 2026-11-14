import { NextRequest, NextResponse } from 'next/server';
import { getAnalyticsSummary } from '@/lib/analyticsStore';

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization') || req.headers.get('x-admin-token');
  const expectedPassword = process.env.ADMIN_PASSWORD || 'tomoco2026';

  // Validate token or password
  let isAuthorized = false;
  if (authHeader) {
    if (authHeader === expectedPassword || authHeader === `Bearer ${expectedPassword}`) {
      isAuthorized = true;
    } else if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.replace('Bearer ', '');
      try {
        const decoded = Buffer.from(token, 'base64').toString('utf-8');
        if (decoded.startsWith(`admin:${expectedPassword}:`)) {
          isAuthorized = true;
        }
      } catch {
        isAuthorized = false;
      }
    }
  }

  // Also allow query param for convenience during dev or embedding: ?token=...
  const queryToken = req.nextUrl.searchParams.get('token');
  if (queryToken === expectedPassword) {
    isAuthorized = true;
  }

  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const summary = getAnalyticsSummary();
  return NextResponse.json(summary);
}
