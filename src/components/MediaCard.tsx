'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Play, Star, Bookmark, Film, Tv, Check } from 'lucide-react';
import { MediaItem } from '@/types';
import { getImageUrl, formatYear, formatRating } from '@/lib/utils';
import { useWatchlist } from '@/context/WatchlistContext';

interface MediaCardProps {
  item: MediaItem;
  priority?: boolean;
}

export default function MediaCard({ item, priority = false }: MediaCardProps) {
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();
  const [imageError, setImageError] = useState(false);
  const isSaved = isInWatchlist(item.id);

  const title = item.title || item.name || 'Untitled';
  const isTv = item.media_type === 'tv' || !item.title;
  const mediaType = isTv ? 'tv' : 'movie';
  const year = formatYear(item.release_date || item.first_air_date);
  const rating = formatRating(item.vote_average);

  const handleWatchlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSaved) {
      removeFromWatchlist(item.id);
    } else {
      addToWatchlist({ ...item, media_type: mediaType });
    }
  };

  const imagePath = !imageError ? (item.poster_path || item.backdrop_path) : null;

  return (
    <div className="group relative flex flex-col flex-shrink-0 w-40 sm:w-48 md:w-52 transition-all duration-300">
      <Link
        href={`/${mediaType}/${item.id}`}
        prefetch={false}
        className="block relative aspect-[2/3] w-full rounded-2xl overflow-hidden bg-[#131825] border border-zinc-800/80 shadow-md group-hover:shadow-2xl group-hover:border-cyan-500/40 group-hover:shadow-cyan-500/10 transition-all duration-300"
      >
        {/* Poster Image */}
        {imagePath ? (
          <Image
            src={getImageUrl(imagePath, 'w500')}
            alt={title}
            fill
            sizes="(max-width: 640px) 160px, (max-width: 768px) 192px, 208px"
            priority={priority}
            onError={() => setImageError(true)}
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-zinc-500 bg-gradient-to-b from-[#131825] to-[#0a0d14]">
            {isTv ? <Tv className="w-10 h-10 mb-2 text-cyan-400/60" /> : <Film className="w-10 h-10 mb-2 text-cyan-400/60" />}
            <span className="text-xs text-center font-bold text-zinc-300 line-clamp-3 leading-snug">{title}</span>
            {year && <span className="text-[10px] text-zinc-500 mt-1">{year}</span>}
          </div>
        )}

        {/* Quality / HD Badge - MovieBox Pill */}
        <div className="absolute top-2.5 left-2.5 z-10">
          <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider bg-black/75 backdrop-blur-md text-cyan-300 border border-cyan-500/30 rounded-md shadow-sm">
            HD
          </span>
        </div>

        {/* Rating Pill */}
        {item.vote_average > 0 && (
          <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 px-2 py-0.5 bg-black/80 backdrop-blur-md border border-amber-500/30 text-amber-400 rounded-md text-[11px] font-bold shadow-sm">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            <span>{rating}</span>
          </div>
        )}

        {/* Hover Overlay with MovieBox Glowing Play Button */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14]/95 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3 z-20">
          {/* Quick Play Center Button */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#1CB7FF] to-[#2FF58B] text-black flex items-center justify-center shadow-lg shadow-cyan-500/40 transform scale-75 group-hover:scale-100 transition-transform duration-300 hover:scale-110">
              <Play className="w-6 h-6 fill-black ml-0.5" />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 mt-auto">
            <span className="text-[11px] font-bold text-zinc-300 capitalize">
              {isTv ? 'TV Series' : 'Movie'}
            </span>
            <button
              onClick={handleWatchlistClick}
              title={isSaved ? 'Remove from Watchlist' : 'Add to Watchlist'}
              className={`p-2 rounded-lg backdrop-blur-md transition-all ${
                isSaved
                  ? 'bg-cyan-500 text-black border border-cyan-400'
                  : 'bg-zinc-900/90 text-zinc-300 hover:text-white hover:bg-zinc-800 border border-zinc-700'
              }`}
            >
              {isSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </Link>

      {/* Title & Metadata */}
      <div className="mt-2.5 flex flex-col">
        <Link
          href={`/${mediaType}/${item.id}`}
          prefetch={false}
          className="text-sm font-semibold text-zinc-200 group-hover:text-cyan-400 transition-colors line-clamp-1"
          title={title}
        >
          {title}
        </Link>
        <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
          {year && <span>{year}</span>}
          <span>•</span>
          <span className="capitalize">{isTv ? 'TV' : 'Movie'}</span>
        </div>
      </div>
    </div>
  );
}
