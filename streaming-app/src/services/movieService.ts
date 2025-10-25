import { Movie } from '../types/Movie';
import { FilterOptions } from '../types/Filters';

const API_ENDPOINTS = {
  imdb: 'https://api.imdbapi.dev',
  tmdb: 'https://api.themoviedb.org/3',
  movies111: 'https://111movies.com',
  vidzee: 'https://vidzee.com'
};

// TMDB API Key - You'll need to get this from https://www.themoviedb.org/settings/api
const TMDB_API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579';

// Fallback movie data
const FALLBACK_MOVIES: Movie[] = [
  {
    id: 'tt0111161',
    title: 'The Shawshank Redemption',
    year: 1994,
    rating: 9.3,
    genre: 'Drama',
    poster: 'https://m.media-amazon.com/images/M/MV5BNDE3ODcxYzMtY2YzZC00NmNlLWJiNDMtZDViZWM2MzIxZDYwXkEyXkFqcGdeQXVyNjAwNDUxODI@._V1_.jpg',
    imdbId: 'tt0111161',
    type: 'movie'
  },
  {
    id: 'tt0068646',
    title: 'The Godfather',
    year: 1972,
    rating: 9.2,
    genre: 'Crime, Drama',
    poster: 'https://m.media-amazon.com/images/M/MV5BM2MyNjYxNmUtYTAwNi00MTYxLWJmNWYtYzZlODY3ZTk3OTFlXkEyXkFqcGdeQXVyNzkwMjQ5NzM@._V1_.jpg',
    imdbId: 'tt0068646',
    type: 'movie'
  },
  {
    id: 'tt0071562',
    title: 'The Godfather Part II',
    year: 1974,
    rating: 9.0,
    genre: 'Crime, Drama',
    poster: 'https://m.media-amazon.com/images/M/MV5BMWMwMGQzZTItY2JlNC00OWZiLWIyMDctNDk2ZDQ2YjRjMWQ0XkEyXkFqcGdeQXVyNzkwMjQ5NzM@._V1_.jpg',
    imdbId: 'tt0071562',
    type: 'movie'
  },
  {
    id: 'tt0468569',
    title: 'The Dark Knight',
    year: 2008,
    rating: 9.0,
    genre: 'Action, Crime, Drama',
    poster: 'https://m.media-amazon.com/images/M/MV5BMTMxNTMwODM0NF5BMl5BanBnXkFtZTcwODAyMTk2Mw@@._V1_.jpg',
    imdbId: 'tt0468569',
    type: 'movie'
  },
  {
    id: 'tt0050083',
    title: '12 Angry Men',
    year: 1957,
    rating: 9.0,
    genre: 'Drama',
    poster: 'https://m.media-amazon.com/images/M/MV5BMWU4N2FjNzYtNTVkNC00NzQ0LTg0MjAtYTJlMjFhNGUxZDFmXkEyXkFqcGdeQXVyNjc1NTYyMjg@._V1_.jpg',
    imdbId: 'tt0050083',
    type: 'movie'
  },
  {
    id: 'tt1375666',
    title: 'Inception',
    year: 2010,
    rating: 8.8,
    genre: 'Action, Sci-Fi, Thriller',
    poster: 'https://m.media-amazon.com/images/M/MV5BMjAxMzY3NjcxNF5BMl5BanBnXkFtZTcwNTI5OTM0Mw@@._V1_.jpg',
    imdbId: 'tt1375666',
    type: 'movie'
  },
  {
    id: 'tt0137523',
    title: 'Fight Club',
    year: 1999,
    rating: 8.8,
    genre: 'Drama',
    poster: 'https://m.media-amazon.com/images/M/MV5BMmEzNTkxYjQtZTc0MC00YTVjLTg5ZTEtZWMwOWVlYzY0NWIwXkEyXkFqcGdeQXVyNzkwMjQ5NzM@._V1_.jpg',
    imdbId: 'tt0137523',
    type: 'movie'
  },
  {
    id: 'tt0110912',
    title: 'Pulp Fiction',
    year: 1994,
    rating: 8.9,
    genre: 'Crime, Drama',
    poster: 'https://m.media-amazon.com/images/M/MV5BNGNhMDIzZTUtNTBlZi00MTRlLWFjM2ItYzViMjE3YzI5MjljXkEyXkFqcGdeQXVyNzkwMjQ5NzM@._V1_.jpg',
    imdbId: 'tt0110912',
    type: 'movie'
  },
  {
    id: 'tt0095700',
    title: 'The Naked Gun: From the Files of Police Squad!',
    year: 1988,
    rating: 7.6,
    genre: 'Comedy, Crime',
    poster: 'https://m.media-amazon.com/images/M/MV5BMGZiNTkzYjktZGNlMC00ZGRjLTk2NzItYjBlM2FlNzQ0MzE0XkEyXkFqcGdeQXVyMTQxNzMzNDI@._V1_.jpg',
    imdbId: 'tt0095700',
    type: 'movie'
  }
];

