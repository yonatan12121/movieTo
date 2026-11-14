export type AnalyticsEventType =
  | 'pageview'
  | 'play'
  | 'server_change'
  | 'search'
  | 'watchlist';

export interface AnalyticsEvent {
  id: string;
  type: AnalyticsEventType;
  timestamp: number;
  path: string;
  visitorId: string;
  userAgent?: string;
  device?: 'desktop' | 'mobile' | 'tablet';
  browser?: string;
  os?: string;
  title?: string;
  mediaId?: string | number;
  mediaType?: 'movie' | 'tv';
  server?: string;
  query?: string;
  resultsCount?: number;
  action?: 'add' | 'remove';
  details?: string;
}

export interface DailyMetric {
  date: string; // YYYY-MM-DD
  hits: number;
  visitors: number;
  streams: number;
  searches: number;
}

export interface HourlyMetric {
  hour: string; // HH:00
  hits: number;
  streams: number;
}

export interface TopMediaItem {
  id: string | number;
  title: string;
  mediaType: 'movie' | 'tv';
  plays: number;
  lastPlayed: number;
}

export interface ServerUsage {
  id: string;
  name: string;
  count: number;
  percentage: number;
}

export interface SearchMetric {
  query: string;
  count: number;
  lastSearched: number;
}

export interface AnalyticsSummary {
  totalHits: number;
  uniqueVisitors: number;
  totalStreams: number;
  totalSearches: number;
  totalWatchlistActions: number;
  todayHits: number;
  todayVisitors: number;
  todayStreams: number;
  activeUsersEstimate: number;
  deviceBreakdown: {
    desktop: number;
    mobile: number;
    tablet: number;
  };
  browserBreakdown: Record<string, number>;
  serverBreakdown: ServerUsage[];
  topMedia: TopMediaItem[];
  topSearches: SearchMetric[];
  pageViewsByRoute: Record<string, number>;
  dailyHistory: DailyMetric[];
  hourlyHistory: HourlyMetric[];
  recentActivity: AnalyticsEvent[];
}
