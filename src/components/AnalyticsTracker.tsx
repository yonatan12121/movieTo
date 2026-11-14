'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { trackEvent } from '@/lib/analyticsClient';

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const lastPathRef = useRef<string | null>(null);

  useEffect(() => {
    // Only track if pathname actually changed
    if (pathname && pathname !== lastPathRef.current) {
      lastPathRef.current = pathname;
      // Slight delay to allow document.title to update
      const timer = setTimeout(() => {
        trackEvent('pageview', {
          path: pathname,
          title: typeof document !== 'undefined' ? document.title : '',
        });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [pathname]);

  return null;
}
