import { NextRequest, NextResponse } from 'next/server';
import { resetAnalyticsData } from '@/lib/analyticsStore';

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get('authorization') || req.headers.get('x-admin-token');
  const expectedPassword = process.env.ADMIN_PASSWORD || 'tomoco2026';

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

  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  resetAnalyticsData();
  return NextResponse.json({ ok: true, message: 'Analytics reset successfully' });
}
