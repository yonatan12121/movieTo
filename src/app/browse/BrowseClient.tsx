'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Compass, Filter, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { discoverMedia } from '@/services/tmdb';
import { MediaItem } from '@/types';
import MediaCard from '@/components/MediaCard';

const GENRE_LIST = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 27, name: 'Horror' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Sci-Fi' },
  { id: 53, name: 'Thriller' },
];

const SORT_OPTIONS = [
  { label: 'Most Popular', value: 'popularity.desc' },
  { label: 'Top Rated', value: 'vote_average.desc' },
  { label: 'Newest Releases', value: 'primary_release_date.desc' },
  { label: 'Most Voted', value: 'vote_count.desc' },
];

const YEARS = ['2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018'];

export default function BrowseClient() {
  const searchParams = useSearchParams();
  const rawType = searchParams.get('type') || 'movie';
  const rawGenre = searchParams.get('genre') || undefined;
  const rawSort = searchParams.get('sort') || 'popularity.desc';
  const rawYear = searchParams.get('year') || undefined;
  const rawPage = searchParams.get('page') || '1';

  const mediaType = (rawType === 'tv' ? 'tv' : 'movie') as 'movie' | 'tv';
  const genreId = rawGenre ? parseInt(rawGenre, 10) : undefined;
  const page = Math.max(1, parseInt(rawPage, 10) || 1);

  const [items, setItems] = useState<MediaItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      try {
        const data = await discoverMedia({
          mediaType,
          genreId,
          sortBy: rawSort,
          year: rawYear,
          page,
        });
        if (!active) return;
        setItems(data.results || []);
        setTotalPages(Math.min(data.total_pages || 1, 500));
      } catch (err) {
        console.error('Discover error:', err);
        if (active) {
          setItems([]);
          setTotalPages(1);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [mediaType, genreId, rawSort, rawYear, page]);

  const buildFilterUrl = (overrides: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    params.set('type', overrides.type !== undefined ? String(overrides.type) : mediaType);
    const nextGenre = 'genre' in overrides ? overrides.genre : genreId;
    if (nextGenre) params.set('genre', String(nextGenre));
    const nextSort = 'sort' in overrides ? overrides.sort : rawSort;
    if (nextSort) params.set('sort', String(nextSort));
    const nextYear = 'year' in overrides ? overrides.year : rawYear;
    if (nextYear) params.set('year', String(nextYear));
    if (overrides.page !== undefined) params.set('page', String(overrides.page));
    return `/browse?${params.toString()}`;
  };

  return (
    <div className="min-h-screen pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-2.5">
            <Compass className="w-8 h-8 text-cyan-400" />
            <span>Explore Catalog</span>
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Browse through thousands of free {mediaType === 'movie' ? 'Movies' : 'TV Series'} with custom filters.
          </p>
        </div>

        {/* Media Type Toggle */}
        <div className="flex items-center gap-2 bg-[#131825] p-1.5 rounded-2xl border border-zinc-800 self-start md:self-auto">
          <Link
            href={buildFilterUrl({ type: 'movie', page: 1 })}
            prefetch={false}
            className={`px-5 py-2 rounded-xl text-xs font-black transition-all ${
              mediaType === 'movie'
                ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-md shadow-cyan-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Movies
          </Link>
          <Link
            href={buildFilterUrl({ type: 'tv', page: 1 })}
            prefetch={false}
            className={`px-5 py-2 rounded-xl text-xs font-black transition-all ${
              mediaType === 'tv'
                ? 'bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black shadow-md shadow-cyan-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            TV Series
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="my-6 space-y-4">
        {/* Genre Tags */}
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block mb-2">
            Genres
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={buildFilterUrl({ genre: undefined, page: 1 })}
              prefetch={false}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                !genreId
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 font-extrabold'
                  : 'bg-[#131825] border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
              }`}
            >
              All Genres
            </Link>
            {GENRE_LIST.map((g) => {
              const isSelected = genreId === g.id;
              return (
                <Link
                  key={g.id}
                  href={buildFilterUrl({ genre: isSelected ? undefined : g.id, page: 1 })}
                  prefetch={false}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    isSelected
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 font-extrabold'
                      : 'bg-[#131825] border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
                  }`}
                >
                  {g.name}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Sort & Year */}
        <div className="flex flex-wrap items-center gap-4 pt-2">
          {/* Sort Options */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400 font-bold">Sort:</span>
            <div className="flex flex-wrap gap-1.5">
              {SORT_OPTIONS.map((s) => {
                const isSelected = rawSort === s.value;
                return (
                  <Link
                    key={s.value}
                    href={buildFilterUrl({ sort: s.value, page: 1 })}
                    prefetch={false}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
                      isSelected
                        ? 'bg-zinc-800 border-cyan-500/40 text-white font-bold'
                        : 'bg-[#131825]/70 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {s.label}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Year */}
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs text-zinc-400 font-bold">Year:</span>
            <div className="flex flex-wrap gap-1">
              <Link
                href={buildFilterUrl({ year: undefined, page: 1 })}
                prefetch={false}
                className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                  !rawYear ? 'bg-zinc-800 text-cyan-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                All
              </Link>
              {YEARS.map((y) => (
                <Link
                  key={y}
                  href={buildFilterUrl({ year: rawYear === y ? undefined : y, page: 1 })}
                  prefetch={false}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold ${
                    rawYear === y
                      ? 'bg-zinc-800 text-cyan-400'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {y}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Media Results Grid */}
      {isLoading ? (
        <div className="py-24 flex flex-col items-center justify-center text-zinc-400">
          <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mb-3" />
          <p className="text-sm font-medium">Loading catalog...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="py-20 text-center bg-[#131825]/40 rounded-3xl border border-zinc-800">
          <Filter className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">No titles match your filters</h3>
          <p className="text-xs text-zinc-400 mt-1">Try selecting different genres or reset filters</p>
          <Link
            href="/browse"
            prefetch={false}
            className="inline-block mt-4 px-5 py-2.5 bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black text-xs font-black rounded-xl hover:opacity-90 transition-opacity"
          >
            Reset All Filters
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 mt-6">
          {items.map((item) => (
            <div key={`${item.media_type || mediaType}-${item.id}`} className="flex justify-center">
              <MediaCard item={{ ...item, media_type: mediaType }} />
            </div>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && !isLoading && (
        <div className="flex items-center justify-center gap-3 mt-12 pt-6 border-t border-zinc-800">
          {page > 1 ? (
            <Link
              href={buildFilterUrl({ page: page - 1 })}
              prefetch={false}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#131825] hover:bg-[#1a2133] border border-zinc-800 text-zinc-300 hover:text-white text-xs font-bold transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous Page</span>
            </Link>
          ) : (
            <button
              disabled
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d1017] border border-zinc-900 text-zinc-600 text-xs font-bold cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous Page</span>
            </button>
          )}

          <span className="text-xs text-zinc-400 font-bold px-2">
            Page {page} of {totalPages}
          </span>

          {page < totalPages ? (
            <Link
              href={buildFilterUrl({ page: page + 1 })}
              prefetch={false}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] hover:opacity-90 text-black text-xs font-black shadow-md shadow-cyan-500/20 transition-all"
            >
              <span>Next Page</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          ) : (
            <button
              disabled
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0d1017] border border-zinc-900 text-zinc-600 text-xs font-bold cursor-not-allowed"
            >
              <span>Next Page</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
