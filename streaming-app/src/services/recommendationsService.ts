/**
 * Enhanced Recommendations Service
 * Provides dynamic movie and TV show recommendations using TMDB API
 * Includes franchise/collection support and similar content recommendations
 */

import { Movie } from '../types/Movie';
import { TVSeries } from '../types/Series';
import { logger } from '../utils/logger';

const TMDB_API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// Process TMDB movie data into our Movie type
const processMovie = (tmdbMovie: any): Movie => {
  return {
    id: tmdbMovie.id.toString(),
    tmdbId: tmdbMovie.id.toString(),
    title: tmdbMovie.title || 'Unknown Title',
    year: tmdbMovie.release_date ? new Date(tmdbMovie.release_date).getFullYear() : 0,
    rating: tmdbMovie.vote_average || 0,
    genre: tmdbMovie.genre_ids?.map((id: number) => getGenreName(id)).join(', ') || 'Unknown',
    plot: tmdbMovie.overview || 'No plot available',
    poster: tmdbMovie.poster_path 
      ? `https://image.tmdb.org/t/p/w500${tmdbMovie.poster_path}`
      : 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDI4MCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyODAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjE0MCIgeT0iMjAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTRBM0I4IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPk5vIEltYWdlPC90ZXh0Pgo8L3N2Zz4K',
    backdrop: tmdbMovie.backdrop_path
      ? `https://image.tmdb.org/t/p/w1280${tmdbMovie.backdrop_path}`
      : 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4MCIgaGVpZ2h0PSI3MjAiIHZpZXdCb3g9IjAgMCAxMjgwIDcyMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjEyODAiIGhlaWdodD0iNzIwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjY0MCIgeT0iMzYwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTRBM0I4IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMjQiPk5vIEltYWdlPC90ZXh0Pgo8L3N2Zz4K',
    duration: tmdbMovie.runtime ? `${tmdbMovie.runtime} min` : 'Unknown',
    director: 'Unknown',
    cast: [],
    type: 'movie'
  };
};

// Process TMDB TV show data into our TVSeries type
const processTVShow = (tmdbShow: any): TVSeries => {
  return {
    id: tmdbShow.id.toString(),
    tmdbId: tmdbShow.id.toString(),
    title: tmdbShow.name || 'Unknown Title',
    year: tmdbShow.first_air_date ? new Date(tmdbShow.first_air_date).getFullYear() : 0,
    rating: tmdbShow.vote_average || 0,
    genre: tmdbShow.genre_ids?.map((id: number) => getGenreName(id)).join(', ') || 'Unknown',
    plot: tmdbShow.overview || 'No plot available',
    poster: tmdbShow.poster_path
      ? `https://image.tmdb.org/t/p/w500${tmdbShow.poster_path}`
      : 'https://via.placeholder.com/500x750?text=No+Poster',
    backdrop: tmdbShow.backdrop_path
      ? `https://image.tmdb.org/t/p/w1280${tmdbShow.backdrop_path}`
      : 'https://via.placeholder.com/1280x720?text=No+Backdrop',
    duration: 'N/A',
    director: 'Unknown',
    cast: [],
    numberOfSeasons: tmdbShow.number_of_seasons || 0,
    numberOfEpisodes: tmdbShow.number_of_episodes || 0,
    seasons: [],
    type: 'tv'
  };
};

// Genre ID to name mapping
const getGenreName = (id: number): string => {
  const genres: { [key: number]: string } = {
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
    37: 'Western'
  };
  return genres[id] || 'Unknown';
};

/**
 * Get movies from a franchise/collection
 */
export const getMovieCollection = async (movieId: string): Promise<{ collectionName: string; movies: Movie[] } | null> => {
  try {
    logger.log('🎬 RecommendationsService - Fetching collection for movie:', movieId);

    // First, get the movie details to find the collection ID
    const movieResponse = await fetch(
      `${TMDB_BASE_URL}/movie/${movieId}?api_key=${TMDB_API_KEY}&language=en-US`
    );

    if (!movieResponse.ok) {
      throw new Error(`Failed to fetch movie details: ${movieResponse.status}`);
    }

    const movieData = await movieResponse.json();
    
    if (!movieData.belongs_to_collection) {
      logger.log('🎬 RecommendationsService - Movie is not part of a collection');
      return null;
    }

    const collectionId = movieData.belongs_to_collection.id;
    const collectionName = movieData.belongs_to_collection.name;

    logger.log('🎬 RecommendationsService - Found collection:', collectionName);

    // Fetch the collection details
    const collectionResponse = await fetch(
      `${TMDB_BASE_URL}/collection/${collectionId}?api_key=${TMDB_API_KEY}&language=en-US`
    );

    if (!collectionResponse.ok) {
      throw new Error(`Failed to fetch collection: ${collectionResponse.status}`);
    }

    const collectionData = await collectionResponse.json();
    const movies = collectionData.parts
      .filter((movie: any) => movie.id.toString() !== movieId) // Exclude current movie
      .sort((a: any, b: any) => {
        // Sort by release date
        const dateA = a.release_date ? new Date(a.release_date).getTime() : 0;
        const dateB = b.release_date ? new Date(b.release_date).getTime() : 0;
        return dateA - dateB;
      })
      .map(processMovie);

    logger.log('🎬 RecommendationsService - Collection has', movies.length, 'other movies');

    return {
      collectionName,
      movies
    };
  } catch (error) {
    console.error('❌ RecommendationsService - Error fetching collection:', error);
    return null;
  }
};

