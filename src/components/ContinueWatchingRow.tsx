'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Play, X, Clock, Trash2 } from 'lucide-react';
import { useWatchlist } from '@/context/WatchlistContext';
import { getImageUrl } from '@/lib/utils';

export default function ContinueWatchingRow() {
  const { history, removeFromHistory, clearHistory } = useWatchlist();

  if (history.length === 0) return null;

  return (
    <section className="relative my-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
          <span className="w-1.5 h-6 bg-gradient-to-b from-[#1CB7FF] to-[#2FF58B] rounded-full inline-block"></span>
          <Clock className="w-5 h-5 text-cyan-400" />
          <span>Continue Watching</span>
        </h2>

        <button
          onClick={clearHistory}
          className="text-xs text-zinc-500 hover:text-zinc-300 flex items-center gap-1 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear History</span>
        </button>
      </div>

      <div className="flex items-start gap-4 overflow-x-auto no-scrollbar scroll-smooth pb-4 pt-1">
        {history.map((item) => {
          const isTv = item.media_type === 'tv';
          const watchUrl = isTv
            ? `/watch/tv/${item.id}?season=${item.season || 1}&episode=${item.episode || 1}`
            : `/watch/movie/${item.id}`;

          return (
            <div
              key={`${item.media_type}-${item.id}-${item.season}-${item.episode}`}
              className="group relative flex flex-col flex-shrink-0 w-52 sm:w-60 transition-all"
            >
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#131825] border border-zinc-800 shadow-md group-hover:border-cyan-500/40 group-hover:shadow-cyan-500/10">
                {/* Fallback container underneath */}
                <div className="absolute inset-0 w-full h-full bg-gradient-to-tr from-[#131825] to-[#0a0d14] flex flex-col items-center justify-center p-3 text-zinc-400 text-xs text-center font-bold">
                  <Play className="w-6 h-6 text-cyan-400/50 mb-1" />
                  <span className="line-clamp-2">{item.title}</span>
                </div>

                {(item.backdrop_path || item.poster_path) && (
                  <Image
                    src={getImageUrl(item.backdrop_path || item.poster_path, 'w500')}
                    alt={item.title}
                    fill
                    sizes="240px"
                    onError={(e) => {
                      const target = e.currentTarget;
                      target.style.display = 'none';
                    }}
                    className="object-cover group-hover:scale-105 transition-transform duration-300 z-10"
                  />
                )}

                {/* Gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14]/90 via-transparent to-black/30 z-20 pointer-events-none" />

                {/* Remove button */}
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    removeFromHistory(item.id);
                  }}
                  className="absolute top-2 right-2 p-1 rounded-full bg-black/75 hover:bg-red-600 text-zinc-300 hover:text-white transition-colors z-20"
                  title="Remove from history"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                {/* Play button overlay */}
                <Link
                  href={watchUrl}
                  prefetch={false}
                  className="absolute inset-0 flex items-center justify-center z-10"
                >
                  <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#1CB7FF] to-[#2FF58B] text-black flex items-center justify-center shadow-lg shadow-cyan-500/30 transform scale-90 group-hover:scale-100 transition-transform">
                    <Play className="w-5 h-5 fill-black ml-0.5" />
                  </div>
                </Link>

                {/* TV Episode or Movie tag */}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 z-10">
                  {isTv && (
                    <span className="inline-block px-2 py-0.5 rounded-md bg-cyan-500 text-black text-[10px] font-black">
                      S{item.season} E{item.episode}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-2">
                <Link
                  href={watchUrl}
                  prefetch={false}
                  className="text-sm font-semibold text-zinc-200 group-hover:text-cyan-400 truncate block transition-colors"
                >
                  {item.title}
                </Link>
                {isTv && item.episode_name && (
                  <p className="text-xs text-zinc-400 truncate">{item.episode_name}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
