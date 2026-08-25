'use client';

import React, { useState, useEffect } from 'react';
import { Server, RotateCw, Maximize2, Minimize2, Sparkles, Zap, Shield } from 'lucide-react';
import { STREAMING_SERVERS } from '@/services/streaming';
import { StreamingServer } from '@/types';
import { useAdBlock, FILTERING_MODES } from '@/context/AdBlockContext';
import ClickShieldOverlay from './ClickShieldOverlay';

interface VideoPlayerProps {
  tmdbId: number;
  type: 'movie' | 'tv';
  season?: number;
  episode?: number;
  title?: string;
}

export default function VideoPlayer({
  tmdbId,
  type,
  season = 1,
  episode = 1,
  title = 'Movie/Show',
}: VideoPlayerProps) {
  const [selectedServer, setSelectedServer] = useState<StreamingServer>(STREAMING_SERVERS[0]);
  const [isLoading, setIsLoading] = useState(true);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const { mode, getSandboxAttributes, toggleModal, blockedCount } = useAdBlock();
  const currentModeInfo = FILTERING_MODES[mode];

  const embedUrl =
    type === 'movie'
      ? selectedServer.getMovieUrl(tmdbId)
      : selectedServer.getTvUrl(tmdbId, season, episode);

  const handleServerChange = (server: StreamingServer) => {
    if (server.id === selectedServer.id) return;
    setIsLoading(true);
    setSelectedServer(server);
    setIframeKey((prev) => prev + 1);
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
  }, [tmdbId, type, season, episode]);

  const sandboxAttrs = getSandboxAttributes();

  return (
    <div className={`w-full transition-all duration-300 ${isTheaterMode ? 'max-w-full' : 'max-w-6xl'} mx-auto`}>
      {/* Top Server Selection & AdBlock Shield Toolbar */}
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

        {/* Player Controls & uBlock Origin Shield Quick Button */}
        <div className="flex items-center gap-2 ml-auto">
          {/* AdBlock Shield Quick Trigger */}
          <button
            onClick={toggleModal}
            title={`AdBlock Shield: ${currentModeInfo.name} Mode (${blockedCount} Protected)`}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#151a26] hover:bg-[#1f2638] text-xs font-bold text-zinc-300 hover:text-white border border-cyan-500/30 transition-all shadow-sm"
          >
            <div
              className={`w-4 h-4 rounded-sm flex items-center justify-center text-white ${
                mode !== 'off' ? 'bg-[#dc2626]' : 'bg-zinc-600'
              }`}
            >
              <Shield className="w-3 h-3 fill-white" />
            </div>
            <span className="hidden sm:inline font-semibold">Shield:</span>
            <span style={{ color: currentModeInfo.color }} className="capitalize font-bold">
              {currentModeInfo.label}
            </span>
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

      {/* Video Container (16:9 Aspect Ratio) with HTML5 AdBlock Sandboxing */}
      <div className="relative aspect-video w-full bg-black border-x border-b border-zinc-800 rounded-b-2xl overflow-hidden shadow-2xl">
        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0a0d14]/85 backdrop-blur-sm">
            <div className="w-12 h-12 border-4 border-zinc-800 border-t-cyan-400 rounded-full animate-spin mb-3"></div>
            <p className="text-sm font-bold text-white">Connecting to {selectedServer.name}...</p>
            <p className="text-xs text-zinc-400 mt-1">Please wait a moment while the stream loads</p>
          </div>
        )}

        {/* Video Embed Iframe protected by Service Worker & Scriptlet Defusers */}
        <iframe
          key={`${iframeKey}-${embedUrl}`}
          src={embedUrl}
          title={title ? `${title} Player` : 'Video Player'}
          onLoad={handleIframeLoad}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          allowFullScreen
          className="absolute inset-0 w-full h-full border-0"
        />

        {/* Click Shield Membrane - Intercepts first-click popunder triggers */}
        <ClickShieldOverlay serverName={selectedServer.name} />
      </div>

      {/* Helpful Tips & AdBlock Shield Status */}
      <div className="mt-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#10141e]/70 border border-zinc-800 text-xs text-zinc-400">
        <Zap className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-white font-semibold">TomocoTV Streaming: </strong>
          If a stream says &quot;Content Not Available&quot;, tap another server button above (<span className="text-cyan-400 font-semibold">MegaCloud</span>, <span className="text-emerald-400 font-semibold">UpCloud</span>, <span className="text-purple-400 font-semibold">EmbedSu</span>, or <span className="text-amber-400 font-semibold">VidSrc</span>) to switch source instantly!
        </div>
      </div>
    </div>
  );
}
