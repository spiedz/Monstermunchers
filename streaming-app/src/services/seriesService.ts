import { TVSeries, Season, Episode, SeriesFilters } from '../types/Series';
import { logger } from '../utils/logger';

const API_ENDPOINTS = {
  tmdb: 'https://api.themoviedb.org/3',
  movies111: 'https://111movies.com',
  vidzee: 'https://vidzee.com',
  vidlink: 'https://vidlink.pro'
};

// TMDB API Key
const TMDB_API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579';

// Helper function to get default poster
const getDefaultPoster = () => 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDI4MCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyODAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjE0MCIgeT0iMjAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTRBM0I4IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPk5vIEltYWdlPC90ZXh0Pgo8L3N2Zz4K';

// Generate streaming URLs for TV series
const generateSeriesStreamingUrls = async (tmdbId: string) => {
  logger.log('📺 generateSeriesStreamingUrls called for series:', tmdbId);
  
  const baseUrls = {
    movies111: `${API_ENDPOINTS.movies111}/tv/${tmdbId}`, // Use TMDB ID without tt prefix
    vidzee: `https://player.vidzee.wtf/embed/tv/${tmdbId}`,
    alternative: `https://player.vidzee.wtf/embed/tv/4k/${tmdbId}`,
    vidlink: null as string | null
  };
  
  // Generate VidLink URL
  try {
    const vidlinkUrl = `${API_ENDPOINTS.vidlink}/tv/${tmdbId}`;
    logger.log('📺 Generated VidLink URL:', vidlinkUrl);
    baseUrls.vidlink = vidlinkUrl;
  } catch (error) {
    logger.log('📺 VidLink URL generation failed:', error);
  }
  
  logger.log('📺 Final series streaming URLs:', baseUrls);
  return baseUrls;
};

// Generate streaming URLs for specific episode
const generateEpisodeStreamingUrls = async (tmdbId: string, seasonNumber: number, episodeNumber: number) => {
  logger.log('📺 generateEpisodeStreamingUrls called for:', { tmdbId, seasonNumber, episodeNumber });
  
  const baseUrls = {
    movies111: `${API_ENDPOINTS.movies111}/tv/${tmdbId}/${seasonNumber}/${episodeNumber}`, // Use TMDB ID without tt prefix
    vidzee: `https://player.vidzee.wtf/embed/tv/${tmdbId}/${seasonNumber}/${episodeNumber}`,
    alternative: `https://player.vidzee.wtf/embed/tv/4k/${tmdbId}/${seasonNumber}/${episodeNumber}`,
    vidlink: null as string | null
  };
  
  // Generate VidLink URL for specific episode
  try {
    const vidlinkUrl = `${API_ENDPOINTS.vidlink}/tv/${tmdbId}/${seasonNumber}/${episodeNumber}`;
    logger.log('📺 Generated VidLink URL for episode:', vidlinkUrl);
    baseUrls.vidlink = vidlinkUrl;
  } catch (error) {
    logger.log('📺 VidLink URL generation failed for episode:', error);
  }
  
  logger.log('📺 Final episode streaming URLs:', baseUrls);
  return baseUrls;
};