/**
 * Get similar movies based on TMDB's recommendation algorithm
 */
export const getSimilarMovies = async (movieId: string): Promise<Movie[]> => {
  try {
    logger.log('🎬 RecommendationsService - Fetching similar movies for:', movieId);

    // Fetch similar movies from TMDB
    const response = await fetch(
      `${TMDB_BASE_URL}/movie/${movieId}/similar?api_key=${TMDB_API_KEY}&language=en-US&page=1`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch similar movies: ${response.status}`);
    }

    const data = await response.json();
    const movies = data.results
      .slice(0, 12) // Get top 12 similar movies
      .map(processMovie);

    logger.log('🎬 RecommendationsService - Found', movies.length, 'similar movies');

    return movies;
  } catch (error) {
    console.error('❌ RecommendationsService - Error fetching similar movies:', error);
    logger.log('⚠️ RecommendationsService - Using fallback data for similar movies');
    return getFallbackMovies();
  }
};

/**
 * Get recommended movies based on a movie (TMDB recommendations)
 */
export const getRecommendedMovies = async (movieId?: string): Promise<Movie[]> => {
  try {
    if (!movieId) {
      // If no movie ID, return trending movies
      logger.log('🎬 RecommendationsService - Fetching trending movies');
      const response = await fetch(
        `${TMDB_BASE_URL}/trending/movie/week?api_key=${TMDB_API_KEY}&language=en-US`
      );

      if (!response.ok) {
        logger.log('⚠️ RecommendationsService - TMDB API failed, using fallback data');
        return getFallbackMovies();
      }

      const data = await response.json();
      return data.results.slice(0, 12).map(processMovie);
    }

    logger.log('🎬 RecommendationsService - Fetching recommendations for movie:', movieId);

    // Fetch TMDB's personalized recommendations
    const response = await fetch(
      `${TMDB_BASE_URL}/movie/${movieId}/recommendations?api_key=${TMDB_API_KEY}&language=en-US&page=1`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch recommendations: ${response.status}`);
    }

    const data = await response.json();
    const movies = data.results
      .slice(0, 12) // Get top 12 recommendations
      .map(processMovie);

    logger.log('🎬 RecommendationsService - Found', movies.length, 'recommended movies');

    // If we don't have enough recommendations, supplement with similar movies
    if (movies.length < 6) {
      logger.log('🎬 RecommendationsService - Supplementing with similar movies');
      const similarMovies = await getSimilarMovies(movieId);
      const combined = [...movies, ...similarMovies];
      
      // Remove duplicates
      const uniqueMovies = combined.filter((movie, index, self) =>
        index === self.findIndex((m) => m.id === movie.id)
      );

      return uniqueMovies.slice(0, 12);
    }

    return movies;
  } catch (error) {
    console.error('❌ RecommendationsService - Error fetching recommended movies:', error);
    logger.log('⚠️ RecommendationsService - Using fallback data due to error');
    return getFallbackMovies();
  }
};

/**
 * Get similar TV shows
 */
