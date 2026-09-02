'use client';

import React, { useState, useEffect, useRef } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  Settings,
  Tv,
  Subtitles,
  Sparkles,
  Zap,
} from 'lucide-react';

interface NativeVideoPlayerProps {
  src?: string; // Direct HLS (.m3u8) or MP4 video URL
  poster?: string;
  title?: string;
  autoPlay?: boolean;
}

export default function NativeVideoPlayer({
  src,
  poster,
  title,
  autoPlay = false,
}: NativeVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSettings, setShowSettings] = useState(false);
  const [qualityLevels, setQualityLevels] = useState<{ id: number; name: string }[]>([]);
  const [currentQuality, setCurrentQuality] = useState<number>(-1); // -1 = Auto

  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize HLS / Native Video playback
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    setIsLoading(true);

    // Destroy existing HLS instance if any
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHlsStream = src.includes('.m3u8') || src.includes('hls');

    if (isHlsStream && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
      });

      hlsRef.current = hls;
      hls.loadSource(src);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (event, data) => {
        setIsLoading(false);
        const levels = data.levels.map((level, idx) => ({
          id: idx,
          name: `${level.height}p (${Math.round(level.bitrate / 1000)} kbps)`,
        }));
        setQualityLevels(levels);
        if (autoPlay) {
          video.play().catch(() => {});
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (event, data) => {
        setCurrentQuality(data.level);
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              console.warn('[NativeVideoPlayer] Fatal network error, trying recoverMediaError');
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              console.warn('[NativeVideoPlayer] Fatal media error, trying recoverMediaError');
              hls.recoverMediaError();
              break;
            default:
              console.error('[NativeVideoPlayer] Unrecoverable error:', data);
              hls.destroy();
              break;
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl') || !isHlsStream) {
      // Native Safari HLS or regular MP4/WebM
      video.src = src;
      video.addEventListener('loadedmetadata', () => {
        setIsLoading(false);
        if (autoPlay) {
          video.play().catch(() => {});
        }
      });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [src, autoPlay]);

  // Video time & buffer tracking
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video) return;
    setCurrentTime(video.currentTime);

    // Calculate buffer progress
    if (video.buffered.length > 0) {
      for (let i = 0; i < video.buffered.length; i++) {
        if (
          video.buffered.start(i) <= video.currentTime &&
          video.currentTime <= video.buffered.end(i)
        ) {
          setBuffered((video.buffered.end(i) / (video.duration || 1)) * 100);
          break;
        }
      }
    }
  };

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (video) {
      setDuration(video.duration || 0);
      setIsLoading(false);
    }
  };

  // Controls actions
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const seekTo = (parseFloat(e.target.value) / 100) * duration;
    video.currentTime = seekTo;
    setCurrentTime(seekTo);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const newVol = parseFloat(e.target.value);
    video.volume = newVol;
    setVolume(newVol);
    setIsMuted(newVol === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleSkip = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(Math.max(video.currentTime + seconds, 0), duration);
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleQualityChange = (levelIndex: number) => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
      setCurrentQuality(levelIndex);
      setShowSettings(false);
    }
  };

  const handleSpeedChange = (rate: number) => {
    const video = videoRef.current;
    if (video) {
      video.playbackRate = rate;
      setPlaybackRate(rate);
      setShowSettings(false);
    }
  };

  // User activity tracker for auto-hiding controls
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false);
        setShowSettings(false);
      }
    }, 3000);
  };

  // Format time (HH:MM:SS or MM:SS)
  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds)) return '00:00';
    const hours = Math.floor(timeInSeconds / 3600);
    const minutes = Math.floor((timeInSeconds % 3600) / 60);
    const seconds = Math.floor(timeInSeconds % 60);

    const pad = (num: number) => num.toString().padStart(2, '0');

    if (hours > 0) {
      return `${hours}:${pad(minutes)}:${pad(seconds)}`;
    }
    return `${pad(minutes)}:${pad(seconds)}`;
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className="relative aspect-video w-full bg-black rounded-2xl overflow-hidden group shadow-2xl select-none"
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        poster={poster}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onWaiting={() => setIsLoading(true)}
        onPlaying={() => {
          setIsLoading(false);
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onClick={togglePlay}
        className="w-full h-full object-contain cursor-pointer"
        playsInline
      />

      {/* Loading Spinner Overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-xs pointer-events-none z-20">
          <div className="w-14 h-14 border-4 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin mb-3"></div>
          <p className="text-xs font-bold text-white tracking-wide">Buffering Stream...</p>
        </div>
      )}

      {/* Big Center Play/Pause Button on Pause */}
      {!isPlaying && !isLoading && (
        <button
          onClick={togglePlay}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-gradient-to-tr from-[#1CB7FF] to-[#2FF58B] flex items-center justify-center text-black shadow-2xl shadow-cyan-500/40 hover:scale-110 active:scale-95 transition-all z-20"
        >
          <Play className="w-8 h-8 fill-black ml-1" />
        </button>
      )}

      {/* Top Gradient & Title Overlay */}
      <div
        className={`absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent transition-opacity duration-300 z-10 flex items-center justify-between ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2 text-white font-bold text-sm truncate">
          <Sparkles className="w-4 h-4 text-cyan-400 flex-shrink-0" />
          <span className="truncate">{title || 'TomocoTV Native Stream'}</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#10141e]/80 border border-cyan-500/30 text-[11px] font-bold text-cyan-300">
          <Zap className="w-3 h-3 text-cyan-400" />
          <span>HLS Direct</span>
        </div>
      </div>

      {/* Settings Flyout Menu */}
      {showSettings && (
        <div className="absolute bottom-16 right-4 w-56 rounded-xl bg-[#151924]/95 backdrop-blur-md border border-zinc-700 p-3 shadow-2xl z-30 text-xs text-zinc-200 animate-in fade-in zoom-in-95 duration-150">
          {/* Quality Options */}
          {qualityLevels.length > 0 && (
            <div className="mb-3">
              <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                Quality
              </div>
              <div className="space-y-1">
                <button
                  onClick={() => handleQualityChange(-1)}
                  className={`w-full text-left px-2.5 py-1 rounded-lg transition-colors ${
                    currentQuality === -1
                      ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-black font-bold'
                      : 'hover:bg-zinc-800'
                  }`}
                >
                  Auto
                </button>
                {qualityLevels.map((lvl) => (
                  <button
                    key={lvl.id}
                    onClick={() => handleQualityChange(lvl.id)}
                    className={`w-full text-left px-2.5 py-1 rounded-lg transition-colors ${
                      currentQuality === lvl.id
                        ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-black font-bold'
                        : 'hover:bg-zinc-800'
                    }`}
                  >
                    {lvl.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Playback Speed */}
          <div>
            <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
              Speed
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                <button
                  key={rate}
                  onClick={() => handleSpeedChange(rate)}
                  className={`py-1 rounded-md text-center transition-colors ${
                    playbackRate === rate
                      ? 'bg-cyan-500 text-black font-bold'
                      : 'bg-zinc-800/80 hover:bg-zinc-700'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Controls Bar */}
      <div
        className={`absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent transition-opacity duration-300 z-20 flex flex-col gap-2 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Progress Bar with Buffer Indicator */}
        <div className="relative flex items-center group/progress h-3 cursor-pointer">
          {/* Background Track */}
          <div className="absolute inset-x-0 h-1 rounded-full bg-zinc-800/90 overflow-hidden">
            {/* Buffered Bar */}
            <div
              className="h-full bg-zinc-600/70 transition-all duration-200"
              style={{ width: `${buffered}%` }}
            />
          </div>

          {/* Played Progress Bar */}
          <div
            className="absolute left-0 h-1 rounded-full bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B]"
            style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
          />

          {/* Interactive Range Input */}
          <input
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={duration ? (currentTime / duration) * 100 : 0}
            onChange={handleSeek}
            className="absolute inset-x-0 w-full h-3 opacity-0 cursor-pointer"
          />
        </div>

        {/* Lower Toolbar: Buttons, Time, Volume, Quality, Fullscreen */}
        <div className="flex items-center justify-between gap-3 text-white text-xs">
          {/* Left: Play/Pause, Rewind, Fast Forward, Time */}
          <div className="flex items-center gap-3">
            <button
              onClick={togglePlay}
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-white" />}
            </button>

            <button
              onClick={() => handleSkip(-10)}
              title="Rewind 10s"
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleSkip(10)}
              title="Forward 10s"
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {/* Volume Slider */}
            <div className="flex items-center gap-1.5 group/vol">
              <button
                onClick={toggleMute}
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-red-400" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-16 h-1 bg-zinc-700 accent-cyan-400 rounded-full cursor-pointer opacity-80 group-hover/vol:opacity-100 transition-opacity"
              />
            </div>

            {/* Current Time / Duration */}
            <div className="text-[11px] font-mono text-zinc-300 ml-1">
              <span>{formatTime(currentTime)}</span>
              <span className="text-zinc-500 mx-1">/</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Right: Settings, PiP, Fullscreen */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(!showSettings)}
              title="Settings (Quality & Speed)"
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
