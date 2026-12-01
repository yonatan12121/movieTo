'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, Film, Loader2 } from 'lucide-react';
import { searchMulti } from '@/services/tmdb';
import { MediaItem } from '@/types';
import MediaCard from '@/components/MediaCard';

export default function SearchClient() {
  const searchParams = useSearchParams();
  const query = (searchParams.get('q') || '').trim();

  const [results, setResults] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!query) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    async function runSearch() {
      setIsLoading(true);
      try {
        const items = await searchMulti(query);
        if (active) setResults(items);
      } catch (err) {
        console.error('Search page error:', err);
        if (active) setResults([]);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    runSearch();
    return () => {
      active = false;
    };
  }, [query]);

  return (
    <div className="min-h-screen pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Search Header */}
      <div className="pb-6 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-emerald-500/20 text-cyan-400 border border-cyan-500/30">
            <Search className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              {query ? (
                <>
                  Search Results for &ldquo;
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400">
                    {query}
                  </span>
                  &rdquo;
                </>
              ) : (
                'Search Movies & TV Series'
              )}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
              {isLoading
                ? 'Searching catalog...'
                : query
                  ? `Found ${results.length} titles matching your search.`
                  : 'Type a title or keyword in the search bar above to begin.'}
            </p>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {isLoading ? (
        <div className="py-24 flex flex-col items-center justify-center text-zinc-400">
          <Loader2 className="w-10 h-10 text-cyan-400 animate-spin mb-3" />
          <p className="text-sm font-medium">Searching for &ldquo;{query}&rdquo;...</p>
        </div>
      ) : query && results.length === 0 ? (
        <div className="my-12 py-16 text-center bg-[#131825]/40 border border-zinc-800 rounded-3xl max-w-lg mx-auto">
          <Film className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">No titles found for &ldquo;{query}&rdquo;</h3>
          <p className="text-xs text-zinc-400 mt-1 max-w-xs mx-auto">
            Please check your spelling or explore the catalog by genre.
          </p>
          <Link
            href="/browse"
            prefetch={false}
            className="inline-block mt-4 px-5 py-2.5 bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black text-xs font-black rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-cyan-500/20"
          >
            Browse All Titles
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 mt-8">
          {results.map((item) => (
            <div key={`${item.media_type}-${item.id}`} className="flex justify-center">
              <MediaCard item={item} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
