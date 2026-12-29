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
let cachedSummary: AnalyticsSummary | null = null;
let lastCacheTimestamp = 0;
const CACHE_TTL_MS = 30_000; // 30s cache to protect Upstash & Cloudflare free tiers
let redisOperational: boolean | null = null;

const RECENT_EVENTS_MAX = 1000; // ~150 KB compact JSON in Redis
const USER_EVENTS_MAX = 100; // last 100 events per user
const USER_EVENTS_TTL_SEC = 60 * 60 * 24 * 90; // 90-day rolling TTL

/**
 * Strips bulky or derivable fields (userAgent, countryName) before storing in Redis
 * to keep storage & bandwidth ultra-lean while preserving full user/IP/geo/media history.
 */
function compactEventForRedis(evt: AnalyticsEvent): string {
  const lean: Record<string, unknown> = {
    id: evt.id,
    type: evt.type,
    timestamp: evt.timestamp,
    path: evt.path,
    visitorId: evt.visitorId,
  };
  if (evt.ip) lean.ip = evt.ip;
  if (evt.country) lean.country = evt.country;
  if (evt.city && evt.city !== 'Unknown City') lean.city = evt.city;
  if (evt.device) lean.device = evt.device;
  if (evt.browser) lean.browser = evt.browser;
  if (evt.title) lean.title = evt.title;
  if (evt.mediaId !== undefined) lean.mediaId = evt.mediaId;
  if (evt.mediaType) lean.mediaType = evt.mediaType;
  if (evt.server) lean.server = evt.server;
  if (evt.query) lean.query = evt.query;
  if (evt.resultsCount !== undefined) lean.resultsCount = evt.resultsCount;
  if (evt.action) lean.action = evt.action;
  if (evt.details) lean.details = evt.details;
  return JSON.stringify(lean);
}

/**
 * Detects Upstash Redis or Vercel KV REST credentials.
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
 * Executes a batch of commands via Upstash REST /pipeline in a single HTTP request.
 */
