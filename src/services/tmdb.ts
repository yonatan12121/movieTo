import { MediaItem, Season, Genre, PaginatedResponse } from '@/types';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const DEFAULT_API_KEY = '844dba0bfd8f3a4f3799f6130ef9e335';

function getApiKey(): string {
  const key =
    process.env.NEXT_PUBLIC_TMDB_API_KEY ||
    process.env.TMDB_API_KEY ||
    DEFAULT_API_KEY;
  return key.trim();
}

// Fallback dataset for build time / offline resilience
const FALLBACK_MOVIES: MediaItem[] = [
  {
    id: 872585,
    title: 'Oppenheimer',
    overview: 'The story of J. Robert Oppenheimer’s role in the development of the atomic bomb during World War II.',
    poster_path: '/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    backdrop_path: '/rLb2cw0iwO1ekqofvPIvRrx050e.jpg',
    media_type: 'movie',
    vote_average: 8.1,
    vote_count: 9000,
    popularity: 250,
    release_date: '2023-07-19',
    runtime: 181,
    genres: [{ id: 18, name: 'Drama' }, { id: 36, name: 'History' }],
  },
  {
    id: 157336,
    title: 'Interstellar',
    overview: 'The adventures of a group of explorers who make use of a newly discovered wormhole to surpass the limitations on human space travel and conquer the vast distances involved in an interstellar voyage.',
    poster_path: '/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    backdrop_path: '/xJHokMbljvjADYdit5fK5VQsXEG.jpg',
    media_type: 'movie',
    vote_average: 8.4,
    vote_count: 35000,
    popularity: 200,
    release_date: '2014-11-05',
    runtime: 169,
    genres: [{ id: 12, name: 'Adventure' }, { id: 18, name: 'Drama' }, { id: 878, name: 'Sci-Fi' }],
  },
  {
    id: 299534,
    title: 'Avengers: Endgame',
    overview: 'After the devastating events of Avengers: Infinity War, the universe is in ruins due to the efforts of the Mad Titan, Thanos.',
    poster_path: '/or06FN3Dka5tukK1e9sl16pB3iy.jpg',
    backdrop_path: '/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg',
    media_type: 'movie',
    vote_average: 8.3,
    vote_count: 24000,
    popularity: 180,
    release_date: '2019-04-24',
    runtime: 181,
    genres: [{ id: 12, name: 'Adventure' }, { id: 878, name: 'Sci-Fi' }, { id: 28, name: 'Action' }],
  },
  {
    id: 550,
    title: 'Fight Club',
    overview: 'A ticking-time-bomb insomniac and a slippery soap salesman channel primal male aggression into a shocking new form of therapy.',
    poster_path: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg',
    backdrop_path: '/hZkgoQYus5vegHoetLkCJzb17zJ.jpg',
    media_type: 'movie',
    vote_average: 8.4,
    vote_count: 28000,
    popularity: 150,
    release_date: '1999-10-15',
    runtime: 139,
    genres: [{ id: 18, name: 'Drama' }],
  },
];

const FALLBACK_SHOWS: MediaItem[] = [
  {
    id: 1434,
    name: 'Family Guy',
    overview: 'Sick, twisted and politically incorrect, the animated series features the adventures of the Griffin family.',
    poster_path: '/hw2vi8HsOt32f19g4KVwgm2ZuQI.jpg',
    backdrop_path: '/jb4qT5z029i6oE9N68g4zW1m7Rk.jpg',
    media_type: 'tv',
    vote_average: 7.3,
    vote_count: 4200,
    popularity: 300,
    first_air_date: '1999-01-31',
    number_of_seasons: 22,
    number_of_episodes: 420,
    seasons: [
      { id: 1, name: 'Season 18', overview: '', poster_path: null, season_number: 18, episode_count: 20 },
      { id: 2, name: 'Season 1', overview: '', poster_path: null, season_number: 1, episode_count: 7 },
    ],
    genres: [{ id: 16, name: 'Animation' }, { id: 35, name: 'Comedy' }],
  },
  {
    id: 1396,
    name: 'Breaking Bad',
    overview: 'Walter White, a New Mexico chemistry teacher, is diagnosed with Stage III cancer and given a prognosis of two years left to live.',
    poster_path: '/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg',
    backdrop_path: '/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
    media_type: 'tv',
    vote_average: 8.9,
    vote_count: 14000,
    popularity: 280,
    first_air_date: '2008-01-20',
    number_of_seasons: 5,
    number_of_episodes: 62,
    genres: [{ id: 18, name: 'Drama' }, { id: 80, name: 'Crime' }],
  },
  {
    id: 66732,
    name: 'Stranger Things',
    overview: 'When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces and one strange little girl.',
    poster_path: '/49WJfeN0moxb9IPfGn8AIqMGskD.jpg',
    backdrop_path: '/56v2KjBlU4XaOv9rVYEQypROD7P.jpg',
    media_type: 'tv',
    vote_average: 8.6,
    vote_count: 17000,
    popularity: 270,
    first_air_date: '2016-07-15',
    number_of_seasons: 4,
    number_of_episodes: 34,
    genres: [{ id: 18, name: 'Drama' }, { id: 10765, name: 'Sci-Fi & Fantasy' }, { id: 9648, name: 'Mystery' }],
  },
];

