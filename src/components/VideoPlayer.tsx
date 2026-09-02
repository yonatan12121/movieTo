'use client';

import React, { useState, useEffect } from 'react';
import {
  Server,
  RotateCw,
  Maximize2,
  Minimize2,
  Sparkles,
  Zap,
  Shield,
  PlaySquare,
  Globe,
} from 'lucide-react';
import { STREAMING_SERVERS, getDefaultServer } from '@/services/streaming';
import { StreamingServer } from '@/types';
import { useAdBlock, FILTERING_MODES } from '@/context/AdBlockContext';
import NativeVideoPlayer from './NativeVideoPlayer';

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
  const { mode, blockedCount, toggleModal } = useAdBlock();
  const [selectedServer, setSelectedServer] = useState<StreamingServer>(getDefaultServer());
  const [playerType, setPlayerType] = useState<'embed' | 'native'>('embed');
  const [customStreamUrl, setCustomStreamUrl] = useState<string>('');
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const currentModeInfo = FILTERING_MODES[mode];

  // Compute embed URL
  const embedUrl =
    type === 'movie'
      ? selectedServer.getMovieUrl(tmdbId, imdbId)
      : selectedServer.getTvUrl(tmdbId, season, episode, imdbId);

  const handleServerChange = (server: StreamingServer) => {
    if (server.id === selectedServer.id && playerType === 'embed') return;
    setPlayerType('embed');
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

  return (
    <div className={`w-full transition-all duration-300 ${isTheaterMode ? 'max-w-full' : 'max-w-6xl'} mx-auto`}>
      {/* Top Server & Mode Selection Toolbar */}
      <div className="bg-[#10141e]/95 border border-zinc-800 rounded-t-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-emerald-500/20 text-cyan-400 border border-cyan-500/30">
            {playerType === 'native' ? <PlaySquare className="w-4 h-4" /> : <Server className="w-4 h-4" />}
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Player Mode
            </span>
            <div className="text-xs font-medium text-zinc-200 flex items-center gap-1.5">
              <span>Current:</span>
              <span className="text-emerald-400 font-bold">
                {playerType === 'native' ? 'Native HLS Player' : selectedServer.name}
              </span>
            </div>
          </div>
        </div>

        {/* Server & Player Mode Switcher Badges */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Native Player Mode Tab */}
          <button
            onClick={() => setPlayerType('native')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              playerType === 'native'
                ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-lg shadow-cyan-500/20 scale-105'
                : 'bg-[#151a26] text-zinc-300 hover:bg-[#1d2435] hover:text-white border border-zinc-700/60'
            }`}
          >
            <Zap className={`w-3 h-3 ${playerType === 'native' ? 'text-black fill-black' : 'text-cyan-400'}`} />
            <span>Native Stream (HLS)</span>
            <span className={`text-[9px] px-1 py-0.2 rounded font-black ${playerType === 'native' ? 'bg-black/30 text-black' : 'bg-zinc-900 text-zinc-400'}`}>
              Zero Ads
            </span>
          </button>

          {/* Embed Streaming Servers */}
          {STREAMING_SERVERS.map((server) => {
            const isActive = playerType === 'embed' && server.id === selectedServer.id;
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

        {/* Player Controls & AdBlock Quick Trigger */}
        <div className="flex items-center gap-2 ml-auto">
          {playerType === 'embed' && (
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
          )}

          {playerType === 'embed' && (
            <button
              onClick={handleReload}
              title="Reload Video Player"
              className="p-2 rounded-xl bg-[#151a26] text-zinc-400 hover:text-white hover:bg-[#1d2435] border border-zinc-700/60 transition-colors"
            >
              <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
            </button>
          )}
          <button
            onClick={() => setIsTheaterMode(!isTheaterMode)}
            title={isTheaterMode ? 'Exit Theater Mode' : 'Theater Mode'}
            className="hidden sm:flex p-2 rounded-xl bg-[#151a26] text-zinc-400 hover:text-white hover:bg-[#1d2435] border border-zinc-700/60 transition-colors"
          >
            {isTheaterMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Video View Area */}
      {playerType === 'native' ? (
        <div className="space-y-3">
          <NativeVideoPlayer
            src={customStreamUrl || 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'}
            title={title ? `${title} (Native HLS)` : 'Native Stream'}
          />

          {/* Direct Stream URL Input Bar */}
          <div className="p-3 bg-[#10141e] border border-zinc-800 rounded-xl flex items-center gap-3">
            <Globe className="w-4 h-4 text-cyan-400 flex-shrink-0" />
            <input
              type="text"
              placeholder="Paste direct HLS (.m3u8) or MP4 stream URL to play with custom player..."
              value={customStreamUrl}
              onChange={(e) => setCustomStreamUrl(e.target.value)}
              className="flex-1 bg-transparent text-xs text-white placeholder-zinc-500 focus:outline-none"
            />
            {customStreamUrl && (
              <button
                onClick={() => setCustomStreamUrl('')}
                className="text-xs text-zinc-400 hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      ) : (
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
            key={`${iframeKey}-${embedUrl}`}
            src={embedUrl}
            title={title ? `${title} Player` : 'Video Player'}
            onLoad={handleIframeLoad}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            allowFullScreen
            className="absolute inset-0 w-full h-full border-0"
          />
        </div>
      )}

      {/* Helpful Tips & Server Fallback Notice */}
      <div className="mt-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-[#10141e]/70 border border-zinc-800 text-xs text-zinc-400">
        <Zap className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="text-white font-semibold">TomocoTV Streaming: </strong>
          If an embed server is buffering or slow, tap another server button above (<span className="text-cyan-400 font-semibold">VidLink</span>, <span className="text-purple-400 font-semibold">EmbedSu</span>, <span className="text-emerald-400 font-semibold">VidAPI</span>, or <span className="text-amber-400 font-semibold">VidSrc</span>) or switch to <span className="text-cyan-400 font-semibold">Native Stream (HLS)</span> mode!
        </div>
      </div>
    </div>
  );
}
