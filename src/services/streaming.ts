import { StreamingServer } from '@/types';

export const STREAMING_SERVERS: StreamingServer[] = [
  {
    id: 'vidlink',
    name: 'VidLink (Multi-Sub)',
    badge: 'Multi-Audio',
    getMovieUrl: (tmdbId) => `https://vidlink.pro/movie/${tmdbId}`,
    getTvUrl: (tmdbId, season, episode) => `https://vidlink.pro/tv/${tmdbId}/${season}/${episode}`,
  },
  {
    id: 'embedsu',
    name: 'EmbedSu (Ultra 4K)',
    badge: '4K/HD',
    getMovieUrl: (tmdbId) => `https://embed.su/embed/movie/${tmdbId}`,
    getTvUrl: (tmdbId, season, episode) => `https://embed.su/embed/tv/${tmdbId}/${season}/${episode}`,
  },
  {
    id: 'vidapi',
    name: 'VidAPI (Cinema)',
    badge: 'Direct',
    getMovieUrl: (tmdbId) => `https://vaplayer.ru/embed/movie/${tmdbId}`,
    getTvUrl: (tmdbId, season, episode) => `https://vaplayer.ru/embed/tv/${tmdbId}/${season}/${episode}`,
  },
  {
    id: 'vidsrc_xyz',
    name: 'VidSrc Stable',
    badge: 'Auto',
    getMovieUrl: (tmdbId) => `https://vidsrc.xyz/embed/movie/${tmdbId}`,
    getTvUrl: (tmdbId, season, episode) => `https://vidsrc.xyz/embed/tv/${tmdbId}/${season}/${episode}`,
  },
  {
    id: 'autoembed',
    name: 'AutoEmbed CC',
    badge: 'Auto CDN',
    getMovieUrl: (tmdbId) => `https://player.autoembed.cc/embed/movie/${tmdbId}`,
    getTvUrl: (tmdbId, season, episode) => `https://player.autoembed.cc/embed/tv/${tmdbId}/${season}/${episode}`,
  },
  {
    id: '2embed',
    name: '2Embed Server',
    badge: 'Backup',
    getMovieUrl: (tmdbId) => `https://www.2embed.cc/embed/${tmdbId}`,
    getTvUrl: (tmdbId, season, episode) => `https://www.2embed.cc/embedtv/${tmdbId}&s=${season}&e=${episode}`,
  },
];

export function getDefaultServer(): StreamingServer {
  return STREAMING_SERVERS[0];
}

export function getServerById(id: string): StreamingServer {
  return STREAMING_SERVERS.find((s) => s.id === id) || STREAMING_SERVERS[0];
}
