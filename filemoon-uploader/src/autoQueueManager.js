/**
 * Autonomous Queue Manager
 * Automatically feeds movies from a master list when queue gets low
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { getAllVideos } from './database.js';
import { searchTorrents, selectBestTorrent } from './jackettService.js';
import dotenv from 'dotenv';

dotenv.config();

const MASTER_LIST_PATH = process.env.MASTER_MOVIE_LIST || './master-movie-list.json';
const PROCESSED_LOG_PATH = './server/database/processed-movies.json';
const MIN_QUEUE_SIZE = parseInt(process.env.AUTO_QUEUE_MIN || '5');
const BATCH_SIZE = parseInt(process.env.AUTO_QUEUE_BATCH_SIZE || '10');
const CHECK_INTERVAL = parseInt(process.env.AUTO_QUEUE_CHECK_INTERVAL || '300000'); // * 5 minutes

let isProcessing = false;

/**
 * Load master movie list
 */
function loadMasterList() {
  try {
    if (!existsSync(MASTER_LIST_PATH)) {
      console.log('⚠️  Master movie list not found:', MASTER_LIST_PATH);
      return [];
    }
    
    const data = readFileSync(MASTER_LIST_PATH, 'utf8');
    const parsed = JSON.parse(data);
    
    // * Support both array and {movies: []} format
    const movies = Array.isArray(parsed) ? parsed : parsed.movies || [];
    
    console.log(`📋 Loaded ${movies.length} movies from master list`);
    return movies;
  } catch (error) {
    console.error('❌ Failed to load master list:', error.message);
    return [];
  }
}

/**
 * Load processed movies log
 */
