/**
 * TMDB TV Show Auto-Queue Service
 * Automatically discovers and queues popular/trending TV shows from TMDB
 */

import axios from 'axios';
import chalk from 'chalk';
import { addVideo, videoExists as dbVideoExists } from './database.js';
import { TMDB } from './config.js';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// * Configuration
const MIN_YEAR = 2015; // * Only queue TV shows from 2015 onwards
const MIN_RATING = 7.0; // * Minimum TMDB rating (higher than movies)
const MIN_VOTE_COUNT = 200; // * Minimum number of votes
const BATCH_SIZE = 10; // * How many TV shows to add per run (increased from 3 to 10 for 3k/day capacity)
const MAX_EPISODES_PER_SHOW = 10; // * Max episodes to queue per show
const CHECK_INTERVAL = 12 * 60 * 60 * 1000; // * 12 hours (less frequent than movies)

/**
 * Fetch popular TV shows from TMDB
 */
async function fetchPopularTVShows(page = 1) {
  if (!TMDB.API_KEY) {
    console.log(chalk.yellow('⚠️  TMDB API key not configured'));
    return [];
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/tv/popular`, {
      params: {
        api_key: TMDB.API_KEY,
        language: 'en-US',
        page: page
      }
    });
    
    return response.data.results || [];
  } catch (error) {
    console.error(chalk.red('❌ Failed to fetch popular TV shows:', error.message));
    return [];
  }
}

/**
 * Fetch trending TV shows from TMDB
 */
async function fetchTrendingTVShows(timeWindow = 'day') {
  if (!TMDB.API_KEY) {
    return [];
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/trending/tv/${timeWindow}`, {
      params: {
        api_key: TMDB.API_KEY
      }
    });
    
    return response.data.results || [];
  } catch (error) {
    console.error(chalk.red(`❌ Failed to fetch trending TV shows (${timeWindow}):`, error.message));
    return [];
  }
}

/**
 * Fetch top rated TV shows from TMDB
 */
async function fetchTopRatedTVShows(page = 1) {
  if (!TMDB.API_KEY) {
    return [];
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/tv/top_rated`, {
      params: {
        api_key: TMDB.API_KEY,
        language: 'en-US',
        page: page
      }
    });
    
    return response.data.results || [];
  } catch (error) {
    console.error(chalk.red('❌ Failed to fetch top rated TV shows:', error.message));
    return [];
  }
}

/**
 * Fetch on-the-air TV shows (currently airing)
 */
async function fetchOnTheAirTVShows(page = 1) {
  if (!TMDB.API_KEY) {
    return [];
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/tv/on_the_air`, {
      params: {
        api_key: TMDB.API_KEY,
        language: 'en-US',
        page: page
      }
    });
    
    return response.data.results || [];
  } catch (error) {
    console.error(chalk.red('❌ Failed to fetch on-the-air TV shows:', error.message));
    return [];
  }
}

/**
 * Get TV show details including seasons and episodes
 */
async function getTVShowDetails(tvShowId) {
  if (!TMDB.API_KEY) {
    return null;
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/tv/${tvShowId}`, {
      params: {
        api_key: TMDB.API_KEY,
        language: 'en-US'
      }
    });
    
    return response.data;
  } catch (error) {
    console.error(chalk.red(`❌ Failed to fetch TV show details for ID ${tvShowId}:`, error.message));
    return null;
  }
}

/**
 * Get season details with episodes
 */
async function getSeasonDetails(tvShowId, seasonNumber) {
  if (!TMDB.API_KEY) {
    return null;
  }
  
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/tv/${tvShowId}/season/${seasonNumber}`, {
      params: {
        api_key: TMDB.API_KEY,
        language: 'en-US'
      }
    });
    
    return response.data;
  } catch (error) {
    console.error(chalk.red(`❌ Failed to fetch season ${seasonNumber} details:`, error.message));
    return null;
  }
}

/**
 * Filter TV shows based on quality criteria
 */
function filterTVShows(shows) {
  return shows.filter(show => {
    // * Extract first air year
    const firstAirYear = show.first_air_date ? parseInt(show.first_air_date.substring(0, 4)) : 0;
    
    // * Apply filters
    const passesYearFilter = firstAirYear >= MIN_YEAR;
    const passesRatingFilter = (show.vote_average || 0) >= MIN_RATING;
    const passesVoteCountFilter = (show.vote_count || 0) >= MIN_VOTE_COUNT;
    const hasEnglishTitle = show.original_language === 'en' || show.name;
    
    return passesYearFilter && passesRatingFilter && passesVoteCountFilter && hasEnglishTitle;
  });
}

/**
 * Check if TV episode already exists in database
 */