// Fetch TV series details with seasons and episodes
export const fetchSeriesDetails = async (seriesId: string): Promise<TVSeries | null> => {
  logger.log('📺 fetchSeriesDetails called with ID:', seriesId);
  
  try {
    // Get series details
    const seriesResponse = await fetch(`${API_ENDPOINTS.tmdb}/tv/${seriesId}?api_key=${TMDB_API_KEY}&language=en-US`);
    if (!seriesResponse.ok) {
      throw new Error(`Series API failed with status: ${seriesResponse.status}`);
    }
    
    const seriesData = await seriesResponse.json();
    logger.log('📺 Series details response:', seriesData);
    
    // Get series credits
    const creditsResponse = await fetch(`${API_ENDPOINTS.tmdb}/tv/${seriesId}/credits?api_key=${TMDB_API_KEY}&language=en-US`);
    const credits = creditsResponse.ok ? await creditsResponse.json() : { cast: [], crew: [] };
    
    // Get seasons with episodes
    const seasons: Season[] = [];
    
    for (const seasonData of seriesData.seasons) {
      console.log(`📺 Fetching episodes for season ${seasonData.season_number}`);
      
      // Get episodes for this season
      const episodesResponse = await fetch(`${API_ENDPOINTS.tmdb}/tv/${seriesId}/season/${seasonData.season_number}?api_key=${TMDB_API_KEY}&language=en-US`);
      const episodesData = episodesResponse.ok ? await episodesResponse.json() : { episodes: [] };
      
      // Process episodes
      const episodes: Episode[] = episodesData.episodes.map((episodeData: any) => ({
        id: `${seriesId}_s${seasonData.season_number}_e${episodeData.episode_number}`,
        episodeNumber: episodeData.episode_number,
        seasonNumber: seasonData.season_number,
        title: episodeData.name,
        overview: episodeData.overview || 'No description available',
        airDate: episodeData.air_date,
        runtime: episodeData.runtime || 0,
        stillPath: episodeData.still_path ? `https://image.tmdb.org/t/p/w500${episodeData.still_path}` : undefined,
        voteAverage: episodeData.vote_average || 0,
        voteCount: episodeData.vote_count || 0,
        streamingUrls: undefined // Will be generated when needed
      }));
      
      const season: Season = {
        id: `${seriesId}_s${seasonData.season_number}`,
        seasonNumber: seasonData.season_number,
        name: seasonData.name,
        overview: seasonData.overview,
        airDate: seasonData.air_date,
        episodeCount: seasonData.episode_count,
        posterPath: seasonData.poster_path ? `https://image.tmdb.org/t/p/w500${seasonData.poster_path}` : undefined,
        episodes
      };
      
      seasons.push(season);
    }
    
    // Process the main series data
    const processedSeries: TVSeries = {
      id: seriesData.id.toString(),
      title: seriesData.name,
      year: new Date(seriesData.first_air_date).getFullYear() || 0,
      rating: seriesData.vote_average || 0,
      genre: seriesData.genres?.map((g: any) => g.name).join(', ') || 'N/A',
      poster: seriesData.poster_path ? `https://image.tmdb.org/t/p/w500${seriesData.poster_path}` : getDefaultPoster(),
      backdrop: seriesData.backdrop_path ? `https://image.tmdb.org/t/p/w1280${seriesData.backdrop_path}` : getDefaultPoster(),
      plot: seriesData.overview || 'No plot available',
      director: credits.crew?.find((person: any) => person.job === 'Executive Producer')?.name || 'Unknown',
      cast: credits.cast?.slice(0, 10).map((actor: any) => actor.name) || [],
      duration: seriesData.episode_run_time?.[0] ? `${seriesData.episode_run_time[0]} min` : 'N/A',
      country: seriesData.origin_country?.[0] || 'N/A',
      language: seriesData.original_language || 'English',
      imdbId: seriesData.external_ids?.imdb_id || seriesData.id.toString(),
      tmdbId: seriesData.id.toString(),
      type: 'tv',
      numberOfSeasons: seriesData.number_of_seasons,
      numberOfEpisodes: seriesData.number_of_episodes,
      firstAirDate: seriesData.first_air_date,
      lastAirDate: seriesData.last_air_date,
      status: seriesData.status,
      seasons,
      networks: seriesData.networks?.map((network: any) => ({
        id: network.id,
        name: network.name,
        logoPath: network.logo_path ? `https://image.tmdb.org/t/p/w500${network.logo_path}` : undefined,
        originCountry: network.origin_country
      })),
      episodeRunTime: seriesData.episode_run_time,
      seriesStreamingUrls: await generateSeriesStreamingUrls(seriesData.id.toString())
    };
    
    logger.log('📺 Processed series:', processedSeries);
    return processedSeries;
    
  } catch (error) {
    console.error('📺 Failed to fetch series details:', error);
    return null;
  }
};