function loadProcessedLog() {
  try {
    if (!existsSync(PROCESSED_LOG_PATH)) {
      return [];
    }
    
    const data = readFileSync(PROCESSED_LOG_PATH, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('❌ Failed to load processed log:', error.message);
    return [];
  }
}

/**
 * Save processed movies log
 */
function saveProcessedLog(log) {
  try {
    writeFileSync(PROCESSED_LOG_PATH, JSON.stringify(log, null, 2));
  } catch (error) {
    console.error('❌ Failed to save processed log:', error.message);
  }
}

/**
 * Get movies that haven't been processed yet
 */
function getUnprocessedMovies(masterList) {
  const allVideos = getAllVideos();
  const processedLog = loadProcessedLog();
  
  // * Build set of processed TMDB IDs
  const processedIds = new Set();
  
  // * Add from database
  allVideos.forEach(video => {
    if (video.tmdb_id) {
      processedIds.add(video.tmdb_id);
    }
  });
  
  // * Add from log (for failed/skipped movies)
  processedLog.forEach(entry => {
    if (entry.tmdb_id) {
      processedIds.add(entry.tmdb_id);
    }
  });
  
  // * Filter unprocessed
  const unprocessed = masterList.filter(movie => {
    if (!movie.tmdb_id) {
      return true; // * No TMDB ID, try by title
    }
    return !processedIds.has(movie.tmdb_id);
  });
  
  console.log(`📊 Unprocessed: ${unprocessed.length} / ${masterList.length} movies`);
  return unprocessed;
}

/**
 * Check if we need to add more movies to queue
 */
function shouldAddMoreMovies() {
  const videos = getAllVideos();
  
  // * Count non-completed/non-failed videos
  const activeCount = videos.filter(v => 
    v.status !== 'completed' && v.status !== 'failed'
  ).length;
  
  console.log(`📊 Active queue size: ${activeCount} (min: ${MIN_QUEUE_SIZE})`);
  
  return activeCount < MIN_QUEUE_SIZE;
}

/**
 * Add a single movie to queue
 */
async function addMovieToQueue(movie) {
  try {
    console.log(`🔍 Searching for: ${movie.title}`);
    
    // * Search Jackett
    const results = await searchTorrents(movie.title, 'movie');
    
    if (results.length === 0) {
      console.log(`  ⚠️  No torrents found for ${movie.title}`);
      return {
        success: false,
        title: movie.title,
        tmdb_id: movie.tmdb_id,
        reason: 'No torrents found'
      };
    }
    
    // * Select best torrent
    const best = selectBestTorrent(results, movie);
    
    if (!best || !best.magnetUrl || !best.infoHash) {
      console.log(`  ⚠️  No valid torrent for ${movie.title}`);
      return {
        success: false,
        title: movie.title,
        tmdb_id: movie.tmdb_id,
        reason: 'No valid torrent'
      };
    }
    
    // * Import database functions
    const { addVideo } = await import('./database.js');
    
    // * Add to database
    const videoId = addVideo({
      title: movie.title,
      tmdb_id: movie.tmdb_id || null,
      type: movie.type || 'movie',
      season: movie.season || null,
      episode: movie.episode || null,
      torrent_magnet: best.magnetUrl,
      torrent_hash: best.infoHash,
      priority: movie.priority || 0
    });
    
    console.log(`  ✅ Added: ${movie.title} (ID: ${videoId})`);
    
    return {
      success: true,
      title: movie.title,
      tmdb_id: movie.tmdb_id,
      video_id: videoId
    };
    
  } catch (error) {
    console.error(`  ❌ Failed to add ${movie.title}:`, error.message);
    return {
      success: false,
      title: movie.title,
      tmdb_id: movie.tmdb_id,
      reason: error.message
    };
  }
}

/**
 * Process next batch of movies
 */
async function processBatch() {
  if (isProcessing) {
    console.log('⏳ Already processing a batch, skipping...');
    return;
  }
  
  isProcessing = true;
  
  try {
    console.log('\n🤖 Auto-Queue Manager: Checking if more movies needed...');
    
    // * Check if we need more movies
    if (!shouldAddMoreMovies()) {
      console.log('✅ Queue has enough movies, skipping batch');
      return;
    }
    
    // * Load master list
    const masterList = loadMasterList();
    
    if (masterList.length === 0) {
      console.log('⚠️  Master list is empty, nothing to add');
      return;
    }
    
    // * Get unprocessed movies
    const unprocessed = getUnprocessedMovies(masterList);
    
    if (unprocessed.length === 0) {
      console.log('🎉 All movies from master list have been processed!');
      return;
    }
    
    // * Sort by priority (highest first)
    const sorted = unprocessed.sort((a, b) => {
      const priorityA = a.priority || 0;
      const priorityB = b.priority || 0;
      return priorityB - priorityA;
    });
    
    // * Take batch
    const batch = sorted.slice(0, BATCH_SIZE);
    
    console.log(`\n📦 Processing batch of ${batch.length} movies...`);
    console.log(`   Remaining unprocessed: ${unprocessed.length - batch.length}`);
    
    // * Process each movie
    const results = [];
    const processedLog = loadProcessedLog();
    
    for (let i = 0; i < batch.length; i++) {
      const movie = batch[i];
      console.log(`\n[${i + 1}/${batch.length}] ${movie.title}`);
      
      // * Add to queue
      const result = await addMovieToQueue(movie);
      results.push(result);
      
      // * Log as processed (even if failed, so we don't retry endlessly)
      processedLog.push({
        tmdb_id: movie.tmdb_id,
        title: movie.title,
        success: result.success,
        reason: result.reason || null,
        timestamp: new Date().toISOString()
      });
      
      // * Delay between requests (be nice to Jackett)
      if (i < batch.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 2000)); // * 2 second delay
      }
    }
    
    // * Save processed log
    saveProcessedLog(processedLog);
    
    // * Summary
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    
    console.log('\n✅ Batch complete:');
    console.log(`   ✅ Added: ${successful}`);
    console.log(`   ❌ Failed: ${failed}`);
    console.log(`   📊 Remaining: ${unprocessed.length - batch.length} movies\n`);
    
  } catch (error) {
    console.error('❌ Auto-queue batch processing error:', error);
  } finally {
    isProcessing = false;
  }
}

/**
 * Start auto-queue manager
 */
export function startAutoQueueManager() {
  console.log('🤖 Starting Autonomous Queue Manager...');
  console.log(`   Master list: ${MASTER_LIST_PATH}`);
  console.log(`   Min queue size: ${MIN_QUEUE_SIZE}`);
  console.log(`   Batch size: ${BATCH_SIZE}`);
  console.log(`   Check interval: ${CHECK_INTERVAL / 1000}s`);
  
  // * Check if master list exists
  if (!existsSync(MASTER_LIST_PATH)) {
    console.log('⚠️  Master list not found. Create it at:', MASTER_LIST_PATH);
    console.log('   Format: [{"title": "Movie Name", "tmdb_id": 12345, "priority": 10}, ...]');
    return;
  }
  
  // * Run first check after 30 seconds (let system initialize)
  setTimeout(() => {
    processBatch();
  }, 30000);
  
  // * Then check periodically
  setInterval(() => {
    processBatch();
  }, CHECK_INTERVAL);
  
  console.log('✅ Autonomous Queue Manager started');
}

export default {
  startAutoQueueManager,
  processBatch,
  loadMasterList,
  getUnprocessedMovies
};



