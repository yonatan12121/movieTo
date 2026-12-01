import { NextRequest, NextResponse } from 'next/server';
import { recordAnalyticsEvent } from '@/lib/analyticsStore';
import { AnalyticsEventType } from '@/types/analytics';
import { getClientIp, resolveGeoLocation } from '@/lib/geoUtils';

function parseDevice(userAgent: string): 'desktop' | 'mobile' | 'tablet' {
  const ua = userAgent.toLowerCase();
  if (/tablet|ipad|playbook|silk/i.test(ua)) return 'tablet';
  if (/mobile|iphone|ipod|android|blackberry|opera mini|windows phone/i.test(ua)) return 'mobile';
  return 'desktop';
}

function parseBrowser(userAgent: string): string {
  const ua = userAgent.toLowerCase();
  if (ua.includes('edg/')) return 'Edge';
  if (ua.includes('opr/') || ua.includes('opera')) return 'Opera';
  if (ua.includes('chrome') && !ua.includes('chromium')) return 'Chrome';
  if (ua.includes('safari') && !ua.includes('chrome')) return 'Safari';
  if (ua.includes('firefox')) return 'Firefox';
  return 'Other';
}

const BOT_UA_REGEX =
  /bot|crawler|spider|crawling|prerender|headless|lighthouse|bingpreview|slurp|baiduspider|yandex|duckduckbot|facebookexternalhit|twitterbot|whatsapp|telegrambot|discordbot|curl|wget|python|go-http-client|axios|node-fetch|puppeteer|playwright|selenium|phantomjs|uptime|pingdom|gtmetrix|ahrefs|semrush|mj12bot|dotbot|bytespider|gptbot|claudebot|ccbot/i;

export async function POST(req: NextRequest) {
  try {
    const userAgent = req.headers.get('user-agent') || '';
    if (!userAgent || BOT_UA_REGEX.test(userAgent)) {
      return NextResponse.json({ ok: true, skipped: 'bot' });
    }

    const body = await req.json();
    const device = parseDevice(userAgent);
    const browser = parseBrowser(userAgent);

    const ip = getClientIp(req);
    const geo = await resolveGeoLocation(req, ip);

    const type: AnalyticsEventType = body.type || 'pageview';

    await recordAnalyticsEvent({
      type,
      path: body.path || '/',
      visitorId: body.visitorId || 'anon',
      ip,
      country: geo.country,
      countryName: geo.countryName,
      city: geo.city,
      userAgent,
      device,
      browser,
      title: body.title,
      mediaId: body.mediaId,
      mediaType: body.mediaType,
      server: body.server,
      query: body.query,
      resultsCount: body.resultsCount,
      action: body.action,
      details: body.details,
      timestamp: body.timestamp || Date.now(),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to record event' }, { status: 400 });
  }
}
