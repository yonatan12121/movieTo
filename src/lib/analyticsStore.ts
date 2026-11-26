import fs from 'fs';
import path from 'path';
import {
  AnalyticsEvent,
  AnalyticsSummary,
  DailyMetric,
  HourlyMetric,
  TopMediaItem,
  ServerUsage,
  SearchMetric,
  CountryMetric,
  CityMetric,
} from '@/types/analytics';
import { getCountryFlag, getCountryName } from '@/lib/geoUtils';

interface RawAnalyticsData {
  events: AnalyticsEvent[];
  visitorIds: string[];
}

let inMemoryData: RawAnalyticsData | null = null;
let lastCacheTimestamp = 0;
const CACHE_TTL_MS = 2500; // 2.5 second cache to prevent hammering storage
let redisOperational: boolean | null = null;

/**
 * Detects Upstash Redis or Vercel KV REST credentials from environment variables.
 */
function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/$/, ''), token };
  }
  return null;
}

/**
 * Resolves the primary local file path. Prefers project .analytics/, falls back to /tmp.
 */
function getDiskFilePath(): string {
  if (process.env.ANALYTICS_DATA_DIR) {
    return path.join(process.env.ANALYTICS_DATA_DIR, 'tomoco_analytics_v1.json');
  }

  try {
    const projectDir = path.join(process.cwd(), '.analytics');
    if (!fs.existsSync(projectDir)) {
      fs.mkdirSync(projectDir, { recursive: true });
    }
    return path.join(projectDir, 'tomoco_analytics_v1.json');
  } catch {
    return path.join('/tmp', 'tomoco_analytics_v1.json');
  }
}

/**
 * Loads analytics data from disk with fallback to legacy /tmp.
 */
function loadFromDisk(): RawAnalyticsData {
  const primaryPath = getDiskFilePath();
  const pathsToCheck = [primaryPath, '/tmp/tomoco_analytics_v1.json'];

  for (const fPath of pathsToCheck) {
    try {
      if (fs.existsSync(fPath)) {
        const content = fs.readFileSync(fPath, 'utf-8');
        const parsed = JSON.parse(content);
        if (Array.isArray(parsed?.events)) {
          return {
            events: parsed.events,
            visitorIds: Array.isArray(parsed.visitorIds) ? parsed.visitorIds : [],
          };
        }
      }
    } catch {
      // Continue to next path
    }
  }

  return { events: [], visitorIds: [] };
}

/**
 * Persists analytics data to local disk.
 */
function saveToDisk(data: RawAnalyticsData): void {
  const trimmedData = {
    events: data.events.slice(-3000),
    visitorIds: Array.from(new Set(data.visitorIds)).slice(-2000),
  };

  const primaryPath = getDiskFilePath();
  try {
    fs.writeFileSync(primaryPath, JSON.stringify(trimmedData), 'utf-8');
  } catch {
    try {
      fs.writeFileSync('/tmp/tomoco_analytics_v1.json', JSON.stringify(trimmedData), 'utf-8');
    } catch (err) {
      console.warn('[Analytics] Could not write to disk:', err);
    }
  }
}

/**
 * Loads data from Upstash / Vercel KV Redis via HTTP REST.
 */
async function loadFromRedis(config: { url: string; token: string }): Promise<RawAnalyticsData | null> {
  try {
    const res = await fetch(config.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['GET', 'tomoco_analytics_v1']),
      cache: 'no-store',
    });

    if (!res.ok) {
      console.warn('[Analytics] Redis load returned HTTP error:', res.status, res.statusText);
      redisOperational = false;
      return null;
    }
    const json = await res.json();
    if (json.error) {
      console.warn('[Analytics] Redis error response:', json.error);
      redisOperational = false;
      return null;
    }

    redisOperational = true;
    if (!json.result) return null;

    const parsed = typeof json.result === 'string' ? JSON.parse(json.result) : json.result;
    if (Array.isArray(parsed?.events)) {
      return {
        events: parsed.events,
        visitorIds: Array.isArray(parsed.visitorIds) ? parsed.visitorIds : [],
      };
    }
  } catch (err) {
    console.warn('[Analytics] Redis load exception, using disk fallback:', err);
    redisOperational = false;
  }
  return null;
}

/**
 * Saves data to Upstash / Vercel KV Redis via HTTP REST.
 */
