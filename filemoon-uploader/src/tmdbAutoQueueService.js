/**
 * TMDB Auto-Queue Service
 * Automatically discovers and queues popular/trending movies from TMDB
 */

import axios from 'axios';
import chalk from 'chalk';
import { addVideo, videoExists as dbVideoExists } from './database.js';
import { TMDB } from './config.js';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// * Configuration
const MIN_YEAR = 2010; // * Only queue movies from 2010 onwards
const MIN_RATING = 6.0; // * Minimum TMDB rating
const MIN_VOTE_COUNT = 100; // * Minimum number of votes (avoid obscure titles)
const BATCH_SIZE = 50; // * How many movies to add per run (increased from 5 to 50 for 3k/day capacity)
const CHECK_INTERVAL = 6 * 60 * 60 * 1000; // * 6 hours

/**
 * Fetch popular movies from TMDB
 */
async function fetchPopularMovies(page = 1) {
  if (!TMDB.API_KEY) {
    console.log(chalk.yellow('⚠️  TMDB API key not configured'));
    return [];
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/movie/popular`, {
      params: {
        api_key: TMDB.API_KEY,
        language: 'en-US',
        page: page
      }
    });
    
    return response.data.results || [];
  } catch (error) {
    console.error(chalk.red('❌ Failed to fetch popular movies:', error.message));
    return [];
  }
}

/**
 * Fetch trending movies from TMDB (daily or weekly)
 */
async function fetchTrendingMovies(timeWindow = 'day') {
  if (!TMDB.API_KEY) {
    return [];
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/trending/movie/${timeWindow}`, {
      params: {
        api_key: TMDB.API_KEY
      }
    });
    
    return response.data.results || [];
  } catch (error) {
    console.error(chalk.red(`❌ Failed to fetch trending movies (${timeWindow}):`, error.message));
    return [];
  }
}

/**
 * Fetch top rated movies from TMDB
 */
async function fetchTopRatedMovies(page = 1) {
  if (!TMDB.API_KEY) {
    return [];
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/movie/top_rated`, {
      params: {
        api_key: TMDB.API_KEY,
        language: 'en-US',
        page: page
      }
    });
    
    return response.data.results || [];
  } catch (error) {
    console.error(chalk.red('❌ Failed to fetch top rated movies:', error.message));
    return [];
  }
}

/**
 * Fetch now playing movies (recent releases)
 */
async function fetchNowPlayingMovies(page = 1) {
  if (!TMDB.API_KEY) {
    return [];
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/movie/now_playing`, {
      params: {
        api_key: TMDB.API_KEY,
        language: 'en-US',
        page: page,
        region: 'US'
      }
    });
    
    return response.data.results || [];
  } catch (error) {
    console.error(chalk.red('❌ Failed to fetch now playing movies:', error.message));
    return [];
  }
}

/**
 * Filter movies based on quality criteria
 */
function filterMovies(movies) {
  return movies.filter(movie => {
    // * Extract release year
    const releaseYear = movie.release_date ? parseInt(movie.release_date.substring(0, 4)) : 0;
    
    // * Apply filters
    const passesYearFilter = releaseYear >= MIN_YEAR;
    const passesRatingFilter = (movie.vote_average || 0) >= MIN_RATING;
    const passesVoteCountFilter = (movie.vote_count || 0) >= MIN_VOTE_COUNT;
    const hasEnglishTitle = movie.original_language === 'en' || movie.title; // Prefer English
    
    return passesYearFilter && passesRatingFilter && passesVoteCountFilter && hasEnglishTitle;
  });
}

/**
 * Check if movie already exists in database
 */
function movieExists(tmdbId) {
  try {
    return dbVideoExists(tmdbId);
  } catch (error) {
    console.error(chalk.red('❌ Error checking if video exists:', error.message));
    return false;
  }
}

/**
 * Add movie to queue
 */
async function queueMovie(movie, priority = 10) {
  try {
    const releaseYear = movie.release_date ? movie.release_date.substring(0, 4) : '';
    const title = movie.title;
    
    console.log(chalk.blue(`   📽️  Queueing: ${title} (${releaseYear}) - Rating: ${movie.vote_average}/10`));
    
    const videoData = {
      title: title,
      tmdb_id: movie.id,
      type: 'movie',
      priority: priority,
      // * Metadata from TMDB
      year: releaseYear,
      imdb_id: movie.imdb_id || null,
      overview: movie.overview || null,
      poster_path: movie.poster_path || null,
      backdrop_path: movie.backdrop_path || null,
      vote_average: movie.vote_average || null,
      vote_count: movie.vote_count || null,
      release_date: movie.release_date || null
    };
    
    const videoId = addVideo(videoData);
    console.log(chalk.green(`   ✅ Added: ${title} (ID: ${videoId})`));
    
    return videoId;
  } catch (error) {
    console.error(chalk.red(`   ❌ Failed to queue ${movie.title}:`, error.message));
    return null;
  }
}

/**
 * Discover and queue new movies
 */
