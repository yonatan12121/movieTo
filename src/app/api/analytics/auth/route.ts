import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const expectedPassword = process.env.ADMIN_PASSWORD || 'tomoco2026';

    if (body.password === expectedPassword) {
      // In production, a simple base64 or hashed token matching password
      const token = Buffer.from(`admin:${expectedPassword}:${Date.now()}`).toString('base64');
      return NextResponse.json({ authenticated: true, token });
    }

    return NextResponse.json({ authenticated: false, error: 'Invalid admin passcode' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
}