// Cache for popular movies to prevent duplicate API calls
let popularMoviesCache: { data: Movie[]; timestamp: number } | null = null;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export const getPopularMovies = async (page: number = 1): Promise<{ results: Movie[]; totalPages: number; totalResults: number }> => {
  try {
    const response = await fetch(`${API_ENDPOINTS.tmdb}/movie/popular?api_key=${TMDB_API_KEY}&language=en-US&page=${page}`);
    if (response.ok) {
      const data = await response.json();
      if (data.results && data.results.length > 0) {
        const results = data.results.map((movie: any) => ({
          id: movie.id.toString(),
          title: movie.title,
          year: new Date(movie.release_date).getFullYear() || 0,
          rating: movie.vote_average || 0,
          genre: movie.genre_ids ? movie.genre_ids.join(', ') : 'N/A',
          poster: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : getDefaultPoster(),
          backdrop: movie.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}` : getDefaultPoster(),
          plot: movie.overview || 'No plot available',
          imdbId: movie.id.toString(),
          tmdbId: movie.id.toString(),
          type: 'movie' as const,
          streamingUrls: undefined
        }));
        
        return {
          results,
          totalPages: data.total_pages || 0,
          totalResults: data.total_results || 0
        };
      }
    }
  } catch (error) {
    console.warn('🎬 Popular movies failed:', error);
  }
  
  // Return fallback data
  return {
    results: FALLBACK_MOVIES,
    totalPages: 1,
    totalResults: FALLBACK_MOVIES.length
  };
};

export const fetchPopularMovies = async (): Promise<Movie[]> => {
  // Check cache first
  if (popularMoviesCache && Date.now() - popularMoviesCache.timestamp < CACHE_DURATION) {
    console.log('🎬 Using cached popular movies');
    return popularMoviesCache.data;
  }

  try {
    // Try TMDB API first for better images
    const response = await fetch(`${API_ENDPOINTS.tmdb}/movie/popular?api_key=${TMDB_API_KEY}&language=en-US&page=1`);
    if (response.ok) {
      const data = await response.json();
      console.log('🎬 TMDB API response:', data);
      if (data.results && data.results.length > 0) {
        // Process movies without making individual IMDb ID calls to avoid duplicates
        const movies = data.results.map((movie: any) => ({
          id: `tmdb_${movie.id}`, // Use TMDB ID directly to avoid duplicate API calls
          title: movie.title,
          year: new Date(movie.release_date).getFullYear() || 0,
          rating: movie.vote_average || 0,
          genre: movie.genre_ids ? movie.genre_ids.join(', ') : 'N/A',
          poster: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : getDefaultPoster(),
          imdbId: `tmdb_${movie.id}`,
          tmdbId: movie.id.toString(),
          type: 'movie' as const
        }));
        console.log('🎬 Processed TMDB movies:', movies);
        
        // Cache the results
        popularMoviesCache = { data: movies, timestamp: Date.now() };
        return movies;
      }
    }
  } catch (error) {
    console.warn('TMDB API failed, trying IMDb API:', error);
  }

  try {
    // Fallback to IMDb API
    const response = await fetch(`${API_ENDPOINTS.imdb}/titles?sort=popularity&limit=20&type=movie`);
    if (response.ok) {
      const data = await response.json();
      console.log('🎬 IMDb API response:', data);
      if (data.results && data.results.length > 0) {
        return data.results.map((movie: any) => ({
          id: movie.id,
          title: movie.title,
          year: movie.year || 0,
          rating: typeof movie.rating === 'object' ? (movie.rating?.aggregateRating || 0) : (movie.rating || 0),
          genre: movie.genre || 'N/A',
          poster: movie.image || getDefaultPoster(),
          imdbId: movie.id,
          type: 'movie' as const
        }));
      }
    }
  } catch (error) {
    console.warn('IMDb API failed, using fallback data:', error);
  }

  // Return fallback data
  console.log('🎬 Using fallback movies:', FALLBACK_MOVIES);
  
  // Cache the fallback results too
  popularMoviesCache = { data: FALLBACK_MOVIES, timestamp: Date.now() };
  return FALLBACK_MOVIES;
};

// Search content (movies and TV shows)
export const searchContent = async (query: string, type: 'movie' | 'tv' | 'multi' = 'multi'): Promise<Movie[]> => {
  try {
    console.log('🔍 Searching for:', query, 'type:', type);
    
    const results: Movie[] = [];
    
    if (type === 'movie' || type === 'multi') {
      const movieResults = await searchMovies(query);
      results.push(...movieResults);
    }
    
    if (type === 'tv' || type === 'multi') {
      const tvResults = await searchTVShows(query);
      results.push(...tvResults);
    }
    
    return results;
  } catch (error) {
    console.warn('🔍 Search failed:', error);
    return [];
  }
};

// Search movies
export const searchMovies = async (query: string): Promise<Movie[]> => {
  try {
    const response = await fetch(`${API_ENDPOINTS.tmdb}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&language=en-US&page=1`);
    if (!response.ok) {
      throw new Error(`Movie search API failed with status: ${response.status}`);
    }
    
      const data = await response.json();
      console.log('🔍 Movie search results:', data);
      
      if (data.results && data.results.length > 0) {
      const movies = data.results.map((movieData: any) => ({
        id: movieData.id.toString(),
        title: movieData.title,
        year: new Date(movieData.release_date).getFullYear() || 0,
        rating: movieData.vote_average || 0,
        popularity: movieData.popularity || 0,
        vote_count: movieData.vote_count || 0,
        genre: movieData.genre_ids ? movieData.genre_ids.join(', ') : 'N/A',
        poster: movieData.poster_path ? `https://image.tmdb.org/t/p/w500${movieData.poster_path}` : getDefaultPoster(),
        backdrop: movieData.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movieData.backdrop_path}` : getDefaultPoster(),
        plot: movieData.overview || 'No plot available',
        imdbId: movieData.id.toString(),
        tmdbId: movieData.id.toString(),
        type: 'movie' as const,
        streamingUrls: undefined
      }));
      
      // Sort by popularity (vote_count * rating) to prioritize well-known titles
      return movies.sort((a: any, b: any) => {
        const scoreA = a.vote_count * a.rating;
        const scoreB = b.vote_count * b.rating;
        return scoreB - scoreA;
      });
    }
    
    return [];
  } catch (error) {
    console.warn('🔍 Movie search failed:', error);
    return [];
  }
};

// Search TV shows
export const searchTVShows = async (query: string): Promise<Movie[]> => {
  try {
    const response = await fetch(`${API_ENDPOINTS.tmdb}/search/tv?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&language=en-US&page=1`);
    if (!response.ok) {
      throw new Error(`TV search API failed with status: ${response.status}`);
    }
    
      const data = await response.json();
      console.log('🔍 TV search results:', data);
      
      if (data.results && data.results.length > 0) {
      return data.results.map((tvData: any) => ({
        id: tvData.id.toString(),
        title: tvData.name,
        year: new Date(tvData.first_air_date).getFullYear() || 0,
        rating: tvData.vote_average || 0,
        genre: tvData.genre_ids ? tvData.genre_ids.join(', ') : 'N/A',
        poster: tvData.poster_path ? `https://image.tmdb.org/t/p/w500${tvData.poster_path}` : getDefaultPoster(),
        backdrop: tvData.backdrop_path ? `https://image.tmdb.org/t/p/w1280${tvData.backdrop_path}` : getDefaultPoster(),
        plot: tvData.overview || 'No plot available',
        imdbId: tvData.id.toString(),
        tmdbId: tvData.id.toString(),
        type: 'tv' as const,
        streamingUrls: undefined
      }));
    }
    
    return [];
  } catch (error) {
    console.warn('🔍 TV search failed:', error);
    return [];
  }
};

