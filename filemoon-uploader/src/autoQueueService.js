/**
 * Auto-Queue Service
 * Automatically adds movies/series from a queue file
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import chalk from 'chalk';
import { searchMovie, searchTVEpisode, selectBestTorrent } from './jackettService.js';
import { addVideo, getAllVideos } from './database.js';
import { enrichVideoMetadata } from './tmdbService.js';

const QUEUE_FILE = process.env.AUTO_QUEUE_FILE || './auto-queue.txt';
const PROCESSING_INTERVAL = parseInt(process.env.AUTO_QUEUE_INTERVAL) || 60000; // * 1 minute default

/**
 * Load queue from file
 * Format: Title|Year|TMDB_ID|Type|Priority
 * Example: 
 *   Inception|2010|27205|movie|0
 *   Breaking Bad|2008|1396|tv|5
 */
function loadQueue() {
  if (!existsSync(QUEUE_FILE)) {
    console.log(chalk.yellow('⚠️  Auto-queue file not found, creating empty queue'));
    writeFileSync(QUEUE_FILE, '# Auto-Queue File\n# Format: Title|Year|TMDB_ID|Type|Priority\n# Example: Inception|2010|27205|movie|0\n');
    return [];
  }
  
  try {
    const content = readFileSync(QUEUE_FILE, 'utf-8');
    const lines = content.split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#'));
    
    return lines.map(line => {
      const [title, year, tmdb_id, type, priority] = line.split('|');
      return {
        title: title?.trim(),
        year: year?.trim(),
        tmdb_id: tmdb_id ? parseInt(tmdb_id) : null,
        type: type?.trim() || 'movie',
        priority: priority ? parseInt(priority) : 0
      };
    }).filter(item => item.title);
  } catch (error) {
    console.error(chalk.red('❌ Failed to load auto-queue:', error.message));
    return [];
  }
}

/**
 * Remove item from queue file
 */
function removeFromQueue(title, year) {
  try {
    const content = readFileSync(QUEUE_FILE, 'utf-8');
    const lines = content.split('\n');
    
    const filtered = lines.filter(line => {
      if (line.trim().startsWith('#') || !line.trim()) return true;
      const [qTitle, qYear] = line.split('|');
      return !(qTitle?.trim() === title && qYear?.trim() === year);
    });
    
    writeFileSync(QUEUE_FILE, filtered.join('\n'));
  } catch (error) {
    console.error(chalk.red('❌ Failed to update queue file:', error.message));
  }
}

/**
 * Check if video already exists
 */
function videoExists(title, year, tmdb_id) {
  const allVideos = getAllVideos();
  
  return allVideos.some(v => {
    // * Check by TMDB ID if available
    if (tmdb_id && v.tmdb_id === tmdb_id) {
      return true;
    }
    
    // * Check by title and year
    const vTitle = v.title.toLowerCase();
    const vYear = v.title.match(/\((\d{4})\)/)?.[1];
    
    return vTitle.includes(title.toLowerCase()) && vYear === year;
  });
}

/**
 * Process next item in auto-queue
 */
export async function processAutoQueue() {
  try {
    const queue = loadQueue();
    
    if (queue.length === 0) {
      return null;
    }
    
    // * Sort by priority (highest first)
    queue.sort((a, b) => b.priority - a.priority);
    
    const item = queue[0];
    
    console.log(chalk.blue(`🤖 Auto-queue: Processing ${item.title} (${item.year})`));
    
    // * Check if already exists
    if (videoExists(item.title, item.year, item.tmdb_id)) {
      console.log(chalk.yellow(`⚠️  ${item.title} already in database, skipping`));
      removeFromQueue(item.title, item.year);
      return null;
    }
    
    // * Search via Jackett
    let results;
    if (item.type === 'tv') {
      // TODO: Handle TV shows with seasons/episodes
      console.log(chalk.yellow(`⚠️  TV show auto-queue not yet implemented, skipping ${item.title}`));
      return null;
    } else {
      results = await searchMovie(item.title, item.year);
    }
    
    if (results.length === 0) {
      console.log(chalk.red(`❌ No torrents found for ${item.title}`));
      // * Don't remove from queue yet, might work later
      return null;
    }
    
    // * Select best torrent
    const searchTitle = item.year ? `${item.title} ${item.year}` : item.title;
    const bestTorrent = selectBestTorrent(results, { searchTitle });
    
    if (!bestTorrent) {
      console.log(chalk.red(`❌ No suitable torrent found for ${item.title}`));
      return null;
    }
    
    // * Enrich with TMDB metadata
    let videoData = {
      title: item.title,
      tmdb_id: item.tmdb_id,
      type: item.type,
      torrent_magnet: bestTorrent.magnetUrl,
      torrent_hash: bestTorrent.infoHash,
      priority: item.priority
    };
    
    videoData = await enrichVideoMetadata(videoData);
    
    // * Add to database
    const videoId = addVideo(videoData);
    
    console.log(chalk.green(`✅ Auto-queue: Added ${item.title} (ID: ${videoId})`));
    
    // * Remove from queue file
    removeFromQueue(item.title, item.year);
    
    return videoId;
    
  } catch (error) {
    console.error(chalk.red('❌ Auto-queue error:', error.message));
    return null;
  }
}

/**
 * Start auto-queue service
 */
export function startAutoQueue() {
  const enabled = process.env.ENABLE_AUTO_QUEUE !== 'false'; // * Enabled by default
  
  if (!enabled) {
    console.log(chalk.gray('🤖 Auto-queue service disabled'));
    return;
  }
  
  console.log(chalk.blue('🤖 Starting auto-queue service...'));
  console.log(chalk.gray(`   Queue file: ${QUEUE_FILE}`));
  console.log(chalk.gray(`   Check interval: ${PROCESSING_INTERVAL / 1000}s`));
  
  // * Process immediately on startup (wait a bit for services to initialize)
  setTimeout(async () => {
    console.log(chalk.blue('🤖 Auto-queue: Running first check...'));
    try {
      await processAutoQueue();
    } catch (error) {
      console.error(chalk.red('🤖 Auto-queue error on startup:', error.message));
    }
  }, 10000); // * Wait 10 seconds
  
  // * Then check periodically
  setInterval(async () => {
    try {
      await processAutoQueue();
    } catch (error) {
      console.error(chalk.red('🤖 Auto-queue interval error:', error.message));
    }
  }, PROCESSING_INTERVAL);
  
  console.log(chalk.green('✅ Auto-queue service started'));
}

export default {
  processAutoQueue,
  startAutoQueue,
  loadQueue
};

