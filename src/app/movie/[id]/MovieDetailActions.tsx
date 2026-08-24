'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Play, Film, Bookmark, Check } from 'lucide-react';
import { MediaItem } from '@/types';
import { useWatchlist } from '@/context/WatchlistContext';
import TrailerModal from '@/components/TrailerModal';

interface MovieDetailActionsProps {
  movieId: number | string;
  movie: MediaItem;
  trailerKey: string | null;
  title: string;
}

export default function MovieDetailActions({
  movieId,
  movie,
  trailerKey,
  title,
}: MovieDetailActionsProps) {
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();
  const [trailerOpen, setTrailerOpen] = useState(false);
  const isSaved = isInWatchlist(Number(movieId));

  return (
    <>
      <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
        <Link
          href={`/watch/movie/${movieId}`}
          className="flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] hover:opacity-90 text-black font-black text-sm shadow-xl shadow-cyan-500/20 hover:scale-105 active:scale-95 transition-all"
        >
          <Play className="w-5 h-5 fill-black ml-0.5" />
          <span>Watch Movie</span>
        </Link>

        {trailerKey && (
          <button
            onClick={() => setTrailerOpen(true)}
            className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#131825]/90 hover:bg-[#1c2336] text-zinc-200 hover:text-white font-bold text-sm border border-zinc-700/70 transition-all hover:scale-105 active:scale-95"
          >
            <Film className="w-5 h-5 text-cyan-400" />
            <span>Trailer</span>
          </button>
        )}

        <button
          onClick={() => {
            if (isSaved) {
              removeFromWatchlist(Number(movieId));
            } else {
              addToWatchlist({ ...movie, media_type: 'movie' });
            }
          }}
          className={`flex items-center gap-2 px-5 py-3.5 rounded-xl border transition-all hover:scale-105 active:scale-95 text-sm font-bold ${
            isSaved
              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
              : 'bg-[#131825]/90 border-zinc-700/70 text-zinc-300 hover:text-white'
          }`}
        >
          {isSaved ? (
            <>
              <Check className="w-4 h-4" />
              <span>In Watchlist</span>
            </>
          ) : (
            <>
              <Bookmark className="w-4 h-4" />
              <span>Add to Watchlist</span>
            </>
          )}
        </button>
      </div>

      {trailerKey && (
        <TrailerModal
          trailerKey={trailerKey}
          isOpen={trailerOpen}
          onClose={() => setTrailerOpen(false)}
          title={title}
        />
      )}
    </>
  );
}
