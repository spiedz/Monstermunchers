/**
 * Sonarr/Radarr Integration
 * Monitors completed downloads and automatically adds them to upload queue
 */

import axios from 'axios';
import chalk from 'chalk';
import { addVideo, getAllVideos, getVideo, videoExists } from './database.js';

const SONARR_URL = process.env.SONARR_URL || 'http://localhost:8989';
const SONARR_API_KEY = process.env.SONARR_API_KEY || 'e79fcc03e5824391a40ce625d84a61eb';

const RADARR_URL = process.env.RADARR_URL || 'http://localhost:7878';
const RADARR_API_KEY = process.env.RADARR_API_KEY || 'e1c0de95df7e4d758dddeeda1757080d';

// * Track what we've already processed to avoid duplicates
const processedSonarrIds = new Set();
const processedRadarrIds = new Set();

/**
 * Get completed episodes from Sonarr
 */
async function getSonarrCompleted() {
  try {
    const response = await axios.get(`${SONARR_URL}/api/v3/queue`, {
      headers: { 'X-Api-Key': SONARR_API_KEY },
      params: {
        includeEpisode: true,
        includeSeries: true
      }
    });
    
    // * Filter for completed downloads (100% done)
    const completed = response.data.records.filter(item => 
      item.status === 'completed' && 
      item.trackedDownloadStatus === 'ok' &&
      !processedSonarrIds.has(item.id)
    );
    
    return completed;
  } catch (error) {
    console.error(chalk.red('❌ Failed to get Sonarr queue:', error.message));
    return [];
  }
}

/**
 * Get completed movies from Radarr
 */
async function getRadarrCompleted() {
  try {
    const response = await axios.get(`${RADARR_URL}/api/v3/queue`, {
      headers: { 'X-Api-Key': RADARR_API_KEY },
      params: {
        includeMovie: true
      }
    });
    
    // * Filter for completed downloads (100% done)
    const completed = response.data.records.filter(item => 
      item.status === 'completed' && 
      item.trackedDownloadStatus === 'ok' &&
      !processedRadarrIds.has(item.id)
    );
    
    return completed;
  } catch (error) {
    console.error(chalk.red('❌ Failed to get Radarr queue:', error.message));
    return [];
  }
}

/**
 * Process completed Sonarr download
 */
async function processSonarrDownload(item) {
  try {
    const episode = item.episode;
    const series = item.series;
    
    const title = series.title;
    const tmdb_id = series.tvdbId; // * Note: This is TVDB ID, not TMDB ID
    const season = episode.seasonNumber;
    const episodeNum = episode.episodeNumber;
    
    console.log(chalk.cyan(`📺 Sonarr completed: ${title} S${season.toString().padStart(2, '0')}E${episodeNum.toString().padStart(2, '0')}`));
    
    // * Check if already in our database
    if (videoExists(tmdb_id, 'tv', season, episodeNum)) {
      console.log(chalk.yellow(`   ⏭️  Already in upload queue`));
      processedSonarrIds.add(item.id);
      return;
    }
    
    // * Add to our upload queue
    const videoData = {
      title: title,
      tmdb_id: tmdb_id,
      type: 'tv',
      season: season,
      episode: episodeNum,
      torrent_hash: item.downloadId || null,
      priority: 5, // * Medium priority for auto-added items
      // * Store seedbox path for later transfer
      seedbox_path: item.outputPath || null
    };
    
    const videoId = addVideo(videoData);
    console.log(chalk.green(`   ✅ Added to upload queue (ID: ${videoId})`));
    
    // * Mark as processed
    processedSonarrIds.add(item.id);
    
    // * TODO: Remove from Sonarr queue after successful upload
    
  } catch (error) {
    console.error(chalk.red(`   ❌ Failed to process Sonarr item:`, error.message));
  }
}

/**
 * Process completed Radarr download
 */
async function processRadarrDownload(item) {
  try {
    const movie = item.movie;
    
    const title = movie.title;
    const tmdb_id = movie.tmdbId;
    const year = movie.year;
    
    console.log(chalk.cyan(`🎬 Radarr completed: ${title} (${year})`));
    
    // * Check if already in our database
    if (videoExists(tmdb_id, 'movie')) {
      console.log(chalk.yellow(`   ⏭️  Already in upload queue`));
      processedRadarrIds.add(item.id);
      return;
    }
    
    // * Add to our upload queue
    const videoData = {
      title: title,
      tmdb_id: tmdb_id,
      type: 'movie',
      year: year,
      torrent_hash: item.downloadId || null,
      priority: 5, // * Medium priority for auto-added items
      // * Store seedbox path for later transfer
      seedbox_path: item.outputPath || null
    };
    
    const videoId = addVideo(videoData);
    console.log(chalk.green(`   ✅ Added to upload queue (ID: ${videoId})`));
    
    // * Mark as processed
    processedRadarrIds.add(item.id);
    
    // * TODO: Remove from Radarr queue after successful upload
    
  } catch (error) {
    console.error(chalk.red(`   ❌ Failed to process Radarr item:`, error.message));
  }
}

/**
 * Monitor Sonarr/Radarr for completed downloads
 */
export async function monitorCompletedDownloads() {
  try {
    // * Get completed items from both
    const [sonarrCompleted, radarrCompleted] = await Promise.all([
      getSonarrCompleted(),
      getRadarrCompleted()
    ]);
    
    // * Process Sonarr completions
    for (const item of sonarrCompleted) {
      await processSonarrDownload(item);
    }
    
    // * Process Radarr completions
    for (const item of radarrCompleted) {
      await processRadarrDownload(item);
    }
    
    if (sonarrCompleted.length > 0 || radarrCompleted.length > 0) {
      console.log(chalk.gray(`   📊 Processed ${sonarrCompleted.length} TV + ${radarrCompleted.length} movies`));
    }
    
  } catch (error) {
    console.error(chalk.red('❌ Monitor failed:', error.message));
  }
}

/**
 * Start monitoring loop
 */
export function startSonarrRadarrMonitor() {
  console.log(chalk.blue('🔄 Starting Sonarr/Radarr monitor...'));
  console.log(chalk.gray(`   📺 Sonarr: ${SONARR_URL}`));
  console.log(chalk.gray(`   🎬 Radarr: ${RADARR_URL}`));
  
  // * Check every 30 seconds
  setInterval(monitorCompletedDownloads, 30000);
  
  // * Initial check
  monitorCompletedDownloads();
}

/**
 * Test connection to Sonarr/Radarr
 */
export async function testSonarrRadarrConnection() {
  console.log(chalk.blue('🔍 Testing Sonarr/Radarr connection...'));
  
  try {
    // * Test Sonarr
    const sonarrStatus = await axios.get(`${SONARR_URL}/api/v3/system/status`, {
      headers: { 'X-Api-Key': SONARR_API_KEY }
    });
    console.log(chalk.green(`   ✅ Sonarr: ${sonarrStatus.data.appName} v${sonarrStatus.data.version}`));
    
    // * Test Radarr
    const radarrStatus = await axios.get(`${RADARR_URL}/api/v3/system/status`, {
      headers: { 'X-Api-Key': RADARR_API_KEY }
    });
    console.log(chalk.green(`   ✅ Radarr: ${radarrStatus.data.appName} v${radarrStatus.data.version}`));
    
    return true;
  } catch (error) {
    console.error(chalk.red('   ❌ Connection test failed:', error.message));
    return false;
  }
}

export default {
  startSonarrRadarrMonitor,
  monitorCompletedDownloads,
  testSonarrRadarrConnection
};