async function runRedisPipeline(
  config: { url: string; token: string },
  commands: (string | number)[][]
): Promise<any[]> {
  try {
    const res = await fetch(`${config.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(commands),
      cache: 'no-store',
    });

    if (!res.ok) {
      console.warn('[Analytics] Redis pipeline HTTP error:', res.status, res.statusText);
      redisOperational = false;
      throw new Error(`Redis pipeline failed with HTTP ${res.status}`);
    }

    const json = await res.json();
    if (!Array.isArray(json)) {
      redisOperational = false;
      throw new Error('Unexpected Redis pipeline response');
    }

    redisOperational = true;
    return json.map((entry: any) => (entry && 'result' in entry ? entry.result : null));
  } catch (err) {
    redisOperational = false;
    throw err;
  }
}

/**
 * Helper to parse Redis HGETALL results which can be [k1, v1, k2, v2] or { k1: v1 }.
 */
function parseHashResult(res: any): Record<string, string | number> {
  if (!res) return {};
  if (typeof res === 'object' && !Array.isArray(res)) return res;
  if (Array.isArray(res)) {
    const out: Record<string, string | number> = {};
    for (let i = 0; i < res.length; i += 2) {
      const k = String(res[i]);
      const v = res[i + 1];
      out[k] = isNaN(Number(v)) ? v : Number(v);
    }
    return out;
  }
  return {};
}

/**
 * Helper to parse ZREVRANGE WITHSCORES results which can be [member1, score1, ...]
 */
function parseZsetScores(res: any): { member: string; score: number }[] {
  if (!Array.isArray(res)) return [];
  const out: { member: string; score: number }[] = [];
  for (let i = 0; i < res.length; i += 2) {
    out.push({
      member: String(res[i]),
      score: Number(res[i + 1]) || 0,
    });
  }
  return out;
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
 * Resolves local file path for disk fallback.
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
    } catch {}
  }
  return { events: [], visitorIds: [] };
}

function saveToDisk(data: RawAnalyticsData): void {
  const trimmedData = {
    events: data.events.slice(-5000),
    visitorIds: Array.from(new Set(data.visitorIds)).slice(-50000),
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
 * Records an analytics event using atomic Redis pipeline commands (~200 bytes network bandwidth).
 */
export async function recordAnalyticsEvent(
  event: Omit<AnalyticsEvent, 'id' | 'timestamp'> & { timestamp?: number }
): Promise<AnalyticsEvent> {
  const now = event.timestamp || Date.now();
  const todayStr = new Date(now).toISOString().split('T')[0];
  const h = new Date(now);
  const hourKey = `${String(h.getHours()).padStart(2, '0')}:00`;

  const fullEvent: AnalyticsEvent = {
    ...event,
    id: `evt_${now}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: now,
  };

  const redis = getRedisConfig();
  if (redis) {
    try {
      const pipeline: (string | number)[][] = [];

      // 1. Core Event Counters
      if (event.type === 'pageview') {
        pipeline.push(['INCR', 'tomoco:hits']);
        pipeline.push(['HINCRBY', `tomoco:daily:${todayStr}`, 'hits', 1]);
        pipeline.push(['EXPIRE', `tomoco:daily:${todayStr}`, 2592000, 'NX']); // 30-day auto-prune
        pipeline.push(['HINCRBY', `tomoco:hourly:${hourKey}`, 'hits', 1]);
        pipeline.push(['EXPIRE', `tomoco:hourly:${hourKey}`, 86400, 'NX']); // 24h auto-prune
      } else if (event.type === 'play') {
        pipeline.push(['INCR', 'tomoco:streams']);
        pipeline.push(['HINCRBY', `tomoco:daily:${todayStr}`, 'streams', 1]);
        pipeline.push(['EXPIRE', `tomoco:daily:${todayStr}`, 2592000, 'NX']);
        pipeline.push(['HINCRBY', `tomoco:hourly:${hourKey}`, 'streams', 1]);
        pipeline.push(['EXPIRE', `tomoco:hourly:${hourKey}`, 86400, 'NX']);

        if (event.mediaId && event.title) {
          const mediaKey = `${event.mediaType || 'movie'}_${event.mediaId}::${event.title}`;
          pipeline.push(['ZINCRBY', 'tomoco:top_media', 1, mediaKey]);
        }
        if (event.server) {
          pipeline.push(['HINCRBY', 'tomoco:servers', normalizeServerKey(event.server), 1]);
        }
      } else if (event.type === 'server_change' && event.server) {
        pipeline.push(['HINCRBY', 'tomoco:servers', normalizeServerKey(event.server), 1]);
      } else if (event.type === 'search') {
        pipeline.push(['INCR', 'tomoco:searches']);
        pipeline.push(['HINCRBY', `tomoco:daily:${todayStr}`, 'searches', 1]);
        pipeline.push(['EXPIRE', `tomoco:daily:${todayStr}`, 2592000, 'NX']);
        if (event.query) {
          const q = event.query.trim().toLowerCase();
          if (q) {
            pipeline.push(['ZINCRBY', 'tomoco:top_searches', 1, q]);
          }
        }
      } else if (event.type === 'watchlist') {
        pipeline.push(['INCR', 'tomoco:watchlist_actions']);
      }

      // 2. Visitor Sets & Active Presence
      if (event.visitorId) {
        pipeline.push(['SADD', 'tomoco:unique_visitors', event.visitorId]);
        pipeline.push(['SADD', `tomoco:daily_visitors:${todayStr}`, event.visitorId]);
        pipeline.push(['EXPIRE', `tomoco:daily_visitors:${todayStr}`, 2592000, 'NX']);
        // Track live presence with timestamp score
        pipeline.push(['ZADD', 'tomoco:active_users', now, event.visitorId]);
      }

      // 3. Breakdown Metadata
      if (event.device) {
        pipeline.push(['HINCRBY', 'tomoco:devices', event.device, 1]);
      }
      if (event.browser) {
        pipeline.push(['HINCRBY', 'tomoco:browsers', event.browser, 1]);
      }
      if (event.country) {
        pipeline.push(['HINCRBY', 'tomoco:countries', event.country.toUpperCase(), 1]);
      }
      if (event.city && event.city !== 'Unknown City') {
        pipeline.push(['HINCRBY', 'tomoco:cities', `${event.city}_${event.country || 'XX'}`, 1]);
      }
      if (event.path) {
        const normPath = event.path.split('?')[0] || '/';
        pipeline.push(['HINCRBY', 'tomoco:routes', normPath, 1]);
      }

      // 4. Compact Rolling Feed (last 1,000 events globally, ~150 KB)
      const compactJson = compactEventForRedis(fullEvent);
      pipeline.push(['LPUSH', 'tomoco:recent_events', compactJson]);
      pipeline.push(['LTRIM', 'tomoco:recent_events', 0, RECENT_EVENTS_MAX - 1]);

      // 5. Compact Per-User History (last 100 events per user, 90-day TTL)
      if (event.visitorId && event.visitorId !== 'anon' && event.visitorId !== 'server') {
        const userKey = `tomoco:user_events:${event.visitorId}`;
        pipeline.push(['LPUSH', userKey, compactJson]);
        pipeline.push(['LTRIM', userKey, 0, USER_EVENTS_MAX - 1]);
        pipeline.push(['EXPIRE', userKey, USER_EVENTS_TTL_SEC, 'NX']);
      }

      // Fire the atomic pipeline in one HTTP request
      await runRedisPipeline(redis, pipeline);
      return fullEvent;
    } catch (err) {
      console.warn('[Analytics] Redis pipeline failed, falling back to disk:', err);
    }
  }

  // Disk fallback for local dev
  if (!inMemoryData) {
    inMemoryData = loadFromDisk();
  }
  inMemoryData.events.push(fullEvent);
  if (fullEvent.visitorId && !inMemoryData.visitorIds.includes(fullEvent.visitorId)) {
    inMemoryData.visitorIds.push(fullEvent.visitorId);
  }
  saveToDisk(inMemoryData);

  return fullEvent;
}

/**
 * Retrieves analytics summary from atomic Redis keys in a single fast pipeline read.
 */
export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  const now = Date.now();
  if (cachedSummary && now - lastCacheTimestamp < CACHE_TTL_MS) {
    return cachedSummary;
  }
  const todayStr = new Date(now).toISOString().split('T')[0];
  const fifteenMinutesAgo = now - 15 * 60 * 1000;

  // Optional baseline offsets (allows restoring past ~2k numbers if desired)
  const baseVisitors = Number(process.env.ANALYTICS_BASE_VISITORS) || 0;
  const baseHits = Number(process.env.ANALYTICS_BASE_HITS) || 0;
  const baseStreams = Number(process.env.ANALYTICS_BASE_STREAMS) || 0;

  const redis = getRedisConfig();
  if (redis) {
    try {
      // Build 14-day date list
      const dates: string[] = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now - i * 24 * 60 * 60 * 1000);
        dates.push(d.toISOString().split('T')[0]);
      }

      // Build 24-hour list
      const hours: string[] = [];
      for (let i = 23; i >= 0; i--) {
        const h = new Date(now - i * 60 * 60 * 1000);
        hours.push(`${String(h.getHours()).padStart(2, '0')}:00`);
      }

      // Prepare pipeline queries
      const pipeline: (string | number)[][] = [
        ['GET', 'tomoco:hits'], // 0
        ['SCARD', 'tomoco:unique_visitors'], // 1
        ['GET', 'tomoco:streams'], // 2
        ['GET', 'tomoco:searches'], // 3
        ['GET', 'tomoco:watchlist_actions'], // 4
        ['HGETALL', `tomoco:daily:${todayStr}`], // 5
        ['SCARD', `tomoco:daily_visitors:${todayStr}`], // 6
        ['ZREMRANGEBYSCORE', 'tomoco:active_users', 0, fifteenMinutesAgo], // 7 (prune stale active)
        ['ZCARD', 'tomoco:active_users'], // 8
        ['HGETALL', 'tomoco:devices'], // 9
        ['HGETALL', 'tomoco:browsers'], // 10
        ['HGETALL', 'tomoco:servers'], // 11
        ['HGETALL', 'tomoco:countries'], // 12
        ['HGETALL', 'tomoco:cities'], // 13
        ['HGETALL', 'tomoco:routes'], // 14
        ['ZREVRANGE', 'tomoco:top_media', 0, 9, 'WITHSCORES'], // 15
        ['ZREVRANGE', 'tomoco:top_searches', 0, 9, 'WITHSCORES'], // 16
        ['LRANGE', 'tomoco:recent_events', 0, 49], // 17
      ];

      // Append daily queries
      for (const d of dates) {
        pipeline.push(['HGETALL', `tomoco:daily:${d}`]);
        pipeline.push(['SCARD', `tomoco:daily_visitors:${d}`]);
      }

      // Append hourly queries
      for (const h of hours) {
        pipeline.push(['HGETALL', `tomoco:hourly:${h}`]);
      }

      const results = await runRedisPipeline(redis, pipeline);

      const totalHits = (Number(results[0]) || 0) + baseHits;
      const uniqueVisitors = (Number(results[1]) || 0) + baseVisitors;
      const totalStreams = (Number(results[2]) || 0) + baseStreams;
      const totalSearches = Number(results[3]) || 0;
      const totalWatchlistActions = Number(results[4]) || 0;

      const todayHash = parseHashResult(results[5]);
      const todayHits = Number(todayHash.hits) || 0;
      const todayStreams = Number(todayHash.streams) || 0;
      const todayVisitors = Number(results[6]) || 0;
      const activeUsersEstimate = Number(results[8]) || 0;

      // Devices
      const devHash = parseHashResult(results[9]);
      const deviceBreakdown = {
        desktop: Number(devHash.desktop) || 0,
        mobile: Number(devHash.mobile) || 0,
        tablet: Number(devHash.tablet) || 0,
      };

      // Browsers
      const browserHash = parseHashResult(results[10]);
      const browserBreakdown: Record<string, number> = {};
      for (const [k, v] of Object.entries(browserHash)) {
        browserBreakdown[k] = Number(v) || 0;
      }

      // Servers
      const serverHash = parseHashResult(results[11]);
      const serverNames: Record<string, string> = {
        vidlink: 'VidLink.pro',
        embedsu: 'Embed.su',
        vidapi: 'VidAPI.ru',
        vidsrc: 'VidSrc.xyz',
        autoembed: 'AutoEmbed.cc',
        '2embed': '2Embed.cc',
      };
      const totalServerCount = Object.values(serverHash).reduce<number>((acc, b) => acc + (Number(b) || 0), 0);
      const serverBreakdown: ServerUsage[] = Object.keys(serverNames).map((key) => {
        const count = Number(serverHash[key]) || 0;
        return {
          id: key,
          name: serverNames[key],
          count,
          percentage: totalServerCount > 0 ? Math.round((count / totalServerCount) * 100) : 0,
        };
      }).sort((a, b) => b.count - a.count);

      // Countries
      const countryHash = parseHashResult(results[12]);
      const totalCountryHits = Object.values(countryHash).reduce<number>((acc, b) => acc + (Number(b) || 0), 0);
      const countryBreakdown: CountryMetric[] = Object.entries(countryHash)
        .map(([code, countVal]) => {
          const count = Number(countVal) || 0;
          return {
            code,
            name: getCountryName(code),
            count,
            percentage: totalCountryHits > 0 ? Math.round((count / totalCountryHits) * 100) : 0,
            flag: getCountryFlag(code),
          };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 15);

      // Cities
      const cityHash = parseHashResult(results[13]);
      const cityBreakdown: CityMetric[] = Object.entries(cityHash)
        .map(([key, countVal]) => {
          const [name, country] = key.split('_');
          return {
            name: name || 'Unknown City',
            country: country || 'XX',
            count: Number(countVal) || 0,
          };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Pageviews by route
      const routeHash = parseHashResult(results[14]);
      const pageViewsByRoute: Record<string, number> = {};
      for (const [k, v] of Object.entries(routeHash)) {
        pageViewsByRoute[k] = Number(v) || 0;
      }

      // Top Media
      const topMediaRaw = parseZsetScores(results[15]);
      const topMedia: TopMediaItem[] = topMediaRaw.map((item) => {
        const [meta, title] = item.member.split('::');
        const [mediaType, id] = (meta || '').split('_');
        return {
          id: id || item.member,
          title: title || item.member,
          mediaType: (mediaType === 'tv' ? 'tv' : 'movie') as 'movie' | 'tv',
          plays: item.score,
          lastPlayed: now,
        };
      });

      // Top Searches
      const topSearchesRaw = parseZsetScores(results[16]);
      const topSearches: SearchMetric[] = topSearchesRaw.map((item) => ({
        query: item.member,
        count: item.score,
        lastSearched: now,
      }));

      // Recent Activity
      const recentList = Array.isArray(results[17]) ? results[17] : [];
      const recentActivity: AnalyticsEvent[] = recentList
        .map((str: any) => {
          try {
            return typeof str === 'string' ? JSON.parse(str) : str;
          } catch {
            return null;
          }
        })
        .filter(Boolean);

      // 14-day history
      let resIdx = 18;
      const dailyHistory: DailyMetric[] = [];
      for (const d of dates) {
        const dHash = parseHashResult(results[resIdx++]);
        const dVisitors = Number(results[resIdx++]) || 0;
        dailyHistory.push({
          date: d,
          hits: Number(dHash.hits) || 0,
          visitors: dVisitors,
          streams: Number(dHash.streams) || 0,
          searches: Number(dHash.searches) || 0,
        });
      }

      // 24-hour history
      const hourlyHistory: HourlyMetric[] = [];
      for (const h of hours) {
        const hHash = parseHashResult(results[resIdx++]);
        hourlyHistory.push({
          hour: h,
          hits: Number(hHash.hits) || 0,
          streams: Number(hHash.streams) || 0,
        });
      }

      const summaryResult: AnalyticsSummary = {
        totalHits,
        uniqueVisitors,
        totalStreams,
        totalSearches,
        totalWatchlistActions,
        todayHits,
        todayVisitors,
        todayStreams,
        activeUsersEstimate,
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
        storageType: 'cloud_redis',
      };
      cachedSummary = summaryResult;
      lastCacheTimestamp = Date.now();
      return summaryResult;
    } catch (err) {
      console.warn('[Analytics] Failed to query Redis summary, falling back to disk:', err);
    }
  }

  // Fallback to local disk compute
  return computeDiskSummary();
}

/**
 * Computes summary from local disk storage.
 */
function computeDiskSummary(): AnalyticsSummary {
  if (!inMemoryData) {
    inMemoryData = loadFromDisk();
  }
  const events = inMemoryData.events;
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

  const dailyMap: Record<string, { hits: number; visitors: Set<string>; streams: number; searches: number }> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now - i * 24 * 60 * 60 * 1000);
    dailyMap[d.toISOString().split('T')[0]] = { hits: 0, visitors: new Set(), streams: 0, searches: 0 };
  }

  const hourlyMap: Record<string, { hits: number; streams: number }> = {};
  for (let i = 23; i >= 0; i--) {
    const h = new Date(now - i * 60 * 60 * 1000);
    hourlyMap[`${String(h.getHours()).padStart(2, '0')}:00`] = { hits: 0, streams: 0 };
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

    if (evt.device) deviceBreakdown[evt.device] = (deviceBreakdown[evt.device] || 0) + 1;
    if (evt.browser) browserBreakdown[evt.browser] = (browserBreakdown[evt.browser] || 0) + 1;

    if (evt.country) {
      const c = evt.country.toUpperCase();
      if (!countryCounts[c]) {
        countryCounts[c] = {
          count: 0,
          name: evt.countryName || getCountryName(c),
          flag: getCountryFlag(c),
        };
      }
      countryCounts[c].count++;
    }

    if (evt.city && evt.city !== 'Unknown City') {
      const k = `${evt.city}_${evt.country || 'XX'}`;
      if (!cityCounts[k]) cityCounts[k] = { count: 0, country: evt.country || 'XX' };
      cityCounts[k].count++;
    }

    if (evt.type === 'pageview') {
      totalHits++;
      const p = evt.path.split('?')[0] || '/';
      pageViewsByRoute[p] = (pageViewsByRoute[p] || 0) + 1;
      if (dailyMap[dateKey]) {
        dailyMap[dateKey].hits++;
        if (evt.visitorId) dailyMap[dateKey].visitors.add(evt.visitorId);
      }
      if (hourlyMap[hourKey]) hourlyMap[hourKey].hits++;
    }

    if (evt.type === 'play') {
      totalStreams++;
      if (evt.server) serverCounts[normalizeServerKey(evt.server)] = (serverCounts[normalizeServerKey(evt.server)] || 0) + 1;
      if (evt.mediaId && evt.title) {
        const k = `${evt.mediaType || 'movie'}_${evt.mediaId}`;
        if (!mediaPlayCounts[k]) {
          mediaPlayCounts[k] = { title: evt.title, mediaType: evt.mediaType || 'movie', plays: 0, lastPlayed: evt.timestamp };
        }
        mediaPlayCounts[k].plays++;
      }
      if (dailyMap[dateKey]) dailyMap[dateKey].streams++;
      if (hourlyMap[hourKey]) hourlyMap[hourKey].streams++;
    }

    if (evt.type === 'search') {
      totalSearches++;
      const q = (evt.query || '').trim().toLowerCase();
      if (q) {
        if (!searchCounts[q]) searchCounts[q] = { count: 0, lastSearched: evt.timestamp };
        searchCounts[q].count++;
      }
      if (dailyMap[dateKey]) dailyMap[dateKey].searches++;
    }

    if (evt.type === 'watchlist') totalWatchlistActions++;
  }

  const topMedia: TopMediaItem[] = Object.entries(mediaPlayCounts)
    .map(([k, val]) => ({
      id: k.split('_')[1],
      title: val.title,
      mediaType: val.mediaType,
      plays: val.plays,
      lastPlayed: val.lastPlayed,
    }))
    .sort((a, b) => b.plays - a.plays)
    .slice(0, 10);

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

  const topSearches: SearchMetric[] = Object.entries(searchCounts)
    .map(([query, val]) => ({ query, count: val.count, lastSearched: val.lastSearched }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const totalGeo = Object.values(countryCounts).reduce((a, b) => a + b.count, 0);
  const countryBreakdown: CountryMetric[] = Object.entries(countryCounts)
    .map(([code, val]) => ({
      code,
      name: val.name,
      count: val.count,
      percentage: totalGeo > 0 ? Math.round((val.count / totalGeo) * 100) : 0,
      flag: val.flag,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  const cityBreakdown: CityMetric[] = Object.entries(cityCounts)
    .map(([k, val]) => ({ name: k.split('_')[0], country: val.country, count: val.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const dailyHistory: DailyMetric[] = Object.entries(dailyMap).map(([d, val]) => ({
    date: d,
    hits: val.hits,
    visitors: val.visitors.size,
    streams: val.streams,
    searches: val.searches,
  }));

  const hourlyHistory: HourlyMetric[] = Object.entries(hourlyMap).map(([h, val]) => ({
    hour: h,
    hits: val.hits,
    streams: val.streams,
  }));

  const redisConfig = getRedisConfig();
  const storageType: 'cloud_redis' | 'local_disk' | 'redis_error' = redisConfig
    ? (redisOperational === false ? 'redis_error' : 'cloud_redis')
    : 'local_disk';

  return {
    totalHits,
    uniqueVisitors: inMemoryData.visitorIds.length,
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
    recentActivity: [...events].reverse().slice(0, 50),
    storageType,
  };
}

/**
 * Resets all analytics data in Redis and local disk.
 */
export async function resetAnalyticsData(): Promise<void> {
  inMemoryData = { events: [], visitorIds: [] };
  cachedSummary = null;
  lastCacheTimestamp = 0;

  const redis = getRedisConfig();
  if (redis) {
    try {
      const keysToDelete = [
        'tomoco:hits',
        'tomoco:unique_visitors',
        'tomoco:streams',
        'tomoco:searches',
        'tomoco:watchlist_actions',
        'tomoco:active_users',
        'tomoco:devices',
        'tomoco:browsers',
        'tomoco:servers',
        'tomoco:countries',
        'tomoco:cities',
        'tomoco:routes',
        'tomoco:top_media',
        'tomoco:top_searches',
        'tomoco:recent_events',
      ];
      await runRedisPipeline(
        redis,
        keysToDelete.map((k) => ['DEL', k])
      );
    } catch (e) {
      console.warn('[Analytics] Redis reset error:', e);
    }
  }

  try {
    const fPath = getDiskFilePath();
    if (fs.existsSync(fPath)) {
      fs.unlinkSync(fPath);
    }
  } catch (err) {
    console.warn('[Analytics] Error removing local analytics file:', err);
  }
}
