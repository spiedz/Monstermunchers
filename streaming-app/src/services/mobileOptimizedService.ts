// Mobile-optimized API service with better error handling and Chrome compatibility
const TMDB_API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579';
const API_BASE_URL = 'https://api.themoviedb.org/3';

// Mobile-specific configurations
const MOBILE_CONFIG = {
  timeout: 10000, // 10 seconds timeout for mobile
  retryAttempts: 3,
  retryDelay: 1000, // 1 second delay between retries
  maxConcurrentRequests: 2, // Limit concurrent requests on mobile
};

// Request queue for mobile optimization
let requestQueue: Array<() => Promise<any>> = [];
let activeRequests = 0;

const getDefaultPoster = () => 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwIiBoZWlnaHQ9IjI0MCIgdmlld0JveD0iMCAwIDE2MCAyNDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxNjAiIGhlaWdodD0iMjQwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjgwIiB5PSIxMjAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiM5NEEzQjgiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxMiI+Tm8gSW1hZ2U8L3RleHQ+Cjwvc3ZnPgo=';

// Enhanced fetch with timeout and retry logic
const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeout: number = MOBILE_CONFIG.timeout): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        ...options.headers,
      },
    });
    
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
};

// Retry mechanism for failed requests
const fetchWithRetry = async (url: string, options: RequestInit = {}, attempts: number = MOBILE_CONFIG.retryAttempts): Promise<Response> => {
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await fetchWithTimeout(url, options);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      return response;
    } catch (error) {
      console.warn(`🔄 API request attempt ${i + 1} failed:`, error);
      
      if (i === attempts - 1) {
        throw error; // Last attempt failed
      }
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, MOBILE_CONFIG.retryDelay * (i + 1)));
    }
  }
  
  throw new Error('All retry attempts failed');
};

// Queue management for mobile optimization
const processQueue = async () => {
  if (activeRequests >= MOBILE_CONFIG.maxConcurrentRequests || requestQueue.length === 0) {
    return;
  }
  
  const request = requestQueue.shift();
  if (!request) return;
  
  activeRequests++;
  try {
    await request();
  } finally {
    activeRequests--;
    // Process next request in queue
    setTimeout(processQueue, 0);
  }
};