export async function discoverAndQueueMovies() {
  if (!TMDB.API_KEY) {
    console.log(chalk.yellow('⚠️  TMDB Auto-Queue: API key not configured, skipping'));
    return { added: 0, skipped: 0 };
  }
  
  console.log(chalk.blue('🎬 TMDB Auto-Queue: Discovering new movies...'));
  
  const stats = {
    added: 0,
    skipped: 0,
    filtered: 0
  };
  
  try {
    // * Fetch from multiple sources
    console.log(chalk.gray('   📡 Fetching from TMDB APIs...'));
    
    const [trending, popular, topRated, nowPlaying] = await Promise.all([
      fetchTrendingMovies('day'),
      fetchPopularMovies(1),
      fetchTopRatedMovies(1),
      fetchNowPlayingMovies(1)
    ]);
    
    console.log(chalk.gray(`   📊 Fetched: ${trending.length} trending, ${popular.length} popular, ${topRated.length} top rated, ${nowPlaying.length} now playing`));
    
    // * Combine and deduplicate
    const allMovies = [...trending, ...popular, ...topRated, ...nowPlaying];
    const uniqueMovies = Array.from(new Map(allMovies.map(m => [m.id, m])).values());
    
    console.log(chalk.gray(`   🎯 Total unique movies: ${uniqueMovies.length}`));
    
    // * Filter by quality criteria
    const filtered = filterMovies(uniqueMovies);
    stats.filtered = uniqueMovies.length - filtered.length;
    
    console.log(chalk.gray(`   ✅ After quality filter: ${filtered.length} movies (removed ${stats.filtered})`));
    console.log(chalk.gray(`      Criteria: Year ≥${MIN_YEAR}, Rating ≥${MIN_RATING}/10, Votes ≥${MIN_VOTE_COUNT}`));
    
    // * Sort by popularity (combination of rating and vote count)
    filtered.sort((a, b) => {
      const scoreA = (a.vote_average || 0) * Math.log10((a.vote_count || 1));
      const scoreB = (b.vote_average || 0) * Math.log10((b.vote_count || 1));
      return scoreB - scoreA;
    });
    
    // * Add movies to queue (up to BATCH_SIZE)
    let addedCount = 0;
    
    for (const movie of filtered) {
      if (addedCount >= BATCH_SIZE) {
        break;
      }
      
      // * Check if already in database
      if (movieExists(movie.id)) {
        stats.skipped++;
        continue;
      }
      
      // * Add to queue with priority based on source
      let priority = 10; // Default
      
      if (trending.some(m => m.id === movie.id)) {
        priority = 20; // * Trending movies get higher priority
      } else if (nowPlaying.some(m => m.id === movie.id)) {
        priority = 15; // * Now playing get medium-high priority
      }
      
      const videoId = await queueMovie(movie, priority);
      
      if (videoId) {
        addedCount++;
        stats.added++;
      }
      
      // * Small delay to avoid overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    console.log(chalk.green(`✅ TMDB Auto-Queue: Added ${stats.added} movies, skipped ${stats.skipped} duplicates`));
    
    return stats;
    
  } catch (error) {
    console.error(chalk.red('❌ TMDB Auto-Queue error:', error.message));
    return stats;
  }
}

/**
 * Start TMDB auto-queue service
 */
export function startTMDBAutoQueue() {
  const enabled = process.env.ENABLE_TMDB_AUTO_QUEUE !== 'false'; // * Enabled by default
  
  if (!enabled) {
    console.log(chalk.gray('🎬 TMDB Auto-Queue service disabled'));
    return;
  }
  
  if (!TMDB.API_KEY) {
    console.log(chalk.yellow('⚠️  TMDB Auto-Queue: API key not configured, service disabled'));
    return;
  }
  
  console.log(chalk.blue('🎬 Starting TMDB Auto-Queue service...'));
  console.log(chalk.gray(`   Batch size: ${BATCH_SIZE} movies per run`));
  console.log(chalk.gray(`   Check interval: ${CHECK_INTERVAL / 1000 / 60 / 60} hours`));
  console.log(chalk.gray(`   Filters: Year ≥${MIN_YEAR}, Rating ≥${MIN_RATING}, Votes ≥${MIN_VOTE_COUNT}`));
  
  // * Run immediately on startup (after 30 seconds)
  setTimeout(async () => {
    console.log(chalk.blue('🎬 TMDB Auto-Queue: Running initial discovery...'));
    try {
      await discoverAndQueueMovies();
    } catch (error) {
      console.error(chalk.red('🎬 TMDB Auto-Queue error on startup:', error.message));
    }
  }, 30000); // * Wait 30 seconds for services to initialize
  
  // * Then check periodically (every 6 hours)
  setInterval(async () => {
    console.log(chalk.blue('🎬 TMDB Auto-Queue: Running scheduled discovery...'));
    try {
      await discoverAndQueueMovies();
    } catch (error) {
      console.error(chalk.red('🎬 TMDB Auto-Queue interval error:', error.message));
    }
  }, CHECK_INTERVAL);
  
  console.log(chalk.green('✅ TMDB Auto-Queue service started'));
}

export default {
  discoverAndQueueMovies,
  startTMDBAutoQueue,
  fetchPopularMovies,
  fetchTrendingMovies,
  fetchTopRatedMovies,
  fetchNowPlayingMovies
};