async function episodeExists(tmdbId, season, episode) {
  try {
    const Database = (await import('better-sqlite3')).default;
    const db = new Database('./server/database/videos.db');
    
    const existing = db.prepare(`
      SELECT id FROM videos 
      WHERE tmdb_id = ? AND season = ? AND episode = ? AND type IN ('tv', 'series')
    `).get(tmdbId, season, episode);
    
    db.close();
    return !!existing;
  } catch (error) {
    console.error(chalk.red('❌ Error checking if episode exists:', error.message));
    return false;
  }
}

/**
 * Queue TV show episodes
 */
async function queueTVShowEpisodes(show, priority = 10) {
  try {
    const showName = show.name;
    const firstAirYear = show.first_air_date ? show.first_air_date.substring(0, 4) : '';
    
    console.log(chalk.blue(`   📺 Queueing: ${showName} (${firstAirYear}) - Rating: ${show.vote_average}/10`));
    
    // * Get full show details
    const showDetails = await getTVShowDetails(show.id);
    if (!showDetails || !showDetails.seasons || showDetails.seasons.length === 0) {
      console.log(chalk.yellow(`   ⚠️  No seasons found for ${showName}`));
      return { added: 0, skipped: 0 };
    }
    
    const stats = { added: 0, skipped: 0 };
    
    // * Focus on latest season (most recent)
    const latestSeason = showDetails.seasons
      .filter(s => s.season_number > 0) // * Exclude season 0 (specials)
      .sort((a, b) => b.season_number - a.season_number)[0];
    
    if (!latestSeason) {
      console.log(chalk.yellow(`   ⚠️  No valid seasons for ${showName}`));
      return stats;
    }
    
    console.log(chalk.gray(`   🎬 Latest season: S${latestSeason.season_number.toString().padStart(2, '0')} (${latestSeason.episode_count} episodes)`));
    
    // * Get season details with episodes
    const seasonDetails = await getSeasonDetails(show.id, latestSeason.season_number);
    if (!seasonDetails || !seasonDetails.episodes || seasonDetails.episodes.length === 0) {
      console.log(chalk.yellow(`   ⚠️  No episodes found for ${showName} S${latestSeason.season_number}`));
      return stats;
    }
    
    // * Queue episodes (limit to MAX_EPISODES_PER_SHOW)
    const episodesToQueue = seasonDetails.episodes.slice(0, MAX_EPISODES_PER_SHOW);
    
    for (const episode of episodesToQueue) {
      const episodeNum = episode.episode_number;
      const seasonNum = latestSeason.season_number;
      
      // * Check if already exists
      if (await episodeExists(show.id, seasonNum, episodeNum)) {
        stats.skipped++;
        continue;
      }
      
      const videoData = {
        title: showName,
        tmdb_id: show.id,
        type: 'tv',
        season: seasonNum,
        episode: episodeNum,
        priority: priority,
        // * Metadata from TMDB
        year: firstAirYear,
        overview: show.overview || null,
        poster_path: show.poster_path || null,
        backdrop_path: show.backdrop_path || null,
        vote_average: show.vote_average || null,
        vote_count: show.vote_count || null,
        release_date: episode.air_date || show.first_air_date || null
      };
      
      try {
        const videoId = addVideo(videoData);
        console.log(chalk.green(`   ✅ Added: ${showName} S${seasonNum.toString().padStart(2, '0')}E${episodeNum.toString().padStart(2, '0')} (ID: ${videoId})`));
        stats.added++;
        
        // * Small delay between episodes
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.error(chalk.red(`   ❌ Failed to queue episode:`, error.message));
      }
    }
    
    return stats;
  } catch (error) {
    console.error(chalk.red(`   ❌ Failed to queue ${show.name}:`, error.message));
    return { added: 0, skipped: 0 };
  }
}

/**
 * Discover and queue new TV shows
 */
