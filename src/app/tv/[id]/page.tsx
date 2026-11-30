import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Star, Calendar, Tv, ArrowLeft, Layers } from 'lucide-react';
import { getTvDetails } from '@/services/tmdb';
import { getImageUrl, formatRating, formatYear } from '@/lib/utils';
import MediaRow from '@/components/MediaRow';
import EpisodeSelector from '@/components/EpisodeSelector';
import TvDetailActions from './TvDetailActions';

export const revalidate = 86400; // Cache on edge CDN for 24h to save function invocations

interface TvPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: TvPageProps) {
  const { id } = await params;
  try {
    const tv = await getTvDetails(id);
    return {
      title: `${tv.name || 'TV Series'} - TomocoTV`,
      description: tv.overview,
    };
  } catch {
    return {
      title: 'TV Series - TomocoTV',
    };
  }
}

export default async function TvPage({ params }: TvPageProps) {
  const { id } = await params;
  let tv;

  try {
    tv = await getTvDetails(id);
  } catch (error) {
    console.error('Failed to load TV details:', error);
    notFound();
  }

  const title = tv.name || 'Untitled Show';
  const year = formatYear(tv.first_air_date);
  const rating = formatRating(tv.vote_average);
  const cast = tv.credits?.cast?.slice(0, 12) || [];
  const similarShows = tv.recommendations?.results?.length
    ? tv.recommendations.results
    : tv.similar?.results || [];

  const trailer = tv.videos?.results?.find(
    (v) => (v.type === 'Trailer' || v.type === 'Teaser') && v.site === 'YouTube'
  );

  const seasons = tv.seasons || [];

  return (
    <div className="min-h-screen pb-16">
      {/* Hero Backdrop */}
      <div className="relative w-full min-h-[500px] sm:min-h-[600px] flex items-end bg-[#0a0d14] overflow-hidden">
        {tv.backdrop_path && (
          <div className="absolute inset-0 z-0">
            <Image
              src={getImageUrl(tv.backdrop_path, 'w1280')}
              alt={title}
              fill
              priority
              className="object-cover object-top opacity-40 scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14] via-[#0a0d14]/75 to-transparent" />
            <div className="absolute inset-0 hero-side-gradient hidden md:block" />
          </div>
        )}

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-10 w-full">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-400 hover:text-white mb-6 transition-colors bg-[#131825]/80 px-3.5 py-1.5 rounded-xl border border-zinc-800 backdrop-blur-md"
          >
            <ArrowLeft className="w-4 h-4 text-cyan-400" />
            <span>Back to Home</span>
          </Link>

          <div className="flex flex-col md:flex-row gap-8 items-start">
            {/* Poster Card */}
            <div className="relative w-48 sm:w-56 md:w-64 aspect-[2/3] rounded-2xl overflow-hidden bg-[#131825] border border-zinc-800 shadow-2xl flex-shrink-0 mx-auto md:mx-0">
              {tv.poster_path ? (
                <Image
                  src={getImageUrl(tv.poster_path, 'w500')}
                  alt={title}
                  fill
                  priority
                  sizes="(max-width: 768px) 224px, 256px"
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-600">
                  <Tv className="w-12 h-12" />
                </div>
              )}
            </div>

            {/* Info Column */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 mb-2">
                <span className="px-3 py-0.5 rounded-full bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black font-black text-xs uppercase tracking-wider">
                  TV Series
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#131825] text-cyan-300 text-xs font-bold uppercase border border-cyan-500/20">
                  HD 1080p
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
                {title}
              </h1>

              {tv.tagline && (
                <p className="text-zinc-400 italic text-sm sm:text-base mt-2">&ldquo;{tv.tagline}&rdquo;</p>
              )}

              {/* Meta row */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 sm:gap-4 mt-4 text-xs sm:text-sm text-zinc-300 font-bold">
                {tv.vote_average > 0 && (
                  <div className="flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-500/15 text-amber-400 rounded-lg border border-amber-500/30">
                    <Star className="w-4 h-4 fill-amber-400" />
                    <span>{rating}</span>
                    <span className="text-amber-400/60 text-xs">/10</span>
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
                    <span>{tv.number_of_seasons} {tv.number_of_seasons === 1 ? 'Season' : 'Seasons'}</span>
                  </div>
                )}
              </div>

              {/* Genres */}
              {tv.genres && tv.genres.length > 0 && (
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-1.5 mt-3">
                  {tv.genres.map((g) => (
                    <Link
                      key={g.id}
                      href={`/browse?type=tv&genre=${g.id}`}
                      className="px-3 py-1 bg-[#131825]/90 hover:bg-[#1a2133] text-zinc-300 hover:text-white rounded-xl text-xs font-bold border border-zinc-800 transition-colors"
                    >
                      {g.name}
                    </Link>
                  ))}
                </div>
              )}

              {/* Storyline Overview */}
              <div className="mt-6">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400 mb-2">
                  Overview
                </h3>
                <p className="text-zinc-300 text-sm sm:text-base leading-relaxed max-w-2xl">
                  {tv.overview || 'No synopsis available.'}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="mt-6">
                <TvDetailActions
                  tvId={tv.id}
                  tv={tv}
                  trailerKey={trailer?.key || null}
                  title={title}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Episode Browser Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <EpisodeSelector
          tvId={tv.id}
          seasons={seasons}
          currentSeason={1}
          currentEpisode={1}
        />
      </section>

      {/* Cast Section */}
      {cast.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
          <h2 className="text-xl font-black text-white mb-4 flex items-center gap-2.5">
            <span className="w-1.5 h-5 bg-gradient-to-b from-[#1CB7FF] to-[#2FF58B] rounded-full inline-block"></span>
            Top Cast
          </h2>
          <div className="flex items-start gap-4 overflow-x-auto no-scrollbar pb-4 pt-1">
            {cast.map((actor) => (
              <div key={actor.id} className="flex flex-col items-center flex-shrink-0 w-24 sm:w-28 text-center">
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-[#131825] border-2 border-zinc-700 shadow-md mb-2">
                  {actor.profile_path ? (
                    <Image
                      src={getImageUrl(actor.profile_path, 'w300')}
                      alt={actor.name}
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-500 text-xs font-bold">
                      {actor.name.charAt(0)}
                    </div>
                  )}
                </div>
                <h4 className="text-xs font-bold text-zinc-200 line-clamp-1">{actor.name}</h4>
                <p className="text-[11px] text-zinc-400 line-clamp-1">{actor.character}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Similar & Recommended Shows */}
      {similarShows.length > 0 && (
        <div className="mt-8">
          <MediaRow
            title="Recommended TV Shows"
            subtitle="Shows similar to this title"
            items={similarShows.slice(0, 15)}
          />
        </div>
      )}
    </div>
  );
}
