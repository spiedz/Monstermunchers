/**
 * * Ghost Torrent Cleanup Service
 * * Detects and fixes episodes stuck waiting for torrents that no longer exist
 * * 
 * * This service runs periodically to identify "ghost" torrents:
 * * - Episodes in "downloading" status
 * * - Their torrent hash doesn't exist in qBittorrent
 * * - Automatically resets them to "queued" for a fresh retry
 */

import chalk from 'chalk';
import { getVideosByStatus, updateVideoStatus } from './database.js';
import { getTorrentInfo } from './qbittorrentClient.js';

// * Check for ghost torrents every 5 minutes
const CHECK_INTERVAL = 5 * 60 * 1000;

/**
 * * Checks if a torrent exists in qBittorrent
 * @param {string} torrentHash - The torrent hash to check
 * @returns {Promise<boolean>} True if torrent exists, false otherwise
 */
async function torrentExists(torrentHash) {
  try {
    await getTorrentInfo(torrentHash);
    return true;
  } catch (error) {
    if (error.message.includes('Torrent not found')) {
      return false;
    }
    // * Other errors (network, auth, etc.) - assume torrent exists to avoid false positives
    console.warn(chalk.yellow(`⚠️  Could not verify torrent ${torrentHash.substring(0, 12)}...: ${error.message}`));
    return true;
  }
}

/**
 * * Scans for and fixes ghost torrents
 * @returns {Promise<number>} Number of ghost torrents cleaned up
 */
export async function cleanupGhostTorrents() {
  try {
    console.log(chalk.cyan('\n🔍 Scanning for ghost torrents...'));
    
    // * Get all videos in "downloading" status
    const downloadingVideos = getVideosByStatus('downloading');
    
    if (downloadingVideos.length === 0) {
      console.log(chalk.gray('   No downloading videos to check'));
      return 0;
    }
    
    console.log(chalk.cyan(`   Checking ${downloadingVideos.length} downloading video(s)...`));
    
    let ghostCount = 0;
    const uniqueTorrents = new Map(); // Track unique torrent hashes to avoid duplicate checks
    
    // * Group videos by torrent hash for efficient checking
    for (const video of downloadingVideos) {
      if (!video.torrent_hash) {
        console.log(chalk.yellow(`   ⚠️  Video ${video.id} (${video.title}) has no torrent hash, resetting...`));
        resetGhostVideo(video);
        ghostCount++;
        continue;
      }
      
      if (!uniqueTorrents.has(video.torrent_hash)) {
        uniqueTorrents.set(video.torrent_hash, []);
      }
      uniqueTorrents.get(video.torrent_hash).push(video);
    }
    
    // * Check each unique torrent
    for (const [torrentHash, videos] of uniqueTorrents) {
      const exists = await torrentExists(torrentHash);
      
      if (!exists) {
        console.log(chalk.red(`   👻 Ghost torrent detected: ${torrentHash.substring(0, 12)}...`));
        console.log(chalk.red(`      Affects ${videos.length} video(s):`));
        
        // * Reset all videos using this ghost torrent
        for (const video of videos) {
          const episodeInfo = video.season && video.episode 
            ? ` S${video.season.toString().padStart(2, '0')}E${video.episode.toString().padStart(2, '0')}`
            : '';
          console.log(chalk.red(`      - ${video.title}${episodeInfo} (ID: ${video.id})`));
          
          resetGhostVideo(video);
          ghostCount++;
        }
        
        // * Only clean up season pack cache if ALL episodes are completed or failed
        try {
          const { getAllVideos } = await import('./database.js');
          const allVideos = getAllVideos();
          
          // * Check if there are any episodes from this torrent that are still processing
          const stillProcessing = allVideos.filter(v => 
            v.torrent_hash === torrentHash && 
            (v.status === 'downloading' || v.status === 'uploading' || v.status === 'queued')
          );
          
          if (stillProcessing.length === 0) {
            // * All episodes are completed/failed, safe to clean up
            const { deleteSeasonPackFolder } = await import('./seasonPackCache.js');
            await deleteSeasonPackFolder(torrentHash);
            console.log(chalk.green(`      ✅ Cleaned up season pack cache for ${torrentHash.substring(0, 12)}...`));
          } else {
            console.log(chalk.yellow(`      ⚠️  Keeping season pack folder - ${stillProcessing.length} episodes still processing`));
          }
        } catch (error) {
          // * Season pack cache not available or already cleaned up
          console.log(chalk.gray(`      ℹ️  No season pack cache to clean`));
        }
      }
    }
    
    if (ghostCount > 0) {
      console.log(chalk.green(`\n✅ Ghost torrent cleanup complete: ${ghostCount} video(s) reset to queue`));
    } else {
      console.log(chalk.green('   ✅ No ghost torrents found'));
    }
    
    return ghostCount;
    
  } catch (error) {
    console.error(chalk.red('❌ Ghost torrent cleanup failed:'), error.message);
    return 0;
  }
}

/**
 * * Resets a ghost video back to queued status
 * @param {object} video - The video object to reset
 */
function resetGhostVideo(video) {
  // * If this is a TV episode with a file path, it was already processed by Python script
  // * Mark it as failed since the file is missing due to season pack cleanup
  if (video.type === 'tv' && video.season && video.episode) {
    updateVideoStatus(video.id, 'failed', {
      error_message: 'Episode file missing - season pack folder was cleaned up before upload completed',
      file_path: null
    });
  } else {
    // * For other videos (movies, season packs), reset to queued
    updateVideoStatus(video.id, 'queued', {
      torrent_magnet: null,
      torrent_hash: null,
      download_progress: 0,
      upload_progress: 0,
      error_message: 'Torrent no longer exists on seedbox. Will retry with fresh search.',
      file_path: null
    });
  }
}

/**
 * * Starts the ghost torrent cleanup service
 */
export function startGhostTorrentCleanup() {
  console.log(chalk.cyan('🧹 Starting Ghost Torrent Cleanup Service...'));
  console.log(chalk.cyan(`   Check interval: ${CHECK_INTERVAL / 1000 / 60} minutes`));
  
  // * Run immediately on start
  setTimeout(() => {
    cleanupGhostTorrents();
  }, 30000); // Wait 30 seconds after service starts
  
  // * Then run periodically
  setInterval(() => {
    cleanupGhostTorrents();
  }, CHECK_INTERVAL);
  
  console.log(chalk.green('✅ Ghost Torrent Cleanup Service started'));
}