async function fetchFromTMDB<T>(
  endpoint: string,
  params: Record<string, string | number | boolean | undefined> = {}
): Promise<T> {
  const apiKey = getApiKey();
  const validEntries = Object.entries(params).filter(([, v]) => v !== undefined);
  const queryParams = new URLSearchParams({
    api_key: apiKey,
    language: 'en-US',
    ...validEntries.reduce((acc, [k, v]) => {
      acc[k] = String(v);
      return acc;
    }, {} as Record<string, string>),
  });

  const url = `${TMDB_BASE_URL}${endpoint}?${queryParams.toString()}`;

  try {
    const res = await fetch(url, {
      next: { revalidate: 3600 },
      headers: {
        Accept: 'application/json',
      },
    });

    if (!res.ok) {
      console.warn(`TMDB API Error [${res.status}] for ${endpoint}`);
      throw new Error(`TMDB API returned ${res.status}`);
    }

    return await res.json();
  } catch (error) {
    console.warn(`TMDB fetch failed for ${endpoint}, using graceful fallback`);
    throw error;
  }
}

// 1. Trending
export async function getTrending(
  mediaType: 'all' | 'movie' | 'tv' = 'all',
  timeWindow: 'day' | 'week' = 'day'
): Promise<MediaItem[]> {
  try {
    const data = await fetchFromTMDB<PaginatedResponse<MediaItem>>(
      `/trending/${mediaType}/${timeWindow}`
    );
    return data.results.map((item) => ({
      ...item,
      media_type: item.media_type || (mediaType === 'all' ? (item.title ? 'movie' : 'tv') : mediaType),
    }));
  } catch {
    return mediaType === 'tv' ? FALLBACK_SHOWS : [...FALLBACK_MOVIES, ...FALLBACK_SHOWS];
  }
}

// 2. Popular
export async function getPopular(mediaType: 'movie' | 'tv' = 'movie', page = 1): Promise<MediaItem[]> {
  try {
    const data = await fetchFromTMDB<PaginatedResponse<MediaItem>>(`/${mediaType}/popular`, { page });
    return data.results.map((item) => ({
      ...item,
      media_type: mediaType,
    }));
  } catch {
    return mediaType === 'tv' ? FALLBACK_SHOWS : FALLBACK_MOVIES;
  }
}

// 3. Top Rated
export async function getTopRated(mediaType: 'movie' | 'tv' = 'movie', page = 1): Promise<MediaItem[]> {
  try {
    const data = await fetchFromTMDB<PaginatedResponse<MediaItem>>(`/${mediaType}/top_rated`, { page });
    return data.results.map((item) => ({
      ...item,
      media_type: mediaType,
    }));
  } catch {
    return mediaType === 'tv' ? FALLBACK_SHOWS : FALLBACK_MOVIES;
  }
}

// 4. Upcoming
export async function getUpcomingMovies(page = 1): Promise<MediaItem[]> {
  try {
    const data = await fetchFromTMDB<PaginatedResponse<MediaItem>>('/movie/upcoming', { page });
    return data.results.map((item) => ({ ...item, media_type: 'movie' }));
  } catch {
    return FALLBACK_MOVIES;
  }
}

// 5. Discover by Genre
export async function getByGenre(
  mediaType: 'movie' | 'tv',
  genreId: number,
  page = 1
): Promise<MediaItem[]> {
  try {
    const data = await fetchFromTMDB<PaginatedResponse<MediaItem>>(`/discover/${mediaType}`, {
      with_genres: genreId,
      sort_by: 'popularity.desc',
      page,
    });
    return data.results.map((item) => ({
      ...item,
      media_type: mediaType,
    }));
  } catch {
    return mediaType === 'tv' ? FALLBACK_SHOWS : FALLBACK_MOVIES;
  }
}

// 6. Complete Details
export async function getMovieDetails(id: number | string): Promise<MediaItem> {
  try {
    const data = await fetchFromTMDB<MediaItem>(`/movie/${id}`, {
      append_to_response: 'credits,videos,similar,recommendations',
    });
    return {
      ...data,
      media_type: 'movie',
    };
  } catch {
    const found = FALLBACK_MOVIES.find((m) => String(m.id) === String(id)) || FALLBACK_MOVIES[0];
    return {
      ...found,
      id: Number(id) || found.id,
      media_type: 'movie',
      credits: {
        cast: [
          { id: 1, name: 'Lead Actor', original_name: 'Lead Actor', character: 'Main Protagonist', profile_path: null, order: 0 },
        ],
        crew: [],
      },
      similar: { results: FALLBACK_MOVIES },
    };
  }
}

