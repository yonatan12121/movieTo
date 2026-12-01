'use client';

import React, { useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { MediaItem } from '@/types';
import MediaCard from './MediaCard';

interface MediaRowProps {
  title: string;
  subtitle?: string;
  items: MediaItem[];
  exploreHref?: string;
  rankBadge?: boolean;
}

export default function MediaRow({ title, subtitle, items, exploreHref, rankBadge = false }: MediaRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  const handleScroll = (direction: 'left' | 'right') => {
    if (rowRef.current) {
      const { scrollLeft, clientWidth } = rowRef.current;
      const scrollAmount = clientWidth * 0.75;
      rowRef.current.scrollTo({
        left: direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  if (!items || items.length === 0) return null;

  return (
    <section className="relative my-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-end justify-between mb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
            <span className="w-1.5 h-6 bg-gradient-to-b from-[#1CB7FF] to-[#2FF58B] rounded-full inline-block"></span>
            {title}
          </h2>
          {subtitle && <p className="text-xs sm:text-sm text-zinc-400 mt-1">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2">
          {exploreHref && (
            <Link
              href={exploreHref}
              prefetch={false}
              className="text-xs sm:text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400 hover:opacity-80 flex items-center gap-1 mr-2 transition-opacity"
            >
              <span>Explore All</span>
              <ArrowRight className="w-4 h-4 text-emerald-400" />
            </Link>
          )}

          {/* Desktop Left/Right Buttons */}
          <button
            onClick={() => handleScroll('left')}
            aria-label="Scroll left"
            className="hidden sm:flex p-2 rounded-xl bg-[#131825] border border-zinc-800 text-zinc-400 hover:text-white hover:border-cyan-500/40 hover:bg-[#1c2336] transition-all"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleScroll('right')}
            aria-label="Scroll right"
            className="hidden sm:flex p-2 rounded-xl bg-[#131825] border border-zinc-800 text-zinc-400 hover:text-white hover:border-cyan-500/40 hover:bg-[#1c2336] transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Row of Media Cards */}
      <div
        ref={rowRef}
        className="flex items-start gap-4 overflow-x-auto no-scrollbar scroll-smooth pb-4 pt-1"
      >
        {items.map((item, idx) => (
          <div key={`${item.media_type || 'item'}-${item.id}`} className="relative flex-shrink-0">
            {rankBadge && (
              <div className="absolute -top-2 -left-2 z-30 w-7 h-7 rounded-lg bg-gradient-to-tr from-[#1CB7FF] to-[#2FF58B] text-black font-black text-xs flex items-center justify-center shadow-lg shadow-cyan-500/30">
                #{idx + 1}
              </div>
            )}
            <MediaCard item={item} />
          </div>
        ))}
      </div>
    </section>
  );
}
