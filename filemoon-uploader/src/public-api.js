/**
 * Public Streaming API (No Authentication Required)
 * Similar to 111movies API - provides direct embed links
 */

import express from 'express';
import cors from 'cors';
import { getAllVideos, initDatabase } from './database.js';
import { getMovieDetails, getTVShowDetails, getEpisodeDetails } from './tmdbService.js';

const app = express();
const PORT = process.env.PUBLIC_API_PORT || 3002;

// * Ensure database is initialized
let dbInitialized = false;
function ensureDB() {
  if (!dbInitialized) {
    try {
      initDatabase();
      dbInitialized = true;
    } catch (err) {
      // * Database already initialized
      dbInitialized = true;
    }
  }
}

// * Enable CORS for all origins (public API)
app.use(cors());
app.use(express.json());

// * Request logging
app.use((req, res, next) => {
  console.log(`📡 [Public API] ${req.method} ${req.path} - ${req.ip}`);
  next();
});

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'filemoon-public-api',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

/**
 * Get movie by TMDB ID or IMDB ID
 * 
 * GET /movie/{id}
 * 
 * Examples:
 * - /movie/533535 (TMDB ID)
 * - /movie/tt6263850 (IMDB ID)
 */
app.get('/movie/:id', async (req, res) => {
  try {
    ensureDB();
    const { id } = req.params;
    
    // * For now, only support TMDB IDs (numeric)
    // * TODO: Add IMDB ID support via TMDB find API
    if (id.startsWith('tt')) {
      return res.status(400).json({
        error: 'IMDB IDs not yet supported',
        message: 'Please use TMDB ID instead. You can find it on themoviedb.org',
        example: 'Use /movie/533535 instead of /movie/tt6263850'
      });
    }
    
    const tmdbId = parseInt(id);
    
    if (isNaN(tmdbId)) {
      return res.status(400).json({
        error: 'Invalid ID format',
        message: 'ID must be a numeric TMDB ID'
      });
    }
    
    // * Find video in database
    const allVideos = getAllVideos();
    const video = allVideos.find(v => 
      v.tmdb_id === parseInt(tmdbId) && 
      v.type === 'movie' &&
      v.status === 'completed' &&
      v.embed_url
    );
    
    if (!video) {
      return res.status(404).json({
        error: 'Movie not available',
        message: `Movie with ID ${id} is not available in our library yet.`,
        suggestion: 'This movie may be queued or not yet added to our system.'
      });
    }
    
    // * Return clean response similar to 111movies
    res.json({
      id: video.tmdb_id,
      title: video.title,
      year: video.year,
      type: 'movie',
      quality: video.quality || '1080p',
      embed_url: video.embed_url,
      download_url: video.download_link,
      poster: video.poster_url,
      backdrop: video.backdrop_url,
      description: video.description,
      runtime: video.runtime,
      rating: video.imdb_rating,
      genres: video.genres || [],
      file_size_gb: video.file_size ? (video.file_size / 1024 / 1024 / 1024).toFixed(2) : null
    });
    
  } catch (error) {
    console.error('❌ Error in /movie endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * Get TV show episode by TMDB/IMDB ID, season, and episode
 * 
 * GET /tv/{id}/{season}/{episode}
 * 
 * Examples:
 * - /tv/66732/2/1 (TMDB ID - Stranger Things S02E01)
 * - /tv/tt4574334/2/1 (IMDB ID - Stranger Things S02E01)
 */
app.get('/tv/:id/:season/:episode', async (req, res) => {
  try {
    ensureDB();
    const { id, season, episode } = req.params;
    
    // * For now, only support TMDB IDs (numeric)
    if (id.startsWith('tt')) {
      return res.status(400).json({
        error: 'IMDB IDs not yet supported',
        message: 'Please use TMDB ID instead. Example: /tv/66732/2/1'
      });
    }
    
    const tmdbId = parseInt(id);
    const seasonNum = parseInt(season);
    const episodeNum = parseInt(episode);
    
    if (isNaN(tmdbId) || isNaN(seasonNum) || isNaN(episodeNum)) {
      return res.status(400).json({
        error: 'Invalid parameters',
        message: 'ID, season, and episode must be valid numbers'
      });
    }
    
    // * Find episode in database
    const allVideos = getAllVideos();
    const video = allVideos.find(v => 
      v.tmdb_id === parseInt(tmdbId) && 
      (v.type === 'tv' || v.type === 'series') &&
      v.season === seasonNum &&
      v.episode === episodeNum &&
      v.status === 'completed' &&
      v.embed_url
    );
    
    if (!video) {
      return res.status(404).json({
        error: 'Episode not available',
        message: `S${seasonNum.toString().padStart(2, '0')}E${episodeNum.toString().padStart(2, '0')} is not available in our library yet.`,
        suggestion: 'This episode may be queued, downloading, or not yet added to our system.'
      });
    }
    
    // * Get episode metadata from TMDB
    let episodeInfo = {};
    try {
      episodeInfo = await getEpisodeDetails(tmdbId, seasonNum, episodeNum);
    } catch (err) {
      console.warn(`⚠️  Could not fetch episode details from TMDB: ${err.message}`);
    }
    
    // * Return clean response
    res.json({
      id: video.tmdb_id,
      title: video.title,
      type: 'tv',
      season: seasonNum,
      episode: episodeNum,
      episode_title: episodeInfo.name || `Episode ${episodeNum}`,
      air_date: episodeInfo.air_date,
      quality: video.quality || '1080p',
      embed_url: video.embed_url,
      download_url: video.download_link,
      poster: video.poster_url || episodeInfo.still_path,
      description: episodeInfo.overview || video.description,
      runtime: episodeInfo.runtime || video.runtime,
      rating: episodeInfo.vote_average || video.imdb_rating,
      file_size_gb: video.file_size ? (video.file_size / 1024 / 1024 / 1024).toFixed(2) : null
    });
    
  } catch (error) {
    console.error('❌ Error in /tv endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * Get all available episodes for a TV show season
 * 
 * GET /tv/{id}/season/{season}
 * 
 * Returns all episodes in that season
 */
app.get('/tv/:id/season/:season', async (req, res) => {
  try {
    ensureDB();
    const { id, season } = req.params;
    
    // * For now, only support TMDB IDs
    if (id.startsWith('tt')) {
      return res.status(400).json({
        error: 'IMDB IDs not yet supported',
        message: 'Please use TMDB ID instead.'
      });
    }
    
    const tmdbId = parseInt(id);
    const seasonNum = parseInt(season);
    
    if (isNaN(tmdbId) || isNaN(seasonNum)) {
      return res.status(400).json({
        error: 'Invalid parameters',
        message: 'ID and season must be valid numbers'
      });
    }
    
    // * Find all episodes for this season
    const allVideos = getAllVideos();
    const episodes = allVideos
      .filter(v => 
        v.tmdb_id === parseInt(tmdbId) && 
        (v.type === 'tv' || v.type === 'series') &&
        v.season === seasonNum &&
        v.status === 'completed' &&
        v.embed_url
      )
      .sort((a, b) => a.episode - b.episode)
      .map(v => ({
        episode: v.episode,
        title: `Episode ${v.episode}`,
        embed_url: v.embed_url,
        quality: v.quality,
        file_size_gb: v.file_size ? (v.file_size / 1024 / 1024 / 1024).toFixed(2) : null
      }));
    
    res.json({
      id: parseInt(tmdbId),
      season: seasonNum,
      total_episodes: episodes.length,
      episodes
    });
    
  } catch (error) {
    console.error('❌ Error in /tv/season endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * Search for available movies
 * 
 * GET /search/movie?q={query}
 */
app.get('/search/movie', async (req, res) => {
  try {
    ensureDB();
    const { q } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        error: 'Search query too short',
        message: 'Please provide at least 2 characters'
      });
    }
    
    const searchLower = q.toLowerCase();
    const allVideos = getAllVideos();
    
    const results = allVideos
      .filter(v => 
        v.type === 'movie' &&
        v.status === 'completed' &&
        v.embed_url &&
        v.title.toLowerCase().includes(searchLower)
      )
      .slice(0, 50) // * Limit to 50 results
      .map(v => ({
        id: v.tmdb_id,
        title: v.title,
        year: v.year,
        quality: v.quality,
        embed_url: v.embed_url,
        poster: v.poster_url,
        rating: v.imdb_rating
      }));
    
    res.json({
      query: q,
      total: results.length,
      results
    });
    
  } catch (error) {
    console.error('❌ Error in /search/movie endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * Search for available TV shows
 * 
 * GET /search/tv?q={query}
 */
app.get('/search/tv', async (req, res) => {
  try {
    ensureDB();
    const { q } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        error: 'Search query too short',
        message: 'Please provide at least 2 characters'
      });
    }
    
    const searchLower = q.toLowerCase();
    const allVideos = getAllVideos();
    
    // * Group by show (unique TMDB IDs)
    const showsMap = new Map();
    
    allVideos
      .filter(v => 
        (v.type === 'tv' || v.type === 'series') &&
        v.status === 'completed' &&
        v.embed_url &&
        v.title.toLowerCase().includes(searchLower)
      )
      .forEach(v => {
        if (!showsMap.has(v.tmdb_id)) {
          showsMap.set(v.tmdb_id, {
            id: v.tmdb_id,
            title: v.title,
            poster: v.poster_url,
            seasons: new Set(),
            episodes: []
          });
        }
        
        const show = showsMap.get(v.tmdb_id);
        show.seasons.add(v.season);
        show.episodes.push({
          season: v.season,
          episode: v.episode,
          quality: v.quality
        });
      });
    
    const results = Array.from(showsMap.values())
      .slice(0, 50)
      .map(show => ({
        id: show.id,
        title: show.title,
        poster: show.poster,
        seasons: Array.from(show.seasons).sort((a, b) => a - b),
        total_episodes: show.episodes.length
      }));
    
    res.json({
      query: q,
      total: results.length,
      results
    });
    
  } catch (error) {
    console.error('❌ Error in /search/tv endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * Get all available movies (paginated)
 * 
 * GET /movies?limit=20&offset=0
 */
app.get('/movies', async (req, res) => {
  try {
    ensureDB();
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const offset = parseInt(req.query.offset) || 0;
    
    const allVideos = getAllVideos();
    const movies = allVideos
      .filter(v => 
        v.type === 'movie' &&
        v.status === 'completed' &&
        v.embed_url
      )
      .sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at))
      .slice(offset, offset + limit)
      .map(v => ({
        id: v.tmdb_id,
        title: v.title,
        year: v.year,
        quality: v.quality,
        embed_url: v.embed_url,
        poster: v.poster_url,
        backdrop: v.backdrop_url,
        rating: v.imdb_rating,
        genres: v.genres
      }));
    
    res.json({
      total: movies.length,
      limit,
      offset,
      movies
    });
    
  } catch (error) {
    console.error('❌ Error in /movies endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * Get all available TV shows (grouped by show)
 * 
 * GET /shows?limit=20&offset=0
 */
app.get('/shows', async (req, res) => {
  try {
    ensureDB();
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const offset = parseInt(req.query.offset) || 0;
    
    const allVideos = getAllVideos();
    
    // * Group episodes by show
    const showsMap = new Map();
    
    allVideos
      .filter(v => 
        (v.type === 'tv' || v.type === 'series') &&
        v.status === 'completed' &&
        v.embed_url
      )
      .forEach(v => {
        if (!showsMap.has(v.tmdb_id)) {
          showsMap.set(v.tmdb_id, {
            id: v.tmdb_id,
            title: v.title,
            poster: v.poster_url,
            backdrop: v.backdrop_url,
            seasons: new Set(),
            total_episodes: 0
          });
        }
        
        const show = showsMap.get(v.tmdb_id);
        show.seasons.add(v.season);
        show.total_episodes++;
      });
    
    const shows = Array.from(showsMap.values())
      .slice(offset, offset + limit)
      .map(show => ({
        id: show.id,
        title: show.title,
        poster: show.poster,
        backdrop: show.backdrop,
        seasons: Array.from(show.seasons).sort((a, b) => a - b),
        total_episodes: show.total_episodes
      }));
    
    res.json({
      total: shows.length,
      limit,
      offset,
      shows
    });
    
  } catch (error) {
    console.error('❌ Error in /shows endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * Get library statistics
 * 
 * GET /stats
 */
app.get('/stats', (req, res) => {
  try {
    ensureDB();
    const allVideos = getAllVideos();
    const completed = allVideos.filter(v => v.status === 'completed' && v.embed_url);
    
    const movies = completed.filter(v => v.type === 'movie');
    const tvEpisodes = completed.filter(v => v.type === 'tv' || v.type === 'series');
    
    // * Count unique TV shows
    const uniqueShows = new Set(tvEpisodes.map(v => v.tmdb_id));
    
    res.json({
      total_videos: completed.length,
      movies: movies.length,
      tv_episodes: tvEpisodes.length,
      tv_shows: uniqueShows.size,
      last_updated: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('❌ Error in /stats endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * 404 handler
 */
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    message: `The endpoint ${req.method} ${req.path} does not exist.`,
    available_endpoints: [
      'GET /movie/{id}',
      'GET /tv/{id}/{season}/{episode}',
      'GET /tv/{id}/season/{season}',
      'GET /search/movie?q={query}',
      'GET /search/tv?q={query}',
      'GET /movies?limit=20&offset=0',
      'GET /shows?limit=20&offset=0',
      'GET /stats',
      'GET /health'
    ]
  });
});

/**
 * Start the public API server
 */
export function startPublicAPI() {
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌐 Public Streaming API running on port ${PORT}`);
    console.log(`📺 Movie endpoint: http://0.0.0.0:${PORT}/movie/{id}`);
    console.log(`📺 TV endpoint: http://0.0.0.0:${PORT}/tv/{id}/{season}/{episode}`);
    console.log(`🔓 Authentication: DISABLED (public access)`);
    console.log(`🌍 CORS: ENABLED (all origins)`);
  });
  
  server.on('error', (err) => {
    console.error(`❌ Public API server error:`, err);
    if (err.code === 'EADDRINUSE') {
      console.error(`   Port ${PORT} is already in use!`);
    }
  });
  
  return server;
}

export default app;