async function saveToRedis(config: { url: string; token: string }, data: RawAnalyticsData): Promise<boolean> {
  try {
    const trimmedData = {
      events: data.events.slice(-5000),
      visitorIds: Array.from(new Set(data.visitorIds)).slice(-50000),
    };

    const res = await fetch(config.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', 'tomoco_analytics_v1', JSON.stringify(trimmedData)]),
    });
    if (res.ok) {
      redisOperational = true;
      return true;
    } else {
      console.warn('[Analytics] Redis save returned HTTP error:', res.status, res.statusText);
      redisOperational = false;
      return false;
    }
  } catch (err) {
    console.warn('[Analytics] Redis save error:', err);
    redisOperational = false;
    return false;
  }
}

/**
 * Retrieve raw analytics data with caching and cloud/disk fallback.
 */
async function getDataAsync(): Promise<RawAnalyticsData> {
  const now = Date.now();
  if (inMemoryData && now - lastCacheTimestamp < CACHE_TTL_MS) {
    return inMemoryData;
  }

  const redis = getRedisConfig();
  if (redis) {
    const remote = await loadFromRedis(redis);
    if (remote) {
      inMemoryData = remote;
      lastCacheTimestamp = now;
      return inMemoryData;
    }
  }

  inMemoryData = loadFromDisk();
  lastCacheTimestamp = now;
  return inMemoryData;
}

function getDataSync(): RawAnalyticsData {
  if (!inMemoryData) {
    inMemoryData = loadFromDisk();
    lastCacheTimestamp = Date.now();
  }
  return inMemoryData;
}

function normalizeServerKey(server?: string): string {
  if (!server) return 'vidlink';
  const s = server.toLowerCase();
  if (s.includes('vidlink')) return 'vidlink';
  if (s.includes('embedsu') || s.includes('embed.su')) return 'embedsu';
  if (s.includes('vidapi')) return 'vidapi';
  if (s.includes('vidsrc')) return 'vidsrc';
  if (s.includes('autoembed')) return 'autoembed';
  if (s.includes('2embed')) return '2embed';
  return s.replace(/[^a-z0-9]/g, '');
}

/**
 * Records an analytics event to persistent storage.
 */
export async function recordAnalyticsEvent(
  event: Omit<AnalyticsEvent, 'id' | 'timestamp'> & { timestamp?: number }
): Promise<AnalyticsEvent> {
  const data = await getDataAsync();
  const fullEvent: AnalyticsEvent = {
    ...event,
    id: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: event.timestamp || Date.now(),
  };

  data.events.push(fullEvent);
  if (fullEvent.visitorId && !data.visitorIds.includes(fullEvent.visitorId)) {
    data.visitorIds.push(fullEvent.visitorId);
  }

  // Persist to Cloud Redis if configured, and save to local disk
  const redis = getRedisConfig();
  if (redis) {
    saveToRedis(redis, data).catch(() => {});
  }
  saveToDisk(data);

  return fullEvent;
}

/**
 * Computes analytics summary metrics from raw events.
 */
