import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, Star, Calendar, Tv, Layers } from 'lucide-react';
import { getTvDetails } from '@/services/tmdb';
import { getImageUrl, formatRating, formatYear } from '@/lib/utils';
import VideoPlayer from '@/components/VideoPlayer';
import EpisodeSelector from '@/components/EpisodeSelector';
import WatchHistoryLogger from '@/components/WatchHistoryLogger';
import MediaRow from '@/components/MediaRow';

interface WatchTvPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ season?: string; episode?: string }>;
}

export async function generateMetadata({ params, searchParams }: WatchTvPageProps) {
  const { id } = await params;
  const { season = '1', episode = '1' } = await searchParams;
  try {
    const tv = await getTvDetails(id);
    return {
      title: `Watch ${tv.name || 'TV Series'} S${season} E${episode} - TomocoTV`,
      description: `Watch ${tv.name} Season ${season} Episode ${episode} in HD online on TomocoTV.`,
    };
  } catch {
    return {
      title: 'Watch TV Episode - TomocoTV',
    };
  }
}

export default async function WatchTvPage({ params, searchParams }: WatchTvPageProps) {
  const { id } = await params;
  const { season: seasonQuery = '1', episode: episodeQuery = '1' } = await searchParams;

  const currentSeason = parseInt(seasonQuery, 10) || 1;
  const currentEpisode = parseInt(episodeQuery, 10) || 1;

  let tv;

  try {
    tv = await getTvDetails(id);
  } catch (error) {
    console.error('Failed to load TV show for watching:', error);
    notFound();
  }

  const title = tv.name || 'Untitled Show';
  const year = formatYear(tv.first_air_date);
  const rating = formatRating(tv.vote_average);
  const seasons = tv.seasons || [];
  const similarShows = tv.recommendations?.results?.length
    ? tv.recommendations.results
    : tv.similar?.results || [];

  return (
    <div className="min-h-screen pt-20 pb-16">
      {/* Auto Log into History */}
      <WatchHistoryLogger
        id={tv.id}
        title={title}
        poster_path={tv.poster_path}
        backdrop_path={tv.backdrop_path}
        media_type="tv"
        season={currentSeason}
        episode={currentEpisode}
        episode_name={`Season ${currentSeason} Episode ${currentEpisode}`}
        timestamp={Date.now()}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between py-3 mb-2">
          <Link
            href={`/tv/${tv.id}`}
            className="inline-flex items-center gap-2 text-xs font-bold text-zinc-400 hover:text-white transition-colors bg-[#131825]/90 px-3.5 py-1.5 rounded-xl border border-zinc-800"
          >
            <ArrowLeft className="w-4 h-4 text-cyan-400" />
            <span>Show Details</span>
          </Link>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 font-black">
              S{currentSeason} : E{currentEpisode}
            </span>
            <span className="hidden sm:inline font-semibold">• {title}</span>
          </div>
        </div>

        {/* Video Player Section with Multi-Server Switcher */}
        <div className="mb-8">
          <VideoPlayer
            tmdbId={tv.id}
            type="tv"
            season={currentSeason}
            episode={currentEpisode}
            title={`${title} S${currentSeason}E${currentEpisode}`}
          />
        </div>

        {/* Episode Selector Box */}
        <div className="mb-10">
          <EpisodeSelector
            tvId={tv.id}
            seasons={seasons}
            currentSeason={currentSeason}
            currentEpisode={currentEpisode}
          />
        </div>

        {/* Show Info Card */}
        <div className="bg-[#10141e]/90 border border-zinc-800 rounded-2xl p-6 shadow-xl mb-10">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <div className="relative w-28 sm:w-36 aspect-[2/3] rounded-xl overflow-hidden bg-[#0a0d14] border border-zinc-800 flex-shrink-0">
              {tv.poster_path ? (
                <Image
                  src={getImageUrl(tv.poster_path, 'w300')}
                  alt={title}
                  fill
                  sizes="144px"
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-600">
                  <Tv className="w-8 h-8" />
                </div>
              )}
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black rounded-md text-[11px] font-black uppercase">
                  TV Series
                </span>
                <span className="px-2.5 py-0.5 bg-[#171d2c] text-cyan-300 rounded-md text-[11px] font-bold border border-cyan-500/20">
                  Season {currentSeason} Episode {currentEpisode}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white">{title}</h1>

              {tv.tagline && (
                <p className="text-zinc-400 italic text-sm mt-1">&ldquo;{tv.tagline}&rdquo;</p>
              )}

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-3 text-xs sm:text-sm text-zinc-300 font-bold">
                {tv.vote_average > 0 && (
                  <div className="flex items-center gap-1 text-amber-400 font-black">
                    <Star className="w-4 h-4 fill-amber-400" />
                    <span>{rating}</span>
                  </div>
                )}
                {year && (
                  <div className="flex items-center gap-1 text-zinc-400">
                    <Calendar className="w-4 h-4 text-cyan-400" />
                    <span>{year}</span>
                  </div>
                )}
                {tv.number_of_seasons && (
                  <div className="flex items-center gap-1 text-zinc-400">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <span>{tv.number_of_seasons} Seasons</span>
                  </div>
                )}
              </div>

              {tv.genres && tv.genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {tv.genres.map((g) => (
                    <span
                      key={g.id}
                      className="px-2.5 py-0.5 bg-[#171d2c] text-zinc-300 rounded-lg text-xs font-semibold border border-zinc-700/60"
                    >
                      {g.name}
                    </span>
                  ))}
                </div>
              )}

              <p className="text-zinc-300 text-sm leading-relaxed mt-4">
                {tv.overview || 'No synopsis available.'}
              </p>
            </div>
          </div>
        </div>

        {/* Similar Shows */}
        {similarShows.length > 0 && (
          <div className="-mx-4 sm:-mx-6 lg:-mx-8">
            <MediaRow
              title="Recommended TV Shows"
              subtitle="You might also like these series"
              items={similarShows.slice(0, 12)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
