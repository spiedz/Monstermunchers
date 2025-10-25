/**
 * TMDB Integration
 * Fetch metadata from The Movie Database
 */

import axios from 'axios';
import { TMDB } from './config.js';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

/**
 * Search for a movie on TMDB
 */
export async function searchMovie(title, year = null) {
  if (!TMDB.API_KEY) {
    return null; // * TMDB not configured
  }
  
  try {
    const params = {
      api_key: TMDB.API_KEY,
      query: title,
      language: 'en-US'
    };
    
    if (year) {
      params.year = year;
    }
    
    const response = await axios.get(`${TMDB_BASE_URL}/search/movie`, { params });
    
    if (response.data.results && response.data.results.length > 0) {
      return response.data.results[0]; // * Return first result
    }
    
    return null;
  } catch (error) {
    console.error('❌ TMDB search failed:', error.message);
    return null;
  }
}

/**
 * Search for a TV show on TMDB
 */
export async function searchTVShow(title, year = null) {
  if (!TMDB.API_KEY) {
    return null;
  }
  
  try {
    const params = {
      api_key: TMDB.API_KEY,
      query: title,
      language: 'en-US'
    };
    
    if (year) {
      params.first_air_date_year = year;
    }
    
    const response = await axios.get(`${TMDB_BASE_URL}/search/tv`, { params });
    
    if (response.data.results && response.data.results.length > 0) {
      return response.data.results[0];
    }
    
    return null;
  } catch (error) {
    console.error('❌ TMDB TV search failed:', error.message);
    return null;
  }
}

/**
 * Get movie details
 */
export async function getMovieDetails(tmdbId) {
  if (!TMDB.API_KEY) {
    return null;
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/movie/${tmdbId}`, {
      params: {
        api_key: TMDB.API_KEY,
        language: 'en-US'
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('❌ TMDB movie details failed:', error.message);
    return null;
  }
}

/**
 * Get TV show details
 */
export async function getTVShowDetails(tmdbId) {
  if (!TMDB.API_KEY) {
    return null;
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/tv/${tmdbId}`, {
      params: {
        api_key: TMDB.API_KEY,
        language: 'en-US'
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('❌ TMDB TV details failed:', error.message);
    return null;
  }
}

/**
 * Get season details (includes episode count)
 */
export async function getSeasonDetails(tmdbId, seasonNumber) {
  if (!TMDB.API_KEY) {
    return null;
  }
  
  try {
    const response = await axios.get(
      `${TMDB_BASE_URL}/tv/${tmdbId}/season/${seasonNumber}`,
      {
        params: {
          api_key: TMDB.API_KEY,
          language: 'en-US'
        }
      }
    );
    
    return response.data;
  } catch (error) {
    console.error('❌ TMDB season details failed:', error.message);
    return null;
  }
}

/**
 * Get episode details
 */
export async function getEpisodeDetails(tmdbId, season, episode) {
  if (!TMDB.API_KEY) {
    return null;
  }
  
  try {
    const response = await axios.get(
      `${TMDB_BASE_URL}/tv/${tmdbId}/season/${season}/episode/${episode}`,
      {
        params: {
          api_key: TMDB.API_KEY,
          language: 'en-US'
        }
      }
    );
    
    return response.data;
  } catch (error) {
    console.error('❌ TMDB episode details failed:', error.message);
    return null;
  }
}

/**
 * Get poster URL
 */
export function getPosterUrl(posterPath, size = 'w500') {
  if (!posterPath) return null;
  return `https://image.tmdb.org/t/p/${size}${posterPath}`;
}

/**
 * Get backdrop URL
 */
export function getBackdropUrl(backdropPath, size = 'w1280') {
  if (!backdropPath) return null;
  return `https://image.tmdb.org/t/p/${size}${backdropPath}`;
}

/**
 * Enrich video data with TMDB metadata
 */
export async function enrichVideoMetadata(videoData) {
  if (!TMDB.API_KEY) {
    return videoData; // * Return unchanged if TMDB not configured
  }
  
  try {
    let tmdbData = null;
    
    if (videoData.type === 'movie') {
      // * Use year from videoData if provided, otherwise extract from title
      let year = videoData.year || null;
      let cleanTitle = videoData.title;
      
      // * If year not provided separately, try to extract from title
      if (!year) {
        const yearMatch = videoData.title.match(/\((\d{4})\)/);
        year = yearMatch ? yearMatch[1] : null;
        cleanTitle = videoData.title.replace(/\(\d{4}\)/, '').trim();
      }
      
      console.log(`  🔍 Searching TMDB: "${cleanTitle}" (${year || 'no year'})`);
      tmdbData = await searchMovie(cleanTitle, year);
      
      if (tmdbData) {
        console.log(`  ✅ Found TMDB: ${tmdbData.title} (ID: ${tmdbData.id}, Year: ${tmdbData.release_date?.substring(0, 4) || 'N/A'})`);
        videoData.tmdb_id = tmdbData.id;
        videoData.overview = tmdbData.overview;
        videoData.poster_url = getPosterUrl(tmdbData.poster_path);
        videoData.backdrop_url = getBackdropUrl(tmdbData.backdrop_path);
        videoData.release_date = tmdbData.release_date;
        videoData.rating = tmdbData.vote_average;
      } else {
        console.log(`  ❌ TMDB search failed: No results found`);
      }
    } else if (videoData.type === 'tv') {
      tmdbData = await searchTVShow(videoData.title);
      
      if (tmdbData) {
        videoData.tmdb_id = tmdbData.id;
        videoData.overview = tmdbData.overview;
        videoData.poster_url = getPosterUrl(tmdbData.poster_path);
        videoData.backdrop_url = getBackdropUrl(tmdbData.backdrop_path);
        videoData.first_air_date = tmdbData.first_air_date;
        videoData.rating = tmdbData.vote_average;
      }
    }
    
    return videoData;
  } catch (error) {
    console.error('⚠️  Failed to enrich metadata:', error.message);
    return videoData;
  }
}

export default {
  searchMovie,
  searchTVShow,
  getMovieDetails,
  getTVShowDetails,
  getSeasonDetails,
  getEpisodeDetails,
  getPosterUrl,
  getBackdropUrl,
  enrichVideoMetadata
};




