import React, { Suspense } from 'react';
import BrowseClient from './BrowseClient';

export const metadata = {
  title: 'Explore Movies & TV Series - TomocoTV',
  description:
    'Filter and discover thousands of free movies and TV shows on TomocoTV by genre, release year, and popularity.',
};

export default function BrowsePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-24 pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center">
          <div className="w-10 h-10 border-4 border-zinc-800 border-t-cyan-400 rounded-full animate-spin" />
        </div>
      }
    >
      <BrowseClient />
    </Suspense>
  );
}