// Get search suggestions
export const getSearchSuggestions = async (query: string): Promise<string[]> => {
  try {
    if (query.length < 2) return [];
    
    const [movieResponse, tvResponse] = await Promise.all([
      fetch(`${API_ENDPOINTS.tmdb}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&language=en-US&page=1`),
      fetch(`${API_ENDPOINTS.tmdb}/search/tv?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&language=en-US&page=1`)
    ]);
    
    const [movieData, tvData] = await Promise.all([
      movieResponse.ok ? movieResponse.json() : { results: [] },
      tvResponse.ok ? tvResponse.json() : { results: [] }
    ]);
    
    const suggestions: string[] = [];
    
    // Add movie titles
    if (movieData.results) {
      suggestions.push(...movieData.results.slice(0, 5).map((movie: any) => movie.title));
    }
    
    // Add TV show names
    if (tvData.results) {
      suggestions.push(...tvData.results.slice(0, 5).map((tv: any) => tv.name));
    }
    
    // Remove duplicates and limit to 10
    return Array.from(new Set(suggestions)).slice(0, 10);
  } catch (error) {
    console.warn('🔍 Search suggestions failed:', error);
    return [];
  }
};

// Fetch movies with filters
export const fetchMoviesWithFilters = async (filters: FilterOptions & { page?: number }): Promise<{ results: Movie[]; totalPages: number; totalResults: number }> => {
  try {
    const page = filters.page || 1;
    const params = new URLSearchParams({
      api_key: TMDB_API_KEY,
      language: 'en-US',
      page: page.toString(),
      sort_by: `${filters.sortBy}.${filters.sortOrder}`,
    });
    
    if (filters.primaryReleaseYearGte) params.append('primary_release_date.gte', `${filters.primaryReleaseYearGte}-01-01`);
    if (filters.primaryReleaseYearLte) params.append('primary_release_date.lte', `${filters.primaryReleaseYearLte}-12-31`);
    if (filters.voteAverageGte) params.append('vote_average.gte', filters.voteAverageGte.toString());
    if (filters.voteCountGte) params.append('vote_count.gte', filters.voteCountGte.toString());
    if (filters.withGenres && filters.withGenres.length > 0) {
      // Convert genre names to IDs (simplified mapping)
      const genreIds = filters.withGenres.map((genre: string) => getGenreId(genre)).filter((id: number | null) => id !== null);
      if (genreIds.length > 0) params.append('with_genres', genreIds.join(','));
    }
    
    const response = await fetch(`${API_ENDPOINTS.tmdb}/discover/movie?${params}`);
    if (!response.ok) {
      throw new Error(`Filtered movies API failed with status: ${response.status}`);
    }
    
    const data = await response.json();
    
    const results = (data.results || []).map((movieData: any) => ({
      id: movieData.id.toString(),
      title: movieData.title,
      year: new Date(movieData.release_date).getFullYear() || 0,
      rating: movieData.vote_average || 0,
      genre: movieData.genre_ids ? movieData.genre_ids.join(', ') : 'N/A',
      poster: movieData.poster_path ? `https://image.tmdb.org/t/p/w500${movieData.poster_path}` : getDefaultPoster(),
      backdrop: movieData.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movieData.backdrop_path}` : getDefaultPoster(),
      plot: movieData.overview || 'No plot available',
      imdbId: movieData.id.toString(),
      tmdbId: movieData.id.toString(),
      type: 'movie' as const,
      streamingUrls: undefined
      }));

      return {
      results,
      totalPages: data.total_pages || 0,
      totalResults: data.total_results || 0
    };
  } catch (error) {
    console.warn('🎬 Filtered movies failed:', error);
    return { results: [], totalPages: 0, totalResults: 0 };
  }
};

// Get popular anime
export const getPopularAnime = async (page: number = 1): Promise<{ results: Movie[]; totalPages: number; totalResults: number }> => {
  try {
    const params = new URLSearchParams({
      api_key: TMDB_API_KEY,
      language: 'en-US',
      page: page.toString(),
      with_genres: '16', // Animation genre ID
      with_origin_country: 'JP', // Japan
      sort_by: 'popularity.desc'
    });
    
    const response = await fetch(`${API_ENDPOINTS.tmdb}/discover/tv?${params}`);
    if (!response.ok) {
      throw new Error(`Anime API failed with status: ${response.status}`);
    }
    
      const data = await response.json();
      
    const results = (data.results || []).map((animeData: any) => ({
      id: animeData.id.toString(),
      title: animeData.name,
      year: new Date(animeData.first_air_date).getFullYear() || 0,
      rating: animeData.vote_average || 0,
      genre: 'Animation, Anime',
      poster: animeData.poster_path ? `https://image.tmdb.org/t/p/w500${animeData.poster_path}` : getDefaultPoster(),
      backdrop: animeData.backdrop_path ? `https://image.tmdb.org/t/p/w1280${animeData.backdrop_path}` : getDefaultPoster(),
      plot: animeData.overview || 'No plot available',
      imdbId: animeData.id.toString(),
      tmdbId: animeData.id.toString(),
      type: 'movie' as const,
      streamingUrls: undefined
      }));

      return {
      results,
      totalPages: data.total_pages || 0,
      totalResults: data.total_results || 0
    };
  } catch (error) {
    console.warn('🎌 Anime failed:', error);
  return { results: [], totalPages: 0, totalResults: 0 };
  }
};