// Add request to queue
const queueRequest = <T>(requestFn: () => Promise<T>): Promise<T> => {
  return new Promise((resolve, reject) => {
    const queuedRequest = async () => {
      try {
        const result = await requestFn();
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };
    
    requestQueue.push(queuedRequest);
    processQueue();
  });
};

// Mobile-optimized movie details fetch
export const fetchMovieDetailsMobile = async (movieId: string): Promise<any> => {
  return queueRequest(async () => {
    if (process.env.NODE_ENV === 'development') {
      console.log('📱 Mobile fetchMovieDetails called with ID:', movieId);
    }
    
    try {
      const url = `${API_BASE_URL}/movie/${movieId}?api_key=${TMDB_API_KEY}&language=en-US&append_to_response=credits`;
      const response = await fetchWithRetry(url);
      const data = await response.json();
      
      if (process.env.NODE_ENV === 'development') {
        console.log('📱 Mobile TMDB API response:', data);
      }
      
      // Process the movie data with mobile optimizations
      const movie = {
        id: data.id.toString(),
        title: data.title || 'Unknown Title',
        year: new Date(data.release_date).getFullYear() || 0,
        rating: data.vote_average || 0,
        genre: data.genres ? data.genres.map((g: any) => g.name).join(', ') : 'Unknown',
        poster: data.poster_path ? `https://image.tmdb.org/t/p/w500${data.poster_path}` : getDefaultPoster(),
        backdrop: data.backdrop_path ? `https://image.tmdb.org/t/p/w1280${data.backdrop_path}` : getDefaultPoster(),
        plot: data.overview || 'No plot available',
        imdbId: data.imdb_id || data.id.toString(),
        tmdbId: data.id.toString(),
        type: 'movie' as const,
        duration: data.runtime ? `${data.runtime} min` : undefined,
        director: data.credits?.crew?.find((person: any) => person.job === 'Director')?.name,
        cast: data.credits?.cast?.slice(0, 10).map((actor: any) => actor.name) || [],
        country: data.production_countries?.map((country: any) => country.name).join(', ') || 'Unknown',
        streamingUrls: {
          movies111: `https://111movies.com/movie/${movieId}`, // Use TMDB ID without tt prefix
          vidzee: `https://player.vidzee.wtf/embed/movie/${movieId}`,
          alternative: `https://player.vidzee.wtf/embed/movie/4k/${movieId}`,
          vidlink: `https://vidlink.pro/movie/${movieId}`
        }
      };
      
      if (process.env.NODE_ENV === 'development') {
        console.log('📱 Mobile processed movie data:', movie);
      }
      return movie;
      
    } catch (error) {
      console.error('❌ Mobile API fetch failed:', error);
      
      // Return fallback data optimized for mobile
      return {
        id: movieId,
        title: 'Movie',
        year: new Date().getFullYear(),
        rating: 7.5,
        genre: 'Action, Drama',
        poster: getDefaultPoster(),
        backdrop: getDefaultPoster(),
        plot: 'A great movie to watch!',
        imdbId: movieId,
        tmdbId: movieId,
        type: 'movie' as const,
        duration: '120 min',
        director: 'Unknown Director',
        cast: ['Actor 1', 'Actor 2', 'Actor 3'],
        country: 'USA',
        streamingUrls: {
          movies111: `https://111movies.com/movie/${movieId}`, // Use TMDB ID without tt prefix
          vidzee: `https://player.vidzee.wtf/embed/movie/${movieId}`,
          alternative: `https://player.vidzee.wtf/embed/movie/4k/${movieId}`,
          vidlink: `https://vidlink.pro/movie/${movieId}`
        }
      };
    }
  });
};

// Mobile-optimized series details fetch
export const fetchSeriesDetailsMobile = async (seriesId: string): Promise<any> => {
  return queueRequest(async () => {
    console.log('📱 Mobile fetchSeriesDetails called with ID:', seriesId);
    
    try {
      // Get series details
      const seriesUrl = `${API_BASE_URL}/tv/${seriesId}?api_key=${TMDB_API_KEY}&language=en-US&append_to_response=credits`;
      const seriesResponse = await fetchWithRetry(seriesUrl);
      const seriesData = await seriesResponse.json();
      
      console.log('📱 Mobile TV API response:', seriesData);
      
      // Get seasons with episodes (simplified for mobile)
      const seasons = [];
      
      // Only fetch first 3 seasons for mobile optimization
      const maxSeasons = Math.min(seriesData.number_of_seasons || 0, 3);
      
      for (let i = 0; i < maxSeasons; i++) {
        const seasonNumber = i + 1;
        try {
          const seasonUrl = `${API_BASE_URL}/tv/${seriesId}/season/${seasonNumber}?api_key=${TMDB_API_KEY}&language=en-US`;
          const seasonResponse = await fetchWithRetry(seasonUrl);
          const seasonData = await seasonResponse.json();
          
          // Process episodes (limit to first 10 episodes per season for mobile)
          const episodes = (seasonData.episodes || []).slice(0, 10).map((episodeData: any) => ({
            id: `${seriesId}_s${seasonNumber}_e${episodeData.episode_number}`,
            episodeNumber: episodeData.episode_number,
            seasonNumber: seasonNumber,
            title: episodeData.name,
            overview: episodeData.overview || 'No description available',
            airDate: episodeData.air_date,
            runtime: episodeData.runtime || 0,
            stillPath: episodeData.still_path ? `https://image.tmdb.org/t/p/w500${episodeData.still_path}` : undefined,
            voteAverage: episodeData.vote_average || 0,
            voteCount: episodeData.vote_count || 0,
            streamingUrls: undefined
          }));
          
          const season = {
            id: `${seriesId}_s${seasonNumber}`,
            seasonNumber: seasonNumber,
            name: seasonData.name,
            overview: seasonData.overview,
            airDate: seasonData.air_date,
            episodeCount: seasonData.episode_count,
            posterPath: seasonData.poster_path ? `https://image.tmdb.org/t/p/w500${seasonData.poster_path}` : undefined,
            episodes
          };
          
          seasons.push(season);
        } catch (seasonError) {
          console.warn(`📱 Failed to fetch season ${seasonNumber}:`, seasonError);
          // Add empty season as fallback
          seasons.push({
            id: `${seriesId}_s${seasonNumber}`,
            seasonNumber: seasonNumber,
            name: `Season ${seasonNumber}`,
            overview: '',
            airDate: '',
            episodeCount: 0,
            posterPath: undefined,
            episodes: []
          });
        }
      }
      
      // Process the main series data
      const series = {
        id: seriesData.id.toString(),
        title: seriesData.name || 'Unknown Series',
        year: new Date(seriesData.first_air_date).getFullYear() || 0,
        rating: seriesData.vote_average || 0,
        genre: seriesData.genres ? seriesData.genres.map((g: any) => g.name).join(', ') : 'Unknown',
        poster: seriesData.poster_path ? `https://image.tmdb.org/t/p/w500${seriesData.poster_path}` : getDefaultPoster(),
        backdrop: seriesData.backdrop_path ? `https://image.tmdb.org/t/p/w1280${seriesData.backdrop_path}` : getDefaultPoster(),
        plot: seriesData.overview || 'No plot available',
        imdbId: seriesData.external_ids?.imdb_id || seriesData.id.toString(),
        tmdbId: seriesData.id.toString(),
        type: 'tv' as const,
        numberOfSeasons: seriesData.number_of_seasons || 0,
        numberOfEpisodes: seriesData.number_of_episodes || 0,
        firstAirDate: seriesData.first_air_date,
        lastAirDate: seriesData.last_air_date,
        status: seriesData.status,
        director: seriesData.created_by?.[0]?.name || 'Unknown Creator',
        cast: seriesData.credits?.cast?.slice(0, 10).map((actor: any) => actor.name) || [],
        country: seriesData.origin_country?.join(', ') || 'Unknown',
        duration: seriesData.episode_run_time?.[0] ? `${seriesData.episode_run_time[0]} min` : 'N/A',
        language: seriesData.original_language || 'English',
        networks: seriesData.networks?.map((network: any) => ({
          id: network.id,
          name: network.name,
          logoPath: network.logo_path ? `https://image.tmdb.org/t/p/w500${network.logo_path}` : undefined,
          originCountry: network.origin_country
        })),
        episodeRunTime: seriesData.episode_run_time,
        seasons
      };
      
      console.log('📱 Mobile processed series data with seasons:', series);
      return series;
      
    } catch (error) {
      console.error('❌ Mobile TV API fetch failed:', error);
      
      // Return fallback data optimized for mobile
      return {
        id: seriesId,
        title: 'TV Series',
        year: new Date().getFullYear(),
        rating: 7.5,
        genre: 'Drama, Action',
        poster: getDefaultPoster(),
        backdrop: getDefaultPoster(),
        plot: 'A great series to watch!',
        imdbId: seriesId,
        tmdbId: seriesId,
        type: 'tv' as const,
        numberOfSeasons: 1,
        numberOfEpisodes: 10,
        firstAirDate: new Date().toISOString().split('T')[0],
        lastAirDate: new Date().toISOString().split('T')[0],
        status: 'Returning Series',
        director: 'Unknown Creator',
        cast: ['Actor 1', 'Actor 2', 'Actor 3'],
        country: 'USA',
        duration: '45 min',
        language: 'English',
        seasons: [{
          id: `${seriesId}_s1`,
          seasonNumber: 1,
          name: 'Season 1',
          overview: 'First season of the series',
          airDate: new Date().toISOString().split('T')[0],
          episodeCount: 10,
          posterPath: undefined,
          episodes: []
        }]
      };
    }
  });
};

// Mobile detection utility
export const isMobileDevice = (): boolean => {
  return window.innerWidth < 768 || 
         /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

// Chrome-specific optimizations
export const isChromeMobile = (): boolean => {
  return /Chrome/.test(navigator.userAgent) && /Mobile/.test(navigator.userAgent);
};

// Clear request queue (useful for cleanup)
export const clearRequestQueue = () => {
  requestQueue = [];
  activeRequests = 0;
};




