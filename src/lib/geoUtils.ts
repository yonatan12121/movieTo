import type { NextRequest } from 'next/server';

const geoCache = new Map<string, { country: string; countryName: string; city: string }>();

export function getClientIp(req: NextRequest): string {
  // Prefer edge-verified client IP headers first (Cloudflare Workers sets cf-connecting-ip
  // while x-forwarded-for can contain ::1 or internal proxy hops).
  const candidates = [
    req.headers.get('cf-connecting-ip'),
    req.headers.get('true-client-ip'),
    req.headers.get('x-real-ip'),
    req.headers.get('x-forwarded-for')?.split(',')[0],
  ];

  let fallbackPrivate: string | null = null;
  for (const raw of candidates) {
    const ip = raw?.trim();
    if (!ip) continue;
    if (!isPrivateIp(ip)) return ip;
    if (!fallbackPrivate) fallbackPrivate = ip;
  }

  return fallbackPrivate || '127.0.0.1';
}

export function getCountryFlag(countryCode?: string | null): string {
  if (!countryCode || countryCode.length !== 2) return '🌐';
  if (countryCode === 'LOCAL' || countryCode === 'XX') return '💻';
  try {
    const codePoints = countryCode
      .toUpperCase()
      .split('')
      .map((char) => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
  } catch {
    return '🌐';
  }
}

export function getCountryName(countryCode?: string | null): string {
  if (!countryCode) return 'Unknown Country';
  if (countryCode === 'LOCAL') return 'Local Network';
  try {
    const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
    return regionNames.of(countryCode.toUpperCase()) || countryCode;
  } catch {
    return countryCode;
  }
}

function isPrivateIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === '127.0.0.1' || ip === '::1' || ip.startsWith('localhost')) return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.')) return true;
  if (ip.startsWith('172.')) {
    const parts = ip.split('.');
    const second = parseInt(parts[1], 10);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

export async function resolveGeoLocation(
  req: NextRequest,
  ip: string
): Promise<{ country: string; countryName: string; city: string }> {
  // 1. Check CDN Edge Headers (Vercel, Cloudflare, Netlify)
  const headerCountry =
    req.headers.get('x-vercel-ip-country') ||
    req.headers.get('cf-ipcountry') ||
    req.headers.get('x-country') ||
    null;

  const headerCity =
    req.headers.get('x-vercel-ip-city') ||
    req.headers.get('cf-ipcity') ||
    req.headers.get('x-city') ||
    null;

  if (headerCountry) {
    const cleanCountry = headerCountry.toUpperCase();
    const cleanCity = headerCity ? decodeURIComponent(headerCity) : 'Unknown City';
    return {
      country: cleanCountry,
      countryName: getCountryName(cleanCountry),
      city: cleanCity,
    };
  }

  // 2. Private or Loopback IP
  if (isPrivateIp(ip)) {
    return {
      country: 'LOCAL',
      countryName: 'Local Network',
      city: 'Localhost',
    };
  }

  // 3. Check memory cache for public IP
  if (geoCache.has(ip)) {
    return geoCache.get(ip)!;
  }

  // 4. Fallback async lookup for public IPs when not on Vercel/Cloudflare edge
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1200); // 1.2s max timeout
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,countryCode,city`, {
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      if (data.status === 'success' && data.countryCode) {
        const geoResult = {
          country: data.countryCode.toUpperCase(),
          countryName: data.country || getCountryName(data.countryCode),
          city: data.city || 'Unknown City',
        };
        geoCache.set(ip, geoResult);
        return geoResult;
      }
    }
  } catch {
    // Graceful fallback on network timeout
  }

  const fallback = {
    country: 'XX',
    countryName: 'Global Visitor',
    city: 'Unknown City',
  };
  geoCache.set(ip, fallback);
  return fallback;
}