// Fetch anime with filters
export const fetchAnimeWithFilters = async (filters: FilterOptions & { page?: number }): Promise<{ results: Movie[]; totalPages: number; totalResults: number }> => {
  try {
    const page = filters.page || 1;
    const params = new URLSearchParams({
      api_key: TMDB_API_KEY,
      language: 'en-US',
      page: page.toString(),
      with_genres: '16', // Animation genre ID
      with_origin_country: 'JP', // Japan
      sort_by: `${filters.sortBy}.${filters.sortOrder}`,
    });
    
    if (filters.primaryReleaseYearGte) params.append('first_air_date.gte', `${filters.primaryReleaseYearGte}-01-01`);
    if (filters.primaryReleaseYearLte) params.append('first_air_date.lte', `${filters.primaryReleaseYearLte}-12-31`);
    if (filters.voteAverageGte) params.append('vote_average.gte', filters.voteAverageGte.toString());
    if (filters.voteCountGte) params.append('vote_count.gte', filters.voteCountGte.toString());
    
    const response = await fetch(`${API_ENDPOINTS.tmdb}/discover/tv?${params}`);
    if (!response.ok) {
      throw new Error(`Filtered anime API failed with status: ${response.status}`);
    }
    
    const data = await response.json();
    
    const results = (data.results || []).map((animeData: any) => ({
      id: animeData.id.toString(),
      title: animeData.name,
      year: new Date(animeData.first_air_date).getFullYear() || 0,
      rating: animeData.vote_average || 0,
      genre: 'Animation, Anime',
      poster: animeData.poster_path ? `https://image.tmdb.org/t/p/w500${animeData.poster_path}` : getDefaultPoster(),
      backdrop: animeData.backdrop_path ? `https://image.tmdb.org/t/p/w1280${animeData.backdrop_path}` : getDefaultPoster(),
      plot: animeData.overview || 'No plot available',
      imdbId: animeData.id.toString(),
      tmdbId: animeData.id.toString(),
      type: 'movie' as const,
      streamingUrls: undefined
      }));

      return {
      results,
      totalPages: data.total_pages || 0,
      totalResults: data.total_results || 0
    };
  } catch (error) {
    console.warn('🎌 Filtered anime failed:', error);
    return { results: [], totalPages: 0, totalResults: 0 };
  }
};

