'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Search, X, Star, Film, Tv, Loader2 } from 'lucide-react';
import { MediaItem } from '@/types';
import { getImageUrl, formatYear, formatRating } from '@/lib/utils';
import { searchMulti } from '@/services/tmdb';
import { trackEvent } from '@/lib/analyticsClient';

interface SearchBarProps {
  onSelect?: () => void;
}

export default function SearchBar({ onSelect }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const searchRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const items = await searchMulti(query);
        setResults(items.slice(0, 6)); // Top 6 results
        setIsOpen(true);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsLoading(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;
    trackEvent('search', { query: cleaned, resultsCount: results.length });
    setIsOpen(false);
    onSelect?.();
    router.push(`/search?q=${encodeURIComponent(cleaned)}`);
  };

  const handleSelectItem = (item: MediaItem) => {
    const cleaned = query.trim();
    if (cleaned.length >= 2) {
      trackEvent('search', { query: cleaned, resultsCount: results.length });
    }
    setIsOpen(false);
    setQuery('');
    onSelect?.();
    const type = item.media_type === 'tv' ? 'tv' : 'movie';
    router.push(`/${type}/${item.id}`);
  };

  return (
    <div ref={searchRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (e.target.value.trim()) setIsOpen(true);
          }}
          onFocus={() => {
            if (results.length > 0) setIsOpen(true);
          }}
          placeholder="Search movies, TV shows..."
          className="w-full bg-[#131825]/90 text-white placeholder-zinc-400 text-sm pl-10 pr-10 py-2 rounded-full border border-zinc-800 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20 transition-all duration-200 shadow-inner"
        />
        <Search className="w-4 h-4 text-cyan-400 absolute left-3.5 pointer-events-none" />
        {isLoading ? (
          <Loader2 className="w-4 h-4 text-cyan-400 absolute right-3.5 animate-spin" />
        ) : query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
            }}
            className="p-1 text-zinc-400 hover:text-white absolute right-3"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </form>

      {/* Instant Dropdown */}
      {isOpen && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#10141e]/98 backdrop-blur-xl border border-zinc-800/90 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="p-2 divide-y divide-zinc-800/50 max-h-[380px] overflow-y-auto">
            {results.map((item) => {
              const title = item.title || item.name || 'Untitled';
              const isTv = item.media_type === 'tv';
              const year = formatYear(item.release_date || item.first_air_date);

              return (
                <div
                  key={`${item.media_type}-${item.id}`}
                  onClick={() => handleSelectItem(item)}
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-800/60 cursor-pointer transition-colors group"
                >
                  <div className="relative w-10 h-14 rounded-lg bg-zinc-800 flex-shrink-0 overflow-hidden border border-zinc-700/50">
                    <div className="absolute inset-0 w-full h-full flex items-center justify-center text-zinc-600">
                      {isTv ? <Tv className="w-5 h-5" /> : <Film className="w-5 h-5" />}
                    </div>
                    {item.poster_path && (
                      <Image
                        src={getImageUrl(item.poster_path, 'w300')}
                        alt={title}
                        fill
                        sizes="40px"
                        onError={(e) => {
                          const target = e.currentTarget;
                          target.style.display = 'none';
                        }}
                        className="object-cover group-hover:scale-105 transition-transform z-10"
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-white truncate group-hover:text-cyan-400 transition-colors">
                      {title}
                    </h4>
                    <div className="flex items-center gap-2 text-xs text-zinc-400 mt-0.5">
                      <span className="px-1.5 py-0.2 bg-zinc-800 text-zinc-300 rounded text-[10px] uppercase font-bold border border-zinc-700">
                        {isTv ? 'TV' : 'Movie'}
                      </span>
                      {year && <span>{year}</span>}
                      {item.vote_average > 0 && (
                        <div className="flex items-center gap-0.5 text-amber-400 font-bold">
                          <Star className="w-3 h-3 fill-amber-400" />
                          <span>{formatRating(item.vote_average)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            onClick={handleSubmit}
            className="p-3 bg-[#0a0d14]/90 border-t border-zinc-800 text-center text-xs font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400 hover:opacity-90 cursor-pointer transition-opacity"
          >
            View all results for &ldquo;{query}&rdquo; &rarr;
          </div>
        </div>
      )}
    </div>
  );
}
