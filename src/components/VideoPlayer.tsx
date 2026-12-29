'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Server,
  RotateCw,
  Maximize2,
  Minimize2,
  Sparkles,
  Zap,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import { STREAMING_SERVERS, getDefaultServer } from '@/services/streaming';
import { StreamingServer } from '@/types';
import { trackEvent } from '@/lib/analyticsClient';

/**
 * Per-server sandbox capability.
 *
 * `true`  -> the player tolerates a sandboxed frame (no window.open on init,
 *            no top.location redirect on load).
 * `false` -> it errors out or renders blank. Keep it unsandboxed.
 *
 * Flip these as you re-test. Default false = fail open (playback wins).
 */
const SANDBOX_OK: Record<string, boolean> = {
  vidlink: true,
  embedsu: true,
  '2embed': false,
  vidsrc: false,
  autoembed: false,
  vidapi: false,
};

/**
 * `allow-top-navigation-by-user-activation` is the key entry:
 * real user gestures can navigate the top frame, programmatic
 * `top.location = ...` redirect traps cannot.
 */
const SANDBOX = [
  'allow-scripts',
  'allow-same-origin',
  'allow-forms',
  'allow-modals',
  'allow-presentation',
  'allow-popups',
  'allow-popups-to-escape-sandbox',
  'allow-top-navigation-by-user-activation',
  'allow-storage-access-by-user-activation',
].join(' ');

/** Servers that gate on document.referrer. */
const NEEDS_REFERRER: Record<string, React.HTMLAttributeReferrerPolicy> = {
  vidlink: 'origin',
  embedsu: 'origin',
};

interface VideoPlayerProps {
  tmdbId: number | string;
  type: 'movie' | 'tv';
  season?: number;
  episode?: number;
  title?: string;
  imdbId?: string;
}

