'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Play, Film, Star, Bookmark, Check, Info, Sparkles, ChevronRight, ChevronLeft } from 'lucide-react';
import { MediaItem } from '@/types';
import { getImageUrl, formatYear, formatRating } from '@/lib/utils';
import { useWatchlist } from '@/context/WatchlistContext';
import TrailerModal from './TrailerModal';

interface HeroBannerProps {
  items: MediaItem[];
}

export default function HeroBanner({ items }: HeroBannerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const { isInWatchlist, addToWatchlist, removeFromWatchlist } = useWatchlist();
  const [trailerOpen, setTrailerOpen] = useState(false);

  // Auto-advance spotlight every 7 seconds
  useEffect(() => {
    if (!items || items.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % items.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [items]);

  if (!items || items.length === 0) return null;

  const currentItem = items[currentIndex] || items[0];
  const title = currentItem.title || currentItem.name || 'Featured Title';
  const isTv = currentItem.media_type === 'tv' || !currentItem.title;
  const mediaType = isTv ? 'tv' : 'movie';
  const isSaved = isInWatchlist(currentItem.id);
  const year = formatYear(currentItem.release_date || currentItem.first_air_date);
  const rating = formatRating(currentItem.vote_average);

  const trailer = currentItem.videos?.results?.find(
    (v) => (v.type === 'Trailer' || v.type === 'Teaser') && v.site === 'YouTube'
  );

  const watchUrl = isTv
    ? `/watch/tv/${currentItem.id}?season=1&episode=1`
    : `/watch/movie/${currentItem.id}`;

  return (
    <div className="relative w-full min-h-[640px] lg:min-h-[760px] flex items-center bg-[#0a0d14] overflow-hidden">
      {/* Background Backdrop Image with Transitions */}
      {(currentItem.backdrop_path || currentItem.poster_path) && (
        <div key={currentItem.id} className="absolute inset-0 z-0 animate-in fade-in duration-700">
          <Image
            src={getImageUrl(currentItem.backdrop_path || currentItem.poster_path, 'w1280')}
            alt={title}
            fill
            priority
            onError={(e) => {
              const target = e.currentTarget;
              target.style.opacity = '0';
            }}
            className="object-cover object-top opacity-55 scale-105"
          />
          {/* Double Gradient overlays */}
          <div className="absolute inset-0 hero-gradient" />
          <div className="absolute inset-0 hero-side-gradient hidden md:block" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14] via-transparent to-[#0a0d14]/70" />
        </div>
      )}

      {/* Hero Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-28 sm:py-36 w-full flex flex-col justify-between min-h-[640px] lg:min-h-[760px]">
        <div className="max-w-2xl mt-auto pb-6">
          {/* MovieBox Spotlight Tag */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-cyan-500/25 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 fill-black" />
              <span>Trending Spotlight</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#131825]/90 text-zinc-300 text-xs font-semibold uppercase tracking-wider border border-zinc-700/60">
              {isTv ? 'TV Series' : 'Movie'}
            </span>
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-[1.1] drop-shadow-md">
            {title}
          </h1>

          {/* Meta Info Badges */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-3 sm:mt-4 text-xs sm:text-sm font-semibold text-zinc-300">
            {currentItem.vote_average > 0 && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/15 text-amber-400 rounded-lg border border-amber-500/30 font-bold">
                <Star className="w-4 h-4 fill-amber-400" />
                <span>{rating}</span>
                <span className="text-amber-400/60 text-xs">/10</span>
              </div>
            )}
            {year && <span>{year}</span>}
            <span className="text-zinc-600">•</span>
            <span className="px-2 py-0.5 bg-[#171d2c] text-cyan-300 rounded-md text-xs font-bold border border-cyan-500/20">
              HD 1080p
            </span>
            {currentItem.genres && currentItem.genres.length > 0 && (
              <>
                <span className="text-zinc-600">•</span>
                <div className="flex items-center gap-1.5 text-zinc-300">
                  {currentItem.genres.slice(0, 3).map((g) => (
                    <span key={g.id} className="text-zinc-300">
                      {g.name}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Synopsis */}
          <p className="mt-4 text-zinc-300 text-sm sm:text-base line-clamp-3 sm:line-clamp-4 leading-relaxed max-w-xl">
            {currentItem.overview || 'Experience high definition streaming now on TomocoTV.'}
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-6 sm:mt-8">
            <Link
              href={watchUrl}
              prefetch={false}
              className="flex items-center gap-2 px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] hover:from-[#38c2ff] hover:to-[#45f899] text-black font-extrabold text-sm sm:text-base shadow-xl shadow-cyan-500/20 hover:scale-105 active:scale-95 transition-all duration-200"
            >
              <Play className="w-5 h-5 fill-black ml-0.5" />
              <span>Watch Now</span>
            </Link>

            {trailer && (
              <button
                onClick={() => setTrailerOpen(true)}
                className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#131825]/90 hover:bg-[#1a2133] text-white font-semibold text-sm sm:text-base border border-zinc-700/70 backdrop-blur-md hover:scale-105 active:scale-95 transition-all duration-200"
              >
                <Film className="w-5 h-5 text-cyan-400" />
                <span>Trailer</span>
              </button>
            )}

            <button
              onClick={() => {
                if (isSaved) {
                  removeFromWatchlist(currentItem.id);
                } else {
                  addToWatchlist({ ...currentItem, media_type: mediaType });
                }
              }}
              className={`p-3.5 rounded-xl border backdrop-blur-md transition-all hover:scale-105 active:scale-95 ${
                isSaved
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                  : 'bg-[#131825]/90 border-zinc-700/70 text-zinc-300 hover:text-white'
              }`}
              title={isSaved ? 'Remove from Watchlist' : 'Add to Watchlist'}
            >
              {isSaved ? <Check className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
            </button>

            <Link
              href={`/${mediaType}/${currentItem.id}`}
              prefetch={false}
              className="p-3.5 rounded-xl bg-[#131825]/90 hover:bg-[#1a2133] border border-zinc-700/70 text-zinc-300 hover:text-white backdrop-blur-md transition-all hover:scale-105 active:scale-95"
              title="Details & Episodes"
            >
              <Info className="w-5 h-5" />
            </Link>
          </div>
        </div>

        {/* MovieBox Thumbnail Slide Selector */}
        {items.length > 1 && (
          <div className="flex items-center justify-between gap-4 pt-4 border-t border-zinc-800/40">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                Featured Spotlight:
              </span>
              <div className="flex items-center gap-1.5">
                {items.map((item, idx) => (
                  <button
                    key={item.id}
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      idx === currentIndex
                        ? 'w-8 bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B]'
                        : 'w-2 bg-zinc-700 hover:bg-zinc-500'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <button
                onClick={() => setCurrentIndex((prev) => (prev === 0 ? items.length - 1 : prev - 1))}
                aria-label="Previous Slide"
                className="p-2 rounded-lg bg-[#131825]/80 hover:bg-[#1c2336] border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentIndex((prev) => (prev + 1) % items.length)}
                aria-label="Next Slide"
                className="p-2 rounded-lg bg-[#131825]/80 hover:bg-[#1c2336] border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Trailer Modal */}
      {trailer && (
        <TrailerModal
          trailerKey={trailer.key}
          isOpen={trailerOpen}
          onClose={() => setTrailerOpen(false)}
          title={title}
        />
      )}
    </div>
  );
}
