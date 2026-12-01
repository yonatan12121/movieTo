import React, { Suspense } from 'react';
import SearchClient from './SearchClient';

export const metadata = {
  title: 'Search Movies & TV Series - TomocoTV',
  description: 'Search thousands of movies and TV shows on TomocoTV.',
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center">
          <div className="w-10 h-10 border-4 border-zinc-800 border-t-cyan-400 rounded-full animate-spin" />
        </div>
      }
    >
      <SearchClient />
    </Suspense>
  );
}