export const getSimilarTVShows = async (showId: string): Promise<TVSeries[]> => {
  try {
    logger.log('🎬 RecommendationsService - Fetching similar TV shows for:', showId);

    const response = await fetch(
      `${TMDB_BASE_URL}/tv/${showId}/similar?api_key=${TMDB_API_KEY}&language=en-US&page=1`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch similar TV shows: ${response.status}`);
    }

    const data = await response.json();
    const shows = data.results
      .slice(0, 12)
      .map(processTVShow);

    logger.log('🎬 RecommendationsService - Found', shows.length, 'similar TV shows');

    return shows;
  } catch (error) {
    console.error('❌ RecommendationsService - Error fetching similar TV shows:', error);
    logger.log('⚠️ RecommendationsService - Using fallback data for similar TV shows');
    return getFallbackTVShows();
  }
};

/**
 * Get recommended TV shows
 */
export const getRecommendedTVShows = async (showId?: string): Promise<TVSeries[]> => {
  try {
    if (!showId) {
      // If no show ID, return trending shows
      logger.log('🎬 RecommendationsService - Fetching trending TV shows');
      const response = await fetch(
        `${TMDB_BASE_URL}/trending/tv/week?api_key=${TMDB_API_KEY}&language=en-US`
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch trending TV shows: ${response.status}`);
      }

      const data = await response.json();
      return data.results.slice(0, 12).map(processTVShow);
    }

    logger.log('🎬 RecommendationsService - Fetching recommendations for TV show:', showId);

    const response = await fetch(
      `${TMDB_BASE_URL}/tv/${showId}/recommendations?api_key=${TMDB_API_KEY}&language=en-US&page=1`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch TV recommendations: ${response.status}`);
    }

    const data = await response.json();
    const shows = data.results
      .slice(0, 12)
      .map(processTVShow);

    logger.log('🎬 RecommendationsService - Found', shows.length, 'recommended TV shows');

    // Supplement with similar shows if needed
    if (shows.length < 6) {
      logger.log('🎬 RecommendationsService - Supplementing with similar TV shows');
      const similarShows = await getSimilarTVShows(showId);
      const combined = [...shows, ...similarShows];
      
      const uniqueShows = combined.filter((show, index, self) =>
        index === self.findIndex((s) => s.id === show.id)
      );

      return uniqueShows.slice(0, 12);
    }

    return shows;
  } catch (error) {
    console.error('❌ RecommendationsService - Error fetching recommended TV shows:', error);
    logger.log('⚠️ RecommendationsService - Using fallback TV data due to error');
    return getFallbackTVShows();
  }
};

/**
 * Get trending movies
 */
export const getTrendingMovies = async (): Promise<Movie[]> => {
  try {
    logger.log('🎬 RecommendationsService - Fetching trending movies');

    const response = await fetch(
      `${TMDB_BASE_URL}/trending/movie/week?api_key=${TMDB_API_KEY}&language=en-US`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch trending movies: ${response.status}`);
    }

    const data = await response.json();
    return data.results.slice(0, 12).map(processMovie);
  } catch (error) {
    console.error('❌ RecommendationsService - Error fetching trending movies:', error);
    logger.log('⚠️ RecommendationsService - Using fallback data for trending movies');
    return getFallbackMovies();
  }
};

/**
 * Get trending TV shows
 */