export default function VideoPlayer({
  tmdbId,
  type,
  season = 1,
  episode = 1,
  title,
  imdbId,
}: VideoPlayerProps) {
  const [selectedServer, setSelectedServer] = useState<StreamingServer>(getDefaultServer());
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [shieldPref, setShieldPref] = useState(true);

  // Sandbox is a per-server capability, not a global switch.
  const sandboxEnabled = shieldPref && (SANDBOX_OK[selectedServer.id] ?? false);
  const shieldActive = sandboxEnabled;

  const referrerPolicy = useMemo(
    () => NEEDS_REFERRER[selectedServer.id] ?? 'no-referrer',
    [selectedServer.id],
  );

  useEffect(() => {
    try {
      if (localStorage.getItem('tomoco_shield') === 'false') setShieldPref(false);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleShield = () => {
    const next = !shieldPref;
    setShieldPref(next);
    setIsLoading(true);
    setIframeKey((prev) => prev + 1);
    try {
      localStorage.setItem('tomoco_shield', String(next));
    } catch {
      // ignore storage errors
    }
  };

  const embedUrl =
    type === 'movie'
      ? selectedServer.getMovieUrl(tmdbId, imdbId)
      : selectedServer.getTvUrl(tmdbId, season, episode, imdbId);

  const handleServerChange = (server: StreamingServer) => {
    if (server.id === selectedServer.id) return;
    setIsLoading(true);
    setSelectedServer(server);
    setIframeKey((prev) => prev + 1);
    trackEvent('server_change', {
      mediaId: tmdbId,
      mediaType: type,
      title: title || (type === 'tv' ? `TV Show #${tmdbId}` : `Movie #${tmdbId}`),
      server: server.name,
      details: type === 'tv' ? `S${season}E${episode}` : undefined,
    });
  };

  const handleReload = () => {
    setIsLoading(true);
    setIframeKey((prev) => prev + 1);
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  useEffect(() => {
    setIsLoading(true);
    setIframeKey((prev) => prev + 1);
    trackEvent('play', {
      mediaId: tmdbId,
      mediaType: type,
      title: title || (type === 'tv' ? `TV Show #${tmdbId}` : `Movie #${tmdbId}`),
      server: selectedServer.name,
      details: type === 'tv' ? `S${season}E${episode}` : undefined,
    });
  }, [tmdbId, type, season, episode]);

  return (
    <div className={`w-full transition-all duration-300 ${isTheaterMode ? 'max-w-full' : 'max-w-6xl'} mx-auto`}>
      {/* Top Server Selection Toolbar */}
      <div className="bg-[#10141e]/95 border border-zinc-800 rounded-t-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-emerald-500/20 text-cyan-400 border border-cyan-500/30">
            <Server className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Video Server
            </span>
            <div className="text-xs font-medium text-zinc-200 flex items-center gap-1.5">
              <span>Current:</span>
              <span className="text-emerald-400 font-bold">{selectedServer.name}</span>
            </div>
          </div>
        </div>

        {/* Server Switcher Badges */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {STREAMING_SERVERS.map((server) => {
            const isActive = server.id === selectedServer.id;
            return (
              <button
                key={server.id}
                onClick={() => handleServerChange(server)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-lg shadow-cyan-500/20 scale-105'
                    : 'bg-[#151a26] text-zinc-300 hover:bg-[#1d2435] hover:text-white border border-zinc-700/60'
                }`}
              >
                <Sparkles className={`w-3 h-3 ${isActive ? 'text-black fill-black' : 'text-cyan-400'}`} />
                <span>{server.name}</span>
                <span
                  className={`text-[9px] px-1 py-0.2 rounded font-black ${
                    isActive ? 'bg-black/30 text-black' : 'bg-zinc-900 text-zinc-400'
                  }`}
                >
                  {server.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Player Controls */}
        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={handleToggleShield}
            title={
              !shieldPref
                ? 'Ad Shield preference: OFF. Click to enable.'
                : SANDBOX_OK[selectedServer.id]
                  ? 'Ad Shield active on this server. Click to disable.'
                  : `${selectedServer.name} does not support the Ad Shield. Try another server.`
            }
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              shieldActive
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
            }`}
          >
            {shieldActive ? (
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <ShieldOff className="w-3.5 h-3.5 text-amber-400" />
            )}
            <span>{shieldActive ? 'Shield ON' : 'Shield OFF'}</span>
          </button>

          <button
            onClick={handleReload}
            title="Reload Video Player"
            className="p-2 rounded-xl bg-[#151a26] text-zinc-400 hover:text-white hover:bg-[#1d2435] border border-zinc-700/60 transition-colors"
          >
            <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
          <button
            onClick={() => setIsTheaterMode(!isTheaterMode)}
            title={isTheaterMode ? 'Exit Theater Mode' : 'Theater Mode'}
            className="hidden sm:flex p-2 rounded-xl bg-[#151a26] text-zinc-400 hover:text-white hover:bg-[#1d2435] border border-zinc-700/60 transition-colors"
          >
            {isTheaterMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Video Container (16:9 Aspect Ratio) */}
      <div className="relative aspect-video w-full bg-black border-x border-b border-zinc-800 rounded-b-2xl overflow-hidden shadow-2xl">
        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0a0d14]/85 backdrop-blur-sm">
            <div className="w-12 h-12 border-4 border-zinc-800 border-t-cyan-400 rounded-full animate-spin mb-3"></div>
            <p className="text-sm font-bold text-white">Connecting to {selectedServer.name}...</p>
            <p className="text-xs text-zinc-400 mt-1">Please wait a moment while the stream loads</p>
          </div>
        )}

        {/* Video Embed Iframe */}
        <iframe
          key={`${iframeKey}-${embedUrl}-${sandboxEnabled ? 'shield' : 'raw'}`}
          src={embedUrl}
          title={title ? `${title} Player` : 'Video Player'}
          onLoad={handleIframeLoad}
          sandbox={sandboxEnabled ? SANDBOX : undefined}
          referrerPolicy={referrerPolicy}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          className="absolute inset-0 w-full h-full border-0"
        />
      </div>

      {/* Helpful Tips */}
      <div className="mt-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#10141e]/70 border border-zinc-800 text-xs text-zinc-400">
        <Zap className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-white font-semibold">TomocoTV Tip: </strong>
          Ad Shield blocks programmatic redirects on supported servers. If a server refuses to load or shows a sandbox warning, toggle <strong className="text-emerald-300">Shield</strong> off or switch to another server above.
        </div>
      </div>
    </div>
  );
}