// Fetch popular TV series
export const fetchPopularSeries = async (page: number = 1): Promise<{ results: TVSeries[]; totalPages: number; totalResults: number }> => {
  try {
    logger.log('📺 Fetching popular TV series, page:', page);
    
    const response = await fetch(`${API_ENDPOINTS.tmdb}/tv/popular?api_key=${TMDB_API_KEY}&language=en-US&page=${page}`);
    if (!response.ok) {
      throw new Error(`Popular series API failed with status: ${response.status}`);
    }
    
    const data = await response.json();
    logger.log('📺 Popular series response:', data);
    
    const series = data.results.map((seriesData: any) => ({
      id: seriesData.id.toString(),
      title: seriesData.name,
      year: new Date(seriesData.first_air_date).getFullYear() || 0,
      rating: seriesData.vote_average || 0,
      genre: seriesData.genre_ids ? seriesData.genre_ids.join(', ') : 'N/A',
      poster: seriesData.poster_path ? `https://image.tmdb.org/t/p/w500${seriesData.poster_path}` : getDefaultPoster(),
      backdrop: seriesData.backdrop_path ? `https://image.tmdb.org/t/p/w1280${seriesData.backdrop_path}` : getDefaultPoster(),
      plot: seriesData.overview || 'No plot available',
      imdbId: seriesData.id.toString(),
      tmdbId: seriesData.id.toString(),
      type: 'tv' as const,
      numberOfSeasons: seriesData.number_of_seasons || 0,
      numberOfEpisodes: seriesData.number_of_episodes || 0,
      firstAirDate: seriesData.first_air_date,
      lastAirDate: seriesData.last_air_date,
      status: seriesData.status,
      seasons: [], // Will be loaded when viewing series details
      seriesStreamingUrls: undefined // Will be generated when needed
    }));

    return {
      results: series,
      totalPages: data.total_pages,
      totalResults: data.total_results
    };
  } catch (error) {
    console.warn('📺 Failed to fetch popular series:', error);
    return { results: [], totalPages: 0, totalResults: 0 };
  }
};

// Search TV series
export const searchSeries = async (query: string): Promise<TVSeries[]> => {
  try {
    logger.log('📺 Searching for series:', query);
    
    const response = await fetch(`${API_ENDPOINTS.tmdb}/search/tv?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&language=en-US&page=1`);
    if (!response.ok) {
      throw new Error(`Series search API failed with status: ${response.status}`);
    }
    
    const data = await response.json();
    logger.log('📺 Series search results:', data);
    
    if (data.results && data.results.length > 0) {
      const series = data.results.map((seriesData: any) => ({
        id: seriesData.id.toString(),
        title: seriesData.name,
        year: new Date(seriesData.first_air_date).getFullYear() || 0,
        rating: seriesData.vote_average || 0,
        popularity: seriesData.popularity || 0,
        vote_count: seriesData.vote_count || 0,
        genre: seriesData.genre_ids ? seriesData.genre_ids.join(', ') : 'N/A',
        poster: seriesData.poster_path ? `https://image.tmdb.org/t/p/w500${seriesData.poster_path}` : getDefaultPoster(),
        backdrop: seriesData.backdrop_path ? `https://image.tmdb.org/t/p/w1280${seriesData.backdrop_path}` : getDefaultPoster(),
        plot: seriesData.overview || 'No plot available',
        imdbId: seriesData.id.toString(),
        tmdbId: seriesData.id.toString(),
        type: 'tv' as const,
        numberOfSeasons: seriesData.number_of_seasons || 0,
        numberOfEpisodes: seriesData.number_of_episodes || 0,
        firstAirDate: seriesData.first_air_date,
        lastAirDate: seriesData.last_air_date,
        status: seriesData.status,
        seasons: [], // Will be loaded when viewing series details
        seriesStreamingUrls: undefined // Will be generated when needed
      }));
      
      // Sort by popularity (vote_count * rating) to prioritize well-known titles like The Walking Dead
      return series.sort((a: any, b: any) => {
        const scoreA = a.vote_count * a.rating;
        const scoreB = b.vote_count * b.rating;
        return scoreB - scoreA;
      });
    }
    
    return [];
  } catch (error) {
    console.warn('📺 Series search failed:', error);
    return [];
  }
};