export const getTrendingTVShows = async (): Promise<TVSeries[]> => {
  try {
    logger.log('🎬 RecommendationsService - Fetching trending TV shows');

    const response = await fetch(
      `${TMDB_BASE_URL}/trending/tv/week?api_key=${TMDB_API_KEY}&language=en-US`
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch trending TV shows: ${response.status}`);
    }

    const data = await response.json();
    return data.results.slice(0, 12).map(processTVShow);
  } catch (error) {
    console.error('❌ RecommendationsService - Error fetching trending TV shows:', error);
    logger.log('⚠️ RecommendationsService - Using fallback data for trending TV shows');
    return getFallbackTVShows();
  }
};

/**
 * Fallback movie data when TMDB API is unavailable
 */
const getFallbackMovies = (): Movie[] => {
  return [
    {
      id: 'fallback-1',
      title: 'The Dark Knight',
      year: 2008,
      rating: 9.0,
      genre: 'Action, Crime, Drama',
      plot: 'When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.',
      poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
      backdrop: 'https://image.tmdb.org/t/p/w1280/hqkIcbrOHL86UncnHIsHVcVmzue.jpg',
      duration: '152 min',
      director: 'Christopher Nolan',
      cast: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart'],
      type: 'movie'
    },
    {
      id: 'fallback-2',
      title: 'Inception',
      year: 2010,
      rating: 8.8,
      genre: 'Action, Sci-Fi, Thriller',
      plot: 'A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.',
      poster: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg',
      backdrop: 'https://image.tmdb.org/t/p/w1280/s3TBrRGB1iav7gFOCNx3H31MoES.jpg',
      duration: '148 min',
      director: 'Christopher Nolan',
      cast: ['Leonardo DiCaprio', 'Marion Cotillard', 'Tom Hardy'],
      type: 'movie'
    },
    {
      id: 'fallback-3',
      title: 'Pulp Fiction',
      year: 1994,
      rating: 8.9,
      genre: 'Crime, Drama',
      plot: 'The lives of two mob hitmen, a boxer, a gangster and his wife, and a pair of diner bandits intertwine in four tales of violence and redemption.',
      poster: 'https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg',
      backdrop: 'https://image.tmdb.org/t/p/w1280/4cDFL4y9Vpx0VfDpWSnzH0RgLgV.jpg',
      duration: '154 min',
      director: 'Quentin Tarantino',
      cast: ['John Travolta', 'Uma Thurman', 'Samuel L. Jackson'],
      type: 'movie'
    },
    {
      id: 'fallback-4',
      title: 'The Godfather',
      year: 1972,
      rating: 9.2,
      genre: 'Crime, Drama',
      plot: 'The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant son.',
      poster: 'https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg',
      backdrop: 'https://image.tmdb.org/t/p/w1280/tmU7GeKVybMWFButWEGl2M4GeiP.jpg',
      duration: '175 min',
      director: 'Francis Ford Coppola',
      cast: ['Marlon Brando', 'Al Pacino', 'James Caan'],
      type: 'movie'
    },
    {
      id: 'fallback-5',
      title: 'The Shawshank Redemption',
      year: 1994,
      rating: 9.3,
      genre: 'Drama',
      plot: 'Two imprisoned men bond over a number of years, finding solace and eventual redemption through acts of common decency.',
      poster: 'https://image.tmdb.org/t/p/w500/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg',
      backdrop: 'https://image.tmdb.org/t/p/w1280/iNh3BivHyg5sQRPP1KOkzguEX0H.jpg',
      duration: '142 min',
      director: 'Frank Darabont',
      cast: ['Tim Robbins', 'Morgan Freeman', 'Bob Gunton'],
      type: 'movie'
    },
    {
      id: 'fallback-6',
      title: 'Forrest Gump',
      year: 1994,
      rating: 8.8,
      genre: 'Drama, Romance',
      plot: 'The presidencies of Kennedy and Johnson, the Vietnam War, the Watergate scandal and other historical events unfold from the perspective of an Alabama man with an IQ of 75.',
      poster: 'https://image.tmdb.org/t/p/w500/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg',
      backdrop: 'https://image.tmdb.org/t/p/w1280/7c9UVPPiTPltouxRVY6N9uugaVA.jpg',
      duration: '142 min',
      director: 'Robert Zemeckis',
      cast: ['Tom Hanks', 'Robin Wright', 'Gary Sinise'],
      type: 'movie'
    }
  ];
};

/**
 * Fallback TV show data when TMDB API is unavailable
 */
const getFallbackTVShows = (): TVSeries[] => {
  return [
    {
      id: 'fallback-tv-1',
      title: 'Breaking Bad',
      year: 2008,
      rating: 9.5,
      genre: 'Crime, Drama, Thriller',
      plot: 'A high school chemistry teacher diagnosed with inoperable lung cancer turns to manufacturing and selling methamphetamine in order to secure his family\'s future.',
      poster: 'https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg',
      backdrop: 'https://image.tmdb.org/t/p/w1280/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
      duration: 'N/A',
      director: 'Unknown',
      cast: ['Bryan Cranston', 'Aaron Paul', 'Anna Gunn'],
      numberOfSeasons: 5,
      numberOfEpisodes: 62,
      seasons: [],
      type: 'tv'
    },
    {
      id: 'fallback-tv-2',
      title: 'Game of Thrones',
      year: 2011,
      rating: 9.3,
      genre: 'Action, Adventure, Drama',
      plot: 'Nine noble families fight for control over the lands of Westeros, while an ancient enemy returns after being dormant for millennia.',
      poster: 'https://image.tmdb.org/t/p/w500/u3bZgnGQ9T01sWNhyveQz0wH0Hl.jpg',
      backdrop: 'https://image.tmdb.org/t/p/w1280/2OMB0ynKlyIenMJWI2Dy9IWT4c.jpg',
      duration: 'N/A',
      director: 'Unknown',
      cast: ['Emilia Clarke', 'Peter Dinklage', 'Kit Harington'],
      numberOfSeasons: 8,
      numberOfEpisodes: 73,
      seasons: [],
      type: 'tv'
    },
    {
      id: 'fallback-tv-3',
      title: 'The Office',
      year: 2005,
      rating: 8.9,
      genre: 'Comedy',
      plot: 'A mockumentary on a group of typical office workers, where the workday consists of ego clashes, inappropriate behavior, and tedium.',
      poster: 'https://image.tmdb.org/t/p/w500/7DJKHzAi4y6nGkQp4rS2lWxHt0V.jpg',
      backdrop: 'https://image.tmdb.org/t/p/w1280/7DJKHzAi4y6nGkQp4rS2lWxHt0V.jpg',
      duration: 'N/A',
      director: 'Unknown',
      cast: ['Steve Carell', 'Jenna Fischer', 'John Krasinski'],
      numberOfSeasons: 9,
      numberOfEpisodes: 201,
      seasons: [],
      type: 'tv'
    }
  ];
};