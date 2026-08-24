'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bookmark, Clock, Trash2, Film, Tv, Play } from 'lucide-react';
import { useWatchlist } from '@/context/WatchlistContext';
import MediaCard from '@/components/MediaCard';
import Image from 'next/image';
import { getImageUrl } from '@/lib/utils';

export default function WatchlistPage() {
  const [activeTab, setActiveTab] = useState<'watchlist' | 'history'>('watchlist');
  const { watchlist, history, removeFromHistory, clearHistory } = useWatchlist();

  return (
    <div className="min-h-screen pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-2.5">
            <Bookmark className="w-8 h-8 text-cyan-400" />
            <span>My Library</span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Access your saved favorites and view recently watched episodes.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-2 bg-[#131825] p-1.5 rounded-2xl border border-zinc-800 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab('watchlist')}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-black transition-all ${
              activeTab === 'watchlist'
                ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-md shadow-cyan-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Watchlist ({watchlist.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-black transition-all ${
              activeTab === 'history'
                ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-md shadow-cyan-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Watch History ({history.length})</span>
          </button>
        </div>
      </div>

      {/* Tab 1: Watchlist */}
      {activeTab === 'watchlist' && (
        <div className="mt-8">
          {watchlist.length === 0 ? (
            <div className="my-12 py-16 text-center bg-[#131825]/40 border border-zinc-800 rounded-3xl max-w-md mx-auto">
              <Bookmark className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white">Your Watchlist is Empty</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Save movies and TV shows you want to watch later by clicking the bookmark button on any title.
              </p>
              <Link
                href="/browse"
                className="inline-block mt-4 px-5 py-2.5 bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black text-xs font-black rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-cyan-500/20"
              >
                Explore Titles
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
              {watchlist.map((item) => (
                <div key={`${item.media_type}-${item.id}`} className="flex justify-center">
                  <MediaCard item={item} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: History */}
      {activeTab === 'history' && (
        <div className="mt-8">
          {history.length === 0 ? (
            <div className="my-12 py-16 text-center bg-[#131825]/40 border border-zinc-800 rounded-3xl max-w-md mx-auto">
              <Clock className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white">No Watch History</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Titles and episodes you start watching will automatically appear here for quick resumption.
              </p>
              <Link
                href="/"
                className="inline-block mt-4 px-5 py-2.5 bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black text-xs font-black rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-cyan-500/20"
              >
                Discover Movies
              </Link>
            </div>
          ) : (
            <div>
              <div className="flex justify-end mb-4">
                <button
                  onClick={clearHistory}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131825] hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-400 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All History</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {history.map((item) => {
                  const isTv = item.media_type === 'tv';
                  const watchUrl = isTv
                    ? `/watch/tv/${item.id}?season=${item.season || 1}&episode=${item.episode || 1}`
                    : `/watch/movie/${item.id}`;

                  return (
                    <div
                      key={`${item.media_type}-${item.id}-${item.season}-${item.episode}`}
                      className="group bg-[#131825]/70 border border-zinc-800 hover:border-cyan-500/40 rounded-2xl overflow-hidden p-3 flex gap-3 transition-all"
                    >
                      <div className="relative w-24 aspect-[2/3] rounded-xl overflow-hidden bg-[#0a0d14] flex-shrink-0">
                        {item.poster_path ? (
                          <Image
                            src={getImageUrl(item.poster_path, 'w300')}
                            alt={item.title}
                            fill
                            sizes="96px"
                            className="object-cover group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-zinc-600">
                            {isTv ? <Tv className="w-6 h-6" /> : <Film className="w-6 h-6" />}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] uppercase font-black px-2 py-0.2 bg-[#171d2c] text-cyan-300 rounded border border-cyan-500/20">
                              {isTv ? 'TV Series' : 'Movie'}
                            </span>
                            <button
                              onClick={() => removeFromHistory(item.id)}
                              className="text-zinc-500 hover:text-red-400 p-1 transition-colors"
                              title="Remove"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <h4 className="text-sm font-bold text-white truncate mt-1 group-hover:text-cyan-400 transition-colors">
                            {item.title}
                          </h4>

                          {isTv && (
                            <p className="text-xs text-zinc-400 mt-0.5">
                              Season {item.season} • Episode {item.episode}
                            </p>
                          )}
                        </div>

                        <Link
                          href={watchUrl}
                          className="mt-3 flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black text-xs font-black shadow-md shadow-cyan-500/20 hover:opacity-90 transition-all"
                        >
                          <Play className="w-3.5 h-3.5 fill-black" />
                          <span>Resume Playback</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