export async function getTvDetails(id: number | string): Promise<MediaItem> {
  try {
    const data = await fetchFromTMDB<MediaItem>(`/tv/${id}`, {
      append_to_response: 'credits,videos,similar,recommendations',
    });
    return {
      ...data,
      media_type: 'tv',
    };
  } catch {
    const found = FALLBACK_SHOWS.find((s) => String(s.id) === String(id)) || FALLBACK_SHOWS[0];
    return {
      ...found,
      id: Number(id) || found.id,
      media_type: 'tv',
      credits: {
        cast: [
          { id: 1, name: 'Lead Actor', original_name: 'Lead Actor', character: 'Main Protagonist', profile_path: null, order: 0 },
        ],
        crew: [],
      },
      seasons: [
        { id: 1, name: 'Season 1', overview: 'First season', poster_path: null, season_number: 1, episode_count: 10 },
        { id: 2, name: 'Season 2', overview: 'Second season', poster_path: null, season_number: 2, episode_count: 10 },
        { id: 18, name: 'Season 18', overview: 'Season 18', poster_path: null, season_number: 18, episode_count: 20 },
      ],
      similar: { results: FALLBACK_SHOWS },
    };
  }
}

// 7. TV Season Details
export async function getTvSeasonDetails(
  tvId: number | string,
  seasonNumber: number
): Promise<Season> {
  try {
    return await fetchFromTMDB<Season>(`/tv/${tvId}/season/${seasonNumber}`);
  } catch {
    return {
      id: seasonNumber,
      name: `Season ${seasonNumber}`,
      overview: `Season ${seasonNumber} overview`,
      poster_path: null,
      season_number: seasonNumber,
      episodes: Array.from({ length: 20 }, (_, i) => ({
        id: i + 1,
        name: `Episode ${i + 1}`,
        overview: `Episode ${i + 1} synopsis and details.`,
        vote_average: 8.0,
        vote_count: 100,
        air_date: '2024-01-01',
        episode_number: i + 1,
        season_number: seasonNumber,
        still_path: null,
        runtime: 25,
      })),
    };
  }
}

// 8. Search
export async function searchMulti(query: string, page = 1): Promise<MediaItem[]> {
  if (!query.trim()) return [];
  try {
    const data = await fetchFromTMDB<PaginatedResponse<MediaItem>>('/search/multi', {
      query: encodeURIComponent(query),
      page,
      include_adult: false,
    });
    return data.results
      .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
      .map((item) => ({
        ...item,
        media_type: item.media_type || (item.title ? 'movie' : 'tv'),
      }));
  } catch {
    const qLower = query.toLowerCase();
    return [...FALLBACK_MOVIES, ...FALLBACK_SHOWS].filter(
      (item) =>
        (item.title && item.title.toLowerCase().includes(qLower)) ||
        (item.name && item.name.toLowerCase().includes(qLower))
    );
  }
}

// 9. Discover Filter Engine
export async function discoverMedia({
  mediaType = 'movie',
  genreId,
  sortBy = 'popularity.desc',
  year,
  page = 1,
}: {
  mediaType?: 'movie' | 'tv';
  genreId?: number;
  sortBy?: string;
  year?: string;
  page?: number;
}): Promise<PaginatedResponse<MediaItem>> {
  const params: Record<string, string | number | boolean | undefined> = {
    sort_by: sortBy,
    page,
    include_adult: false,
  };

  if (genreId) {
    params.with_genres = genreId;
  }

  if (year) {
    if (mediaType === 'movie') {
      params.primary_release_year = year;
    } else {
      params.first_air_date_year = year;
    }
  }

  try {
    const data = await fetchFromTMDB<PaginatedResponse<MediaItem>>(`/discover/${mediaType}`, params);
    return {
      ...data,
      results: data.results.map((item) => ({
        ...item,
        media_type: mediaType,
      })),
    };
  } catch {
    const fallbackResults = mediaType === 'tv' ? FALLBACK_SHOWS : FALLBACK_MOVIES;
    return {
      page: 1,
      results: fallbackResults,
      total_pages: 1,
      total_results: fallbackResults.length,
    };
  }
}

// 10. Genres List
export const GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
  10759: 'Action & Adventure',
  10762: 'Kids',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
};

export async function getGenres(mediaType: 'movie' | 'tv' = 'movie'): Promise<Genre[]> {
  try {
    const data = await fetchFromTMDB<{ genres: Genre[] }>(`/genre/${mediaType}/list`);
    return data.genres;
  } catch {
    return [
      { id: 28, name: 'Action' },
      { id: 35, name: 'Comedy' },
      { id: 18, name: 'Drama' },
      { id: 878, name: 'Sci-Fi' },
      { id: 16, name: 'Animation' },
    ];
  }
}
