import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getTvDetails } from '@/services/tmdb';
import WatchTvClient from './WatchTvClient';

export const revalidate = 86400; // Cache on edge CDN for 24h across all seasons/episodes

interface WatchTvPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: WatchTvPageProps) {
  const { id } = await params;
  try {
    const tv = await getTvDetails(id);
    return {
      title: `Watch ${tv.name || 'TV Series'} - TomocoTV`,
      description: `Watch ${tv.name} full episodes in HD online on TomocoTV.`,
    };
  } catch {
    return {
      title: 'Watch TV Episode - TomocoTV',
    };
  }
}

export default async function WatchTvPage({ params }: WatchTvPageProps) {
  const { id } = await params;
  let tv;

  try {
    tv = await getTvDetails(id);
  } catch (error) {
    console.error('Failed to load TV show for watching:', error);
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen pt-24 pb-16 flex items-center justify-center">
          <div className="w-10 h-10 border-4 border-zinc-800 border-t-cyan-400 rounded-full animate-spin" />
        </div>
      }
    >
      <WatchTvClient tv={tv} />
    </Suspense>
  );
}
