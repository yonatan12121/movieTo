'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Play, ChevronLeft, ChevronRight, ListFilter, Film } from 'lucide-react';
import { Season } from '@/types';
import { getImageUrl, formatDuration } from '@/lib/utils';
import { getTvSeasonDetails } from '@/services/tmdb';

interface EpisodeSelectorProps {
  tvId: number | string;
  seasons: Season[];
  currentSeason: number;
  currentEpisode: number;
}

export default function EpisodeSelector({
  tvId,
  seasons,
  currentSeason,
  currentEpisode,
}: EpisodeSelectorProps) {
  const validSeasons = seasons.filter((s) => s.season_number > 0);
  const [selectedSeasonNumber, setSelectedSeasonNumber] = useState<number>(currentSeason);
  const [seasonData, setSeasonData] = useState<Season | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function loadSeason() {
      setIsLoading(true);
      try {
        const data = await getTvSeasonDetails(tvId, selectedSeasonNumber);
        if (isMounted) {
          setSeasonData(data);
        }
      } catch (err) {
        console.error('Error fetching season details:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadSeason();
    return () => {
      isMounted = false;
    };
  }, [tvId, selectedSeasonNumber]);

  const episodes = seasonData?.episodes || [];
  const currentEpIndex = episodes.findIndex((e) => e.episode_number === currentEpisode && selectedSeasonNumber === currentSeason);
  const prevEp = currentEpIndex > 0 ? episodes[currentEpIndex - 1] : null;
  const nextEp = currentEpIndex >= 0 && currentEpIndex < episodes.length - 1 ? episodes[currentEpIndex + 1] : null;

  return (
    <div className="bg-[#10141e]/90 border border-zinc-800/90 rounded-2xl p-4 sm:p-6 shadow-xl">
      {/* Top Header & Season Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-emerald-500/20 text-cyan-400 border border-cyan-500/30">
            <ListFilter className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">Episodes</h3>
            <p className="text-xs text-zinc-400">
              Season {selectedSeasonNumber} • {episodes.length} Episodes available
            </p>
          </div>
        </div>

        {/* Quick Prev / Next Episode Buttons */}
        <div className="flex items-center gap-2">
          {prevEp ? (
            <Link
              href={`/watch/tv/${tvId}?season=${selectedSeasonNumber}&episode=${prevEp.episode_number}`}
              prefetch={false}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#151a26] hover:bg-[#1f2637] text-zinc-300 hover:text-white text-xs font-bold border border-zinc-700/60 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev Ep</span>
            </Link>
          ) : (
            <button
              disabled
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0d1017] text-zinc-600 text-xs font-bold border border-zinc-800 cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Prev Ep</span>
            </button>
          )}

          {nextEp ? (
            <Link
              href={`/watch/tv/${tvId}?season=${selectedSeasonNumber}&episode=${nextEp.episode_number}`}
              prefetch={false}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-[#1CB7FF] to-[#2FF58B] hover:opacity-90 text-black text-xs font-black shadow-md shadow-cyan-500/20 transition-all"
            >
              <span>Next Ep</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          ) : (
            <button
              disabled
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0d1017] text-zinc-600 text-xs font-bold border border-zinc-800 cursor-not-allowed"
            >
              <span>Next Ep</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}

          {/* Season Selector Dropdown */}
          <select
            value={selectedSeasonNumber}
            onChange={(e) => setSelectedSeasonNumber(Number(e.target.value))}
            className="bg-[#151a26] text-white text-xs sm:text-sm font-bold rounded-xl px-3.5 py-2 border border-zinc-700/70 focus:outline-none focus:border-cyan-400 cursor-pointer"
          >
            {validSeasons.map((s) => (
              <option key={s.id} value={s.season_number} className="bg-[#10141e] text-white">
                Season {s.season_number} ({s.episode_count || 0} eps)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Episodes List / Grid */}
      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center text-zinc-400">
          <div className="w-8 h-8 border-3 border-zinc-800 border-t-cyan-400 rounded-full animate-spin mb-3"></div>
          <p className="text-xs font-medium">Loading episodes for Season {selectedSeasonNumber}...</p>
        </div>
      ) : episodes.length === 0 ? (
        <div className="py-8 text-center text-zinc-400 text-xs">
          No episodes found for this season.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 max-h-[500px] overflow-y-auto pr-1">
          {episodes.map((ep) => {
            const isActive =
              currentSeason === selectedSeasonNumber && currentEpisode === ep.episode_number;

            return (
              <Link
                key={ep.id}
                href={`/watch/tv/${tvId}?season=${selectedSeasonNumber}&episode=${ep.episode_number}`}
                prefetch={false}
                className={`flex items-start gap-3 p-3 rounded-2xl border transition-all duration-200 group ${
                  isActive
                    ? 'bg-cyan-950/40 border-cyan-500/60 shadow-lg shadow-cyan-950/50'
                    : 'bg-[#131825]/70 hover:bg-[#181f30] border-zinc-800/80 hover:border-cyan-500/30'
                }`}
              >
                {/* Episode Still / Thumbnail */}
                <div className="relative w-28 h-18 rounded-xl bg-[#0a0d14] overflow-hidden flex-shrink-0 border border-zinc-800">
                  {ep.still_path ? (
                    <Image
                      src={getImageUrl(ep.still_path, 'w300')}
                      alt={ep.name}
                      fill
                      sizes="112px"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-600">
                      <Film className="w-6 h-6" />
                    </div>
                  )}

                  {/* Play Overlay */}
                  <div
                    className={`absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity ${
                      isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center ${
                        isActive
                          ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-black'
                          : 'bg-white/90 text-black'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </div>
                  </div>

                  {/* Ep Number Badge */}
                  <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-black/85 text-[10px] font-black text-cyan-300 border border-cyan-500/20">
                    EP {ep.episode_number}
                  </div>
                </div>

                {/* Episode Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <h4
                      className={`text-sm font-bold truncate ${
                        isActive ? 'text-cyan-400' : 'text-zinc-200 group-hover:text-white'
                      }`}
                    >
                      {ep.episode_number}. {ep.name || `Episode ${ep.episode_number}`}
                    </h4>
                    {isActive && (
                      <span className="flex-shrink-0 text-[10px] font-black px-1.5 py-0.2 bg-gradient-to-r from-cyan-500 to-emerald-500 text-black rounded-md">
                        Playing
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-zinc-400 line-clamp-2 mt-1">
                    {ep.overview || 'No description available for this episode.'}
                  </p>

                  <div className="flex items-center gap-2 text-[11px] text-zinc-500 mt-1.5">
                    {ep.air_date && <span>{ep.air_date}</span>}
                    {ep.runtime && (
                      <>
                        <span>•</span>
                        <span>{formatDuration(ep.runtime)}</span>
                      </>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
