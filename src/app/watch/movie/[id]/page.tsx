import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, Star, Calendar, Clock, Film } from 'lucide-react';
import { getMovieDetails } from '@/services/tmdb';
import { getImageUrl, formatRating, formatYear, formatDuration } from '@/lib/utils';
import VideoPlayer from '@/components/VideoPlayer';
import WatchHistoryLogger from '@/components/WatchHistoryLogger';
import MediaRow from '@/components/MediaRow';

export const revalidate = 86400; // Cache on edge CDN for 24h

interface WatchMoviePageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: WatchMoviePageProps) {
  const { id } = await params;
  try {
    const movie = await getMovieDetails(id);
    return {
      title: `Watching: ${movie.title || 'Movie'} - TomocoTV`,
      description: `Watch ${movie.title} full movie in HD quality online on TomocoTV.`,
    };
  } catch {
    return {
      title: 'Watch Movie - TomocoTV',
    };
  }
}

export default async function WatchMoviePage({ params }: WatchMoviePageProps) {
  const { id } = await params;
  let movie;

  try {
    movie = await getMovieDetails(id);
  } catch (error) {
    console.error('Failed to load movie for watching:', error);
    notFound();
  }

  const title = movie.title || 'Untitled Movie';
  const year = formatYear(movie.release_date);
  const rating = formatRating(movie.vote_average);
  const duration = formatDuration(movie.runtime);
  const similarMovies = movie.recommendations?.results?.length
    ? movie.recommendations.results
    : movie.similar?.results || [];

  return (
    <div className="min-h-screen pt-20 pb-16">
      {/* Auto Log into History */}
      <WatchHistoryLogger
        id={movie.id}
        title={title}
        poster_path={movie.poster_path}
        backdrop_path={movie.backdrop_path}
        media_type="movie"
        timestamp={Date.now()}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between py-3 mb-2">
          <Link
            href={`/movie/${movie.id}`}
            className="inline-flex items-center gap-2 text-xs font-bold text-zinc-400 hover:text-white transition-colors bg-[#131825]/90 px-3.5 py-1.5 rounded-xl border border-zinc-800"
          >
            <ArrowLeft className="w-4 h-4 text-cyan-400" />
            <span>Movie Details</span>
          </Link>

          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 font-black">
              CINEMA PLAYER
            </span>
            <span className="hidden sm:inline">• Full Movie</span>
          </div>
        </div>

        {/* Video Player Section with Multi-Server Switcher */}
        <div className="mb-8">
          <VideoPlayer
            tmdbId={movie.id}
            type="movie"
            title={title}
          />
        </div>

        {/* Movie Info Card */}
        <div className="bg-[#10141e]/90 border border-zinc-800 rounded-2xl p-6 shadow-xl mb-10">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <div className="relative w-28 sm:w-36 aspect-[2/3] rounded-xl overflow-hidden bg-[#0a0d14] border border-zinc-800 flex-shrink-0">
              {movie.poster_path ? (
                <Image
                  src={getImageUrl(movie.poster_path, 'w300')}
                  alt={title}
                  fill
                  sizes="144px"
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-600">
                  <Film className="w-8 h-8" />
                </div>
              )}
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="px-2.5 py-0.5 bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] text-black rounded-md text-[11px] font-black uppercase">
                  Movie
                </span>
                <span className="px-2.5 py-0.5 bg-[#171d2c] text-cyan-300 rounded-md text-[11px] font-bold border border-cyan-500/20">
                  HD 1080p
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white">{title}</h1>

              {movie.tagline && (
                <p className="text-zinc-400 italic text-sm mt-1">&ldquo;{movie.tagline}&rdquo;</p>
              )}

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 mt-3 text-xs sm:text-sm text-zinc-300 font-bold">
                {movie.vote_average > 0 && (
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
                {duration && (
                  <div className="flex items-center gap-1 text-zinc-400">
                    <Clock className="w-4 h-4 text-emerald-400" />
                    <span>{duration}</span>
                  </div>
                )}
              </div>

              {movie.genres && movie.genres.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {movie.genres.map((g) => (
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
                {movie.overview || 'No synopsis available.'}
              </p>
            </div>
          </div>
        </div>

        {/* Similar Movies */}
        {similarMovies.length > 0 && (
          <div className="-mx-4 sm:-mx-6 lg:-mx-8">
            <MediaRow
              title="Recommended Movies"
              subtitle="You might also like these movies"
              items={similarMovies.slice(0, 12)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