// Helper function to get genre ID from name
const getGenreId = (genreName: string): number | null => {
  const genreMap: { [key: string]: number } = {
    'Action': 28,
    'Adventure': 12,
    'Animation': 16,
    'Comedy': 35,
    'Crime': 80,
    'Documentary': 99,
    'Drama': 18,
    'Family': 10751,
    'Fantasy': 14,
    'History': 36,
    'Horror': 27,
    'Music': 10402,
    'Mystery': 9648,
    'Romance': 10749,
    'Science Fiction': 878,
    'TV Movie': 10770,
    'Thriller': 53,
    'War': 10752,
    'Western': 37,
  };
  
  return genreMap[genreName] || null;
};

export const fetchMovieDetails = async (movieId: string): Promise<Movie | null> => {
  console.log('🎬 fetchMovieDetails called with ID:', movieId);
  
  // For now, return a simple movie object
  // In a real implementation, this would fetch detailed movie information
  return {
    id: movieId,
    title: 'Sample Movie',
    year: 2023,
    rating: 8.5,
    genre: 'Action, Drama',
    poster: getDefaultPoster(),
    backdrop: getDefaultPoster(),
    plot: 'A sample movie description',
    imdbId: movieId,
    tmdbId: movieId,
    type: 'movie' as const,
    streamingUrls: {
      movies111: `${API_ENDPOINTS.movies111}/movie/${movieId}`,
      vidzee: `https://player.vidzee.wtf/embed/movie/${movieId}`,
      alternative: `https://player.vidzee.wtf/embed/movie/4k/${movieId}`,
      vidlink: `https://vidlink.pro/movie/${movieId}`
    }
  };
};

const getDefaultPoster = () => 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDI4MCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyODAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzM0MTU1Ci8+Cjx0ZXh0IHg9IjE0MCIgeT0iMjAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTRBM0I4IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPk5vIEltYWdlPC90ZXh0Pgo8L3N2Zz4K';
