import React from 'react';
import HeroBanner from '@/components/HeroBanner';
import MediaRow from '@/components/MediaRow';
import ContinueWatchingRow from '@/components/ContinueWatchingRow';
import {
  getTrending,
  getPopular,
  getTopRated,
  getByGenre,
  getMovieDetails,
  getTvDetails,
} from '@/services/tmdb';

export const revalidate = 3600; // Cache for 1 hour

export default async function HomePage() {
  // Fetch main collections in parallel
  const [
    trendingAll,
    popularMovies,
    popularTv,
    topRatedMovies,
    actionMovies,
    sciFiMovies,
    animation,
    comedyMovies,
    horrorMovies,
  ] = await Promise.all([
    getTrending('all', 'day'),
    getPopular('movie'),
    getPopular('tv'),
    getTopRated('movie'),
    getByGenre('movie', 28), // Action
    getByGenre('movie', 878), // Sci-Fi
    getByGenre('movie', 16), // Animation
    getByGenre('movie', 35), // Comedy
    getByGenre('movie', 27), // Horror
  ]);

  // Pick top 5 featured titles for the MovieBox Hero Spotlight slider and enrich them with trailer/videos
  const topFeaturedBasic = trendingAll.slice(0, 5);
  const featuredFullList = await Promise.all(
    topFeaturedBasic.map(async (item) => {
      try {
        if (item.media_type === 'tv') {
          return await getTvDetails(item.id);
        }
        return await getMovieDetails(item.id);
      } catch {
        return item;
      }
    })
  );

  // Top 10 Today collection
  const top10Today = trendingAll.slice(0, 10);

  return (
    <div className="flex flex-col min-h-screen pb-16">
      {/* MovieBox Hero Carousel Spotlight (with 5 rotating titles) */}
      <HeroBanner items={featuredFullList} />

      {/* Local Continue Watching Row */}
      <ContinueWatchingRow />

      {/* Media Carousels in MovieBox Style */}
      <div className="space-y-4 -mt-6 sm:-mt-10 relative z-20">
        <MediaRow
          title="⚡ Trending Now"
          subtitle="Top movies and TV shows streaming right now on TomocoTV"
          items={trendingAll}
          exploreHref="/browse?sort=popularity.desc"
        />

        <MediaRow
          title="🏆 Top 10 Today"
          subtitle="The 10 most popular titles watched by viewers worldwide"
          items={top10Today}
          rankBadge={true}
        />

        <MediaRow
          title="🔥 Blockbuster Movies"
          subtitle="Popular Hollywood & international cinema"
          items={popularMovies}
          exploreHref="/browse?type=movie&sort=popularity.desc"
        />

        <MediaRow
          title="📺 Binge-Worthy TV Series"
          subtitle="Top trending television shows, dramas, and sitcoms"
          items={popularTv}
          exploreHref="/browse?type=tv&sort=popularity.desc"
        />

        <MediaRow
          title="🍿 Action & Thrillers"
          subtitle="High adrenaline movies, superhero sagas, and epic showdowns"
          items={actionMovies}
          exploreHref="/browse?type=movie&genre=28"
        />

        <MediaRow
          title="🚀 Sci-Fi & Cyberpunk"
          subtitle="Futuristic worlds, artificial intelligence, and space exploration"
          items={sciFiMovies}
          exploreHref="/browse?type=movie&genre=878"
        />

        <MediaRow
          title="🎌 Anime & Animation"
          subtitle="Masterpieces of animated cinema and Japanese anime"
          items={animation}
          exploreHref="/browse?type=movie&genre=16"
        />

        <MediaRow
          title="😂 Comedy Hits"
          subtitle="Laugh-out-loud favorites and family comedies"
          items={comedyMovies}
          exploreHref="/browse?type=movie&genre=35"
        />

        <MediaRow
          title="💀 Horror & Suspense"
          subtitle="Chilling ghost stories, psychological mysteries, and slashers"
          items={horrorMovies}
          exploreHref="/browse?type=movie&genre=27"
        />
      </div>
    </div>
  );
}
