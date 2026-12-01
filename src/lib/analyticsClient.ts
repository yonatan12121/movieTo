'use client';

import { AnalyticsEventType } from '@/types/analytics';

const VISITOR_STORAGE_KEY = 'tomoco_visitor_id';

export function getVisitorId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    let id = localStorage.getItem(VISITOR_STORAGE_KEY);
    if (!id) {
      id = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      localStorage.setItem(VISITOR_STORAGE_KEY, id);
    }
    return id;
  } catch {
    return 'anon';
  }
}

const BOT_UA_REGEX =
  /bot|crawler|spider|crawling|prerender|headless|lighthouse|bingpreview|slurp|baiduspider|yandex|duckduckbot|curl|wget|python|go-http-client|axios|puppeteer|playwright|selenium|phantomjs|bytespider|gptbot|claudebot/i;

export function trackEvent(
  type: AnalyticsEventType,
  data: {
    path?: string;
    title?: string;
    mediaId?: string | number;
    mediaType?: 'movie' | 'tv';
    server?: string;
    query?: string;
    resultsCount?: number;
    action?: 'add' | 'remove';
    details?: string;
  } = {}
): void {
  if (typeof window === 'undefined') return;

  // Filter out automated bots, scrapers, and headless crawlers to save serverless invocations
  if (typeof navigator !== 'undefined') {
    if (navigator.webdriver) return;
    if (navigator.userAgent && BOT_UA_REGEX.test(navigator.userAgent)) {
      return;
    }
  }

  const visitorId = getVisitorId();
  const currentPath = data.path || window.location.pathname;

  // Deduplicate rapid repeated pageviews to the exact same path within 15 seconds
  if (type === 'pageview') {
    try {
      const dedupeKey = `tomoco_pv_${currentPath}`;
      const lastSent = Number(sessionStorage.getItem(dedupeKey) || '0');
      const now = Date.now();
      if (now - lastSent < 15000) return;
      sessionStorage.setItem(dedupeKey, String(now));
    } catch {
      // Ignore storage errors
    }
  }

  const payload = {
    type,
    visitorId,
    path: currentPath,
    title: data.title || (typeof document !== 'undefined' ? document.title : ''),
    timestamp: Date.now(),
    ...data,
  };

  try {
    const jsonStr = JSON.stringify(payload);
    // Prefer sendBeacon for non-blocking telemetry on page unloads/nav
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([jsonStr], { type: 'application/json' });
      navigator.sendBeacon('/api/analytics/track', blob);
    } else {
      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: jsonStr,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // Graceful swallow
  }
}