export async function discoverAndQueueTVShows() {
  if (!TMDB.API_KEY) {
    console.log(chalk.yellow('⚠️  TMDB TV Auto-Queue: API key not configured, skipping'));
    return { added: 0, skipped: 0, shows: 0 };
  }
  
  console.log(chalk.blue('📺 TMDB TV Auto-Queue: Discovering new TV shows...'));
  
  const stats = {
    added: 0,
    skipped: 0,
    shows: 0,
    filtered: 0
  };
  
  try {
    // * Fetch from multiple sources
    console.log(chalk.gray('   📡 Fetching from TMDB TV APIs...'));
    
    const [trending, popular, topRated, onTheAir] = await Promise.all([
      fetchTrendingTVShows('day'),
      fetchPopularTVShows(1),
      fetchTopRatedTVShows(1),
      fetchOnTheAirTVShows(1)
    ]);
    
    console.log(chalk.gray(`   📊 Fetched: ${trending.length} trending, ${popular.length} popular, ${topRated.length} top rated, ${onTheAir.length} on-the-air`));
    
    // * Combine and deduplicate
    const allShows = [...trending, ...popular, ...topRated, ...onTheAir];
    const uniqueShows = Array.from(new Map(allShows.map(s => [s.id, s])).values());
    
    console.log(chalk.gray(`   🎯 Total unique TV shows: ${uniqueShows.length}`));
    
    // * Filter by quality criteria
    const filtered = filterTVShows(uniqueShows);
    stats.filtered = uniqueShows.length - filtered.length;
    
    console.log(chalk.gray(`   ✅ After quality filter: ${filtered.length} shows (removed ${stats.filtered})`));
    console.log(chalk.gray(`      Criteria: Year ≥${MIN_YEAR}, Rating ≥${MIN_RATING}/10, Votes ≥${MIN_VOTE_COUNT}`));
    
    // * Sort by popularity (combination of rating and vote count)
    filtered.sort((a, b) => {
      const scoreA = (a.vote_average || 0) * Math.log10((a.vote_count || 1));
      const scoreB = (b.vote_average || 0) * Math.log10((b.vote_count || 1));
      return scoreB - scoreA;
    });
    
    // * Add TV shows to queue (up to BATCH_SIZE shows)
    let showsProcessed = 0;
    
    for (const show of filtered) {
      if (showsProcessed >= BATCH_SIZE) {
        break;
      }
      
      // * Determine priority based on source
      let priority = 10; // Default
      
      if (trending.some(s => s.id === show.id)) {
        priority = 20; // * Trending shows get higher priority
      } else if (onTheAir.some(s => s.id === show.id)) {
        priority = 15; // * Currently airing get medium-high priority
      }
      
      const showStats = await queueTVShowEpisodes(show, priority);
      
      if (showStats.added > 0) {
        showsProcessed++;
        stats.shows++;
      }
      
      stats.added += showStats.added;
      stats.skipped += showStats.skipped;
      
      // * Delay between shows to avoid overwhelming TMDB API
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log(chalk.green(`✅ TMDB TV Auto-Queue: Added ${stats.added} episodes from ${stats.shows} shows, skipped ${stats.skipped} duplicates`));
    
    return stats;
    
  } catch (error) {
    console.error(chalk.red('❌ TMDB TV Auto-Queue error:', error.message));
    return stats;
  }
}

/**
 * Start TMDB TV auto-queue service
 */
export function startTMDBTVAutoQueue() {
  const enabled = process.env.ENABLE_TMDB_TV_AUTO_QUEUE !== 'false'; // * Enabled by default
  
  if (!enabled) {
    console.log(chalk.gray('📺 TMDB TV Auto-Queue service disabled'));
    return;
  }
  
  if (!TMDB.API_KEY) {
    console.log(chalk.yellow('⚠️  TMDB TV Auto-Queue: API key not configured, service disabled'));
    return;
  }
  
  console.log(chalk.blue('📺 Starting TMDB TV Auto-Queue service...'));
  console.log(chalk.gray(`   Batch size: ${BATCH_SIZE} shows per run`));
  console.log(chalk.gray(`   Max episodes per show: ${MAX_EPISODES_PER_SHOW}`));
  console.log(chalk.gray(`   Check interval: ${CHECK_INTERVAL / 1000 / 60 / 60} hours`));
  console.log(chalk.gray(`   Filters: Year ≥${MIN_YEAR}, Rating ≥${MIN_RATING}, Votes ≥${MIN_VOTE_COUNT}`));
  
  // * Run on startup (after 1 minute)
  setTimeout(async () => {
    console.log(chalk.blue('📺 TMDB TV Auto-Queue: Running initial discovery...'));
    try {
      await discoverAndQueueTVShows();
    } catch (error) {
      console.error(chalk.red('📺 TMDB TV Auto-Queue error on startup:', error.message));
    }
  }, 60000); // * Wait 1 minute
  
  // * Then check periodically (every 12 hours)
  setInterval(async () => {
    console.log(chalk.blue('📺 TMDB TV Auto-Queue: Running scheduled discovery...'));
    try {
      await discoverAndQueueTVShows();
    } catch (error) {
      console.error(chalk.red('📺 TMDB TV Auto-Queue interval error:', error.message));
    }
  }, CHECK_INTERVAL);
  
  console.log(chalk.green('✅ TMDB TV Auto-Queue service started'));
}

export default {
  discoverAndQueueTVShows,
  startTMDBTVAutoQueue,
  fetchPopularTVShows,
  fetchTrendingTVShows,
  fetchTopRatedTVShows,
  fetchOnTheAirTVShows
};