function computeSummary(data: RawAnalyticsData): AnalyticsSummary {
  const events = data.events;
  const now = Date.now();
  const todayStr = new Date(now).toISOString().split('T')[0];
  const fifteenMinutesAgo = now - 15 * 60 * 1000;

  let totalHits = 0;
  let totalStreams = 0;
  let totalSearches = 0;
  let totalWatchlistActions = 0;

  let todayHits = 0;
  const todayVisitorsSet = new Set<string>();
  let todayStreams = 0;
  const activeVisitorsSet = new Set<string>();

  const deviceBreakdown = { desktop: 0, mobile: 0, tablet: 0 };
  const browserBreakdown: Record<string, number> = {};
  const serverCounts: Record<string, number> = {
    vidlink: 0,
    embedsu: 0,
    vidapi: 0,
    vidsrc: 0,
    autoembed: 0,
    '2embed': 0,
  };

  const mediaPlayCounts: Record<string, { title: string; mediaType: 'movie' | 'tv'; plays: number; lastPlayed: number }> = {};
  const searchCounts: Record<string, { count: number; lastSearched: number }> = {};
  const pageViewsByRoute: Record<string, number> = {};
  const countryCounts: Record<string, { count: number; name: string; flag: string }> = {};
  const cityCounts: Record<string, { count: number; country: string }> = {};

  // Daily map: last 14 days
  const dailyMap: Record<string, { hits: number; visitors: Set<string>; streams: number; searches: number }> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now - i * 24 * 60 * 60 * 1000);
    const dateKey = d.toISOString().split('T')[0];
    dailyMap[dateKey] = { hits: 0, visitors: new Set(), streams: 0, searches: 0 };
  }

  // Hourly map: last 24 hours
  const hourlyMap: Record<string, { hits: number; streams: number }> = {};
  for (let i = 23; i >= 0; i--) {
    const h = new Date(now - i * 60 * 60 * 1000);
    const hourKey = `${String(h.getHours()).padStart(2, '0')}:00`;
    hourlyMap[hourKey] = { hits: 0, streams: 0 };
  }

  for (const evt of events) {
    const evtDate = new Date(evt.timestamp);
    const dateKey = evtDate.toISOString().split('T')[0];
    const hourKey = `${String(evtDate.getHours()).padStart(2, '0')}:00`;

    if (evt.timestamp >= fifteenMinutesAgo && evt.visitorId) {
      activeVisitorsSet.add(evt.visitorId);
    }

    if (dateKey === todayStr) {
      if (evt.type === 'pageview') todayHits++;
      if (evt.visitorId) todayVisitorsSet.add(evt.visitorId);
      if (evt.type === 'play') todayStreams++;
    }

    // Devices & Browsers
    if (evt.device) {
      deviceBreakdown[evt.device] = (deviceBreakdown[evt.device] || 0) + 1;
    }
    if (evt.browser) {
      browserBreakdown[evt.browser] = (browserBreakdown[evt.browser] || 0) + 1;
    }

    // Geographic Location
    if (evt.country) {
      const cCode = evt.country.toUpperCase();
      if (!countryCounts[cCode]) {
        countryCounts[cCode] = {
          count: 0,
          name: evt.countryName || getCountryName(cCode),
          flag: getCountryFlag(cCode),
        };
      }
      countryCounts[cCode].count++;
    }

    if (evt.city && evt.city !== 'Unknown City') {
      const cityKey = `${evt.city}_${evt.country || 'XX'}`;
      if (!cityCounts[cityKey]) {
        cityCounts[cityKey] = {
          count: 0,
          country: evt.country || 'XX',
        };
      }
      cityCounts[cityKey].count++;
    }

    // Route views
    if (evt.type === 'pageview') {
      totalHits++;
      const normalizedPath = evt.path.split('?')[0] || '/';
      pageViewsByRoute[normalizedPath] = (pageViewsByRoute[normalizedPath] || 0) + 1;

      if (dailyMap[dateKey]) {
        dailyMap[dateKey].hits++;
        if (evt.visitorId) dailyMap[dateKey].visitors.add(evt.visitorId);
      }
      if (hourlyMap[hourKey]) {
        hourlyMap[hourKey].hits++;
      }
    }

    // Plays & Streams
    if (evt.type === 'play') {
      totalStreams++;
      if (evt.server) {
        const sKey = normalizeServerKey(evt.server);
        serverCounts[sKey] = (serverCounts[sKey] || 0) + 1;
      }
      if (evt.mediaId && evt.title) {
        const key = `${evt.mediaType || 'movie'}_${evt.mediaId}`;
        if (!mediaPlayCounts[key]) {
          mediaPlayCounts[key] = {
            title: evt.title,
            mediaType: evt.mediaType || 'movie',
            plays: 0,
            lastPlayed: evt.timestamp,
          };
        }
        mediaPlayCounts[key].plays++;
        mediaPlayCounts[key].lastPlayed = Math.max(mediaPlayCounts[key].lastPlayed, evt.timestamp);
      }
      if (dailyMap[dateKey]) dailyMap[dateKey].streams++;
      if (hourlyMap[hourKey]) hourlyMap[hourKey].streams++;
    }

    // Server switch
    if (evt.type === 'server_change' && evt.server) {
      const sKey = normalizeServerKey(evt.server);
      serverCounts[sKey] = (serverCounts[sKey] || 0) + 1;
    }

    // Searches
    if (evt.type === 'search') {
      totalSearches++;
      if (evt.query) {
        const q = evt.query.trim().toLowerCase();
        if (q) {
          if (!searchCounts[q]) {
            searchCounts[q] = { count: 0, lastSearched: evt.timestamp };
          }
          searchCounts[q].count++;
          searchCounts[q].lastSearched = Math.max(searchCounts[q].lastSearched, evt.timestamp);
        }
      }
      if (dailyMap[dateKey]) dailyMap[dateKey].searches++;
    }

    // Watchlist
    if (evt.type === 'watchlist') {
      totalWatchlistActions++;
    }
  }

  // Format Top Media
  const topMedia: TopMediaItem[] = Object.entries(mediaPlayCounts)
    .map(([key, val]) => ({
      id: key.split('_')[1],
      title: val.title,
      mediaType: val.mediaType,
      plays: val.plays,
      lastPlayed: val.lastPlayed,
    }))
    .sort((a, b) => b.plays - a.plays)
    .slice(0, 10);

  // Format Server Usage
  const serverNames: Record<string, string> = {
    vidlink: 'VidLink.pro',
    embedsu: 'Embed.su',
    vidapi: 'VidAPI.ru',
    vidsrc: 'VidSrc.xyz',
    autoembed: 'AutoEmbed.cc',
    '2embed': '2Embed.cc',
  };

  const totalServerHits = Object.values(serverCounts).reduce((a, b) => a + b, 0);
  const serverBreakdown: ServerUsage[] = Object.entries(serverCounts).map(([key, count]) => ({
    id: key,
    name: serverNames[key] || key,
    count,
    percentage: totalServerHits > 0 ? Math.round((count / totalServerHits) * 100) : 0,
  })).sort((a, b) => b.count - a.count);

  // Format Top Searches
  const topSearches: SearchMetric[] = Object.entries(searchCounts)
    .map(([query, val]) => ({
      query,
      count: val.count,
      lastSearched: val.lastSearched,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Format Countries & Cities
  const totalGeoHits = Object.values(countryCounts).reduce((acc, c) => acc + c.count, 0);
  const countryBreakdown: CountryMetric[] = Object.entries(countryCounts)
    .map(([code, val]) => ({
      code,
      name: val.name,
      count: val.count,
      percentage: totalGeoHits > 0 ? Math.round((val.count / totalGeoHits) * 100) : 0,
      flag: val.flag,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  const cityBreakdown: CityMetric[] = Object.entries(cityCounts)
    .map(([key, val]) => ({
      name: key.split('_')[0],
      country: val.country,
      count: val.count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Format Daily History
  const dailyHistory: DailyMetric[] = Object.entries(dailyMap).map(([date, val]) => ({
    date,
    hits: val.hits,
    visitors: val.visitors.size,
    streams: val.streams,
    searches: val.searches,
  }));

  // Format Hourly History
  const hourlyHistory: HourlyMetric[] = Object.entries(hourlyMap).map(([hour, val]) => ({
    hour,
    hits: val.hits,
    streams: val.streams,
  }));

  // Recent 50 events in reverse chronological order
  const recentActivity = [...events].reverse().slice(0, 50);

  const redisConfig = getRedisConfig();

  return {
    totalHits,
    uniqueVisitors: data.visitorIds.length,
    totalStreams,
    totalSearches,
    totalWatchlistActions,
    todayHits,
    todayVisitors: todayVisitorsSet.size,
    todayStreams,
    activeUsersEstimate: activeVisitorsSet.size,
    deviceBreakdown,
    browserBreakdown,
    countryBreakdown,
    cityBreakdown,
    serverBreakdown,
    topMedia,
    topSearches,
    pageViewsByRoute,
    dailyHistory,
    hourlyHistory,
    recentActivity,
    storageType: redisConfig
      ? (redisOperational === false ? 'redis_error' : 'cloud_redis')
      : 'local_disk',
  };
}

/**
 * Returns complete analytics summary metrics.
 */
export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  const data = await getDataAsync();
  return computeSummary(data);
}

/**
 * Synchronous fallback if ever needed.
 */
export function getAnalyticsSummarySync(): AnalyticsSummary {
  const data = getDataSync();
  return computeSummary(data);
}

/**
 * Resets all analytics data in both memory and storage.
 */
export async function resetAnalyticsData(): Promise<void> {
  inMemoryData = { events: [], visitorIds: [] };
  lastCacheTimestamp = Date.now();

  const redis = getRedisConfig();
  if (redis) {
    try {
      await fetch(redis.url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redis.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['DEL', 'tomoco_analytics_v1']),
      });
    } catch (e) {
      console.warn('[Analytics] Redis reset error:', e);
    }
  }

  try {
    const filePath = getDiskFilePath();
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.warn('[Analytics] Error removing analytics file:', err);
  }
}