// Fetch series with filters
export const fetchSeriesWithFilters = async (filters: SeriesFilters & { page?: number }): Promise<{ results: TVSeries[]; totalPages: number; totalResults: number }> => {
  try {
    const page = filters.page || 1;
    const params = new URLSearchParams({
      api_key: TMDB_API_KEY,
      language: 'en-US',
      page: page.toString(),
      sort_by: `${filters.sortBy}.${filters.sortOrder}`,
    });
    
    if (filters.firstAirDateGte) params.append('first_air_date.gte', `${filters.firstAirDateGte}-01-01`);
    if (filters.firstAirDateLte) params.append('first_air_date.lte', `${filters.firstAirDateLte}-12-31`);
    if (filters.voteAverageGte) params.append('vote_average.gte', filters.voteAverageGte.toString());
    if (filters.voteCountGte) params.append('vote_count.gte', filters.voteCountGte.toString());
    if (filters.withGenres && filters.withGenres.length > 0) {
      // Convert genre names to IDs (simplified mapping)
      const genreIds = filters.withGenres.map(genre => getTVGenreId(genre)).filter(id => id !== null);
      if (genreIds.length > 0) params.append('with_genres', genreIds.join(','));
    }
    
    const response = await fetch(`${API_ENDPOINTS.tmdb}/discover/tv?${params}`);
    if (!response.ok) {
      throw new Error(`Filtered series API failed with status: ${response.status}`);
    }
    
    const data = await response.json();
    
    const results = (data.results || []).map((seriesData: any) => ({
      id: seriesData.id.toString(),
      title: seriesData.name,
      year: new Date(seriesData.first_air_date).getFullYear() || 0,
      rating: seriesData.vote_average || 0,
      genre: seriesData.genre_ids ? seriesData.genre_ids.join(', ') : 'N/A',
      poster: seriesData.poster_path ? `https://image.tmdb.org/t/p/w500${seriesData.poster_path}` : getDefaultPoster(),
      backdrop: seriesData.backdrop_path ? `https://image.tmdb.org/t/p/w1280${seriesData.backdrop_path}` : getDefaultPoster(),
      plot: seriesData.overview || 'No plot available',
      imdbId: seriesData.id.toString(),
      tmdbId: seriesData.id.toString(),
      type: 'tv' as const,
      numberOfSeasons: seriesData.number_of_seasons || 0,
      numberOfEpisodes: seriesData.number_of_episodes || 0,
      firstAirDate: seriesData.first_air_date,
      lastAirDate: seriesData.last_air_date,
      status: seriesData.status,
      seasons: [],
      seriesStreamingUrls: undefined
    }));
    
    return {
      results,
      totalPages: data.total_pages || 0,
      totalResults: data.total_results || 0
    };
  } catch (error) {
    console.warn('📺 Filtered series failed:', error);
    return { results: [], totalPages: 0, totalResults: 0 };
  }
};

// Helper function to get TV genre ID from name
const getTVGenreId = (genreName: string): number | null => {
  const genreMap: { [key: string]: number } = {
    'Action & Adventure': 10759,
    'Animation': 16,
    'Comedy': 35,
    'Crime': 80,
    'Documentary': 99,
    'Drama': 18,
    'Family': 10751,
    'Kids': 10762,
    'Mystery': 9648,
    'News': 10763,
    'Reality': 10764,
    'Sci-Fi & Fantasy': 10765,
    'Soap': 10766,
    'Talk': 10767,
    'War & Politics': 10768,
    'Western': 37,
  };
  
  return genreMap[genreName] || null;
};

// Get streaming URLs for specific episode
export const getEpisodeStreamingUrls = async (seriesId: string, seasonNumber: number, episodeNumber: number) => {
  return await generateEpisodeStreamingUrls(seriesId, seasonNumber, episodeNumber);
};
