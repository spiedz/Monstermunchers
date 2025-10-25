/**
 * Sonarr/Radarr Search API Integration
 * Uses Sonarr/Radarr's superior search algorithms without managing downloads through them
 * Results are added directly to our queue
 */

import axios from 'axios';

const SONARR_URL = process.env.SONARR_URL || 'http://localhost:8989';
const SONARR_API_KEY = process.env.SONARR_API_KEY || 'e79fcc03e5824391a40ce625d84a61eb';

const RADARR_URL = process.env.RADARR_URL || 'http://localhost:7878';
const RADARR_API_KEY = process.env.RADARR_API_KEY || 'e1c0de95df7e4d758dddeeda1757080d';

/**
 * Search for a TV episode using Sonarr
 * Returns best torrent without adding to Sonarr's queue
 */
export async function searchEpisodeViaSonarr(showName, season, episode) {
  try {
    // * 1. Search for the show
    const searchResponse = await axios.get(`${SONARR_URL}/api/v3/series/lookup`, {
      headers: { 'X-Api-Key': SONARR_API_KEY },
      params: { term: showName }
    });
    
    if (searchResponse.data.length === 0) {
      throw new Error('Show not found');
    }
    
    const show = searchResponse.data[0];
    const tvdbId = show.tvdbId;
    const tmdbId = show.tvMazeId; // * May not be TMDB, might need to convert
    
    // * 2. Search for releases for this episode
    const releaseResponse = await axios.get(`${SONARR_URL}/api/v3/release`, {
      headers: { 'X-Api-Key': SONARR_API_KEY },
      params: {
        seriesId: tvdbId,
        seasonNumber: season,
        episodeId: episode
      }
    });
    
    if (releaseResponse.data.length === 0) {
      throw new Error('No torrents found for this episode');
    }
    
    // * 3. Get the best release (Sonarr's algorithm already ranked them)
    const bestRelease = releaseResponse.data[0];
    
    return {
      title: show.title,
      tmdb_id: tmdbId,
      tvdb_id: tvdbId,
      season: season,
      episode: episode,
      torrent_magnet: bestRelease.magnetUrl || bestRelease.downloadUrl,
      torrent_hash: bestRelease.infoHash,
      quality: bestRelease.quality?.quality?.name || 'Unknown',
      size: bestRelease.size,
      seeders: bestRelease.seeders,
      release_title: bestRelease.title,
      indexer: bestRelease.indexer
    };
    
  } catch (error) {
    console.error('❌ Sonarr search failed:', error.message);
    throw error;
  }
}

/**
 * Search for a movie using Radarr
 * Returns best torrent without adding to Radarr's queue
 */
export async function searchMovieViaRadarr(movieTitle, year = null) {
  try {
    // * 1. Search for the movie
    const searchTerm = year ? `${movieTitle} ${year}` : movieTitle;
    const searchResponse = await axios.get(`${RADARR_URL}/api/v3/movie/lookup`, {
      headers: { 'X-Api-Key': RADARR_API_KEY },
      params: { term: searchTerm }
    });
    
    if (searchResponse.data.length === 0) {
      throw new Error('Movie not found');
    }
    
    const movie = searchResponse.data[0];
    const tmdbId = movie.tmdbId;
    
    // * 2. Search for releases for this movie
    const releaseResponse = await axios.get(`${RADARR_URL}/api/v3/release`, {
      headers: { 'X-Api-Key': RADARR_API_KEY },
      params: {
        movieId: movie.id
      }
    });
    
    if (releaseResponse.data.length === 0) {
      throw new Error('No torrents found for this movie');
    }
    
    // * 3. Get the best release (Radarr's algorithm already ranked them)
    const bestRelease = releaseResponse.data[0];
    
    return {
      title: movie.title,
      tmdb_id: tmdbId,
      year: movie.year,
      torrent_magnet: bestRelease.magnetUrl || bestRelease.downloadUrl,
      torrent_hash: bestRelease.infoHash,
      quality: bestRelease.quality?.quality?.name || 'Unknown',
      size: bestRelease.size,
      seeders: bestRelease.seeders,
      release_title: bestRelease.title,
      indexer: bestRelease.indexer
    };
    
  } catch (error) {
    console.error('❌ Radarr search failed:', error.message);
    throw error;
  }
}

/**
 * Test connection to Sonarr/Radarr
 */
export async function testConnection() {
  try {
    const [sonarr, radarr] = await Promise.all([
      axios.get(`${SONARR_URL}/api/v3/system/status`, {
        headers: { 'X-Api-Key': SONARR_API_KEY }
      }),
      axios.get(`${RADARR_URL}/api/v3/system/status`, {
        headers: { 'X-Api-Key': RADARR_API_KEY }
      })
    ]);
    
    return {
      sonarr: {
        connected: true,
        version: sonarr.data.version
      },
      radarr: {
        connected: true,
        version: radarr.data.version
      }
    };
  } catch (error) {
    return {
      sonarr: { connected: false },
      radarr: { connected: false },
      error: error.message
    };
  }
}

export default {
  searchEpisodeViaSonarr,
  searchMovieViaRadarr,
  testConnection
};






