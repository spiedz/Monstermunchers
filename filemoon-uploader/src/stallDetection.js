/**
 * Stall Detection Service
 * Detects torrents that are making no progress and triggers retry with different torrent
 */

import { getVideo, updateVideoStatus, addLog } from './database.js';
import { removeTorrent, addTorrentViaRPC } from './torrentClient.js';
import { searchMovie, searchTVEpisode, selectBestTorrent } from './jackettService.js';
import { getMovieDetails } from './tmdbService.js';

// * Track progress for each video
const progressTracker = new Map();

// * Configuration
const STALL_CHECK_INTERVAL = 2 * 60 * 1000; // * 2 minutes
const STALL_CHECK_INTERVAL_SEASON_PACK = 5 * 60 * 1000; // * 5 minutes for season packs (larger files)
const MIN_PROGRESS_CHANGE = 0.01; // * Must progress at least 1% in 2 minutes
const MIN_PROGRESS_CHANGE_SEASON_PACK = 0.005; // * 0.5% for season packs (10-50GB files are slower)
const MAX_TORRENT_RETRIES = 3; // * Try up to 3 different torrents

/**
 * Track progress for a video
 */
export async function trackProgress(videoId, torrentHash, progress, seeders) {
  const now = Date.now();
  const existing = progressTracker.get(videoId);
  
  // * Check if this is a season pack (other episodes using same torrent)
  const { hasOtherVideosUsingTorrent } = await import('./database.js');
  const isSeasonPack = hasOtherVideosUsingTorrent(torrentHash, videoId);
  
  if (!existing) {
    // * First time tracking this video
    progressTracker.set(videoId, {
      videoId,
      torrentHash,
      isSeasonPack,
      progress,
      seeders,
      lastProgress: progress,
      lastUpdate: now,
      stallCheckTime: now + (isSeasonPack ? STALL_CHECK_INTERVAL_SEASON_PACK : STALL_CHECK_INTERVAL),
      torrentAttempt: 1
    });
    return { stalled: false };
  }
  
  // * Update current progress
  existing.progress = progress;
  existing.seeders = seeders;
  existing.lastUpdate = now;
  existing.isSeasonPack = isSeasonPack; // Update in case other episodes were added
  
  // * Check if it's time to check for stalls
  if (now >= existing.stallCheckTime) {
    const progressChange = progress - existing.lastProgress;
    
    // * Use different thresholds for season packs (larger files, slower downloads)
    const minProgressChange = existing.isSeasonPack ? MIN_PROGRESS_CHANGE_SEASON_PACK : MIN_PROGRESS_CHANGE;
    const checkInterval = existing.isSeasonPack ? STALL_CHECK_INTERVAL_SEASON_PACK : STALL_CHECK_INTERVAL;
    const checkMinutes = checkInterval / 60 / 1000;
    
    // * Check for stall conditions:
    // * 1. No progress in 2-5 minutes (depending on type)
    // * 2. Very low seeders (0-1)
    // * 3. Still not complete
    if (progressChange < minProgressChange && progress < 1.0) {
      console.log(`⚠️  Stall detected for video ${videoId}${existing.isSeasonPack ? ' (Season Pack)' : ''}:`);
      console.log(`   Progress change: ${(progressChange * 100).toFixed(2)}% in ${checkMinutes} minutes`);
      console.log(`   Current progress: ${(progress * 100).toFixed(1)}%`);
      console.log(`   Seeders: ${seeders}`);
      console.log(`   Torrent attempt: ${existing.torrentAttempt}/${MAX_TORRENT_RETRIES}`);
      
      // * Reset for next check
      existing.lastProgress = progress;
      existing.stallCheckTime = now + checkInterval;
      
      return {
        stalled: true,
        canRetry: existing.torrentAttempt < MAX_TORRENT_RETRIES,
        attempt: existing.torrentAttempt
      };
    }
    
    // * Making progress, reset check time and update last progress
    existing.lastProgress = progress;
    existing.stallCheckTime = now + checkInterval; // checkInterval already declared above
  }
  
  return { stalled: false };
}

/**
 * Handle stalled torrent - remove and retry with different torrent
 */
export async function handleStalledTorrent(videoId, currentHash) {
  try {
    const video = getVideo(videoId);
    const tracker = progressTracker.get(videoId);
    
    if (!tracker || tracker.torrentAttempt >= MAX_TORRENT_RETRIES) {
      console.log(`❌ Max retry attempts reached for ${video.title}`);
      
      // * Mark as failed
      updateVideoStatus(videoId, 'failed', {
        error_message: `Torrent stalled after ${MAX_TORRENT_RETRIES} attempts. No active seeders.`
      });
      
      addLog(videoId, 'ERROR', `Max retry attempts reached. Torrent consistently stalled.`);
      
      // * Clean up
      progressTracker.delete(videoId);
      
      // * Remove from seedbox
      try {
        await removeTorrent(currentHash);
        console.log(`🗑️  Removed stalled torrent: ${currentHash.slice(0, 12)}...`);
      } catch (e) {
        // * Ignore removal errors
      }
      
      return false;
    }
    
    console.log(`🔄 Retrying ${video.title} with different torrent (attempt ${tracker.torrentAttempt + 1}/${MAX_TORRENT_RETRIES})`);
    
    // * Check if other episodes are using this torrent (season packs!)
    const { hasOtherVideosUsingTorrent } = await import('./database.js');
    const othersUsingTorrent = hasOtherVideosUsingTorrent(currentHash, videoId);
    
    if (othersUsingTorrent) {
      console.log(`⚠️  Cannot remove torrent - other episodes from season pack are using it!`);
      console.log(`   This video will be marked as failed, but torrent will continue for other episodes.`);
      addLog(videoId, 'WARNING', `Torrent stalled but kept for other episodes (season pack)`);
      
      // * Mark THIS video as failed (will retry later with different torrent)
      updateVideoStatus(videoId, 'failed', {
        error_message: `Season pack download too slow. Will retry with single episode torrent.`
      });
      
      progressTracker.delete(videoId);
      return false;
    }
    
    // * Remove current stalled torrent (safe - no other videos need it)
    try {
      await removeTorrent(currentHash);
      addLog(videoId, 'INFO', `Removed stalled torrent (${tracker.torrentAttempt}/${MAX_TORRENT_RETRIES})`);
    } catch (e) {
      console.warn(`⚠️  Failed to remove torrent: ${e.message}`);
    }
    
    // * Search for alternative torrents
    console.log(`🔍 Searching for alternative torrent for: ${video.title}`);
    
    let torrents;
    
    // * Check if this is a TV show episode
    if (video.season && video.episode) {
      console.log(`📺 Searching for TV episode: S${String(video.season).padStart(2, '0')}E${String(video.episode).padStart(2, '0')}`);
      torrents = await searchTVEpisode(video.title, video.season, video.episode);
    } else {
      // * It's a movie - get year for better search results
      let year = null;
      
      // * Try to get year from TMDB
      if (video.tmdb_id) {
        try {
          const movieDetails = await getMovieDetails(video.tmdb_id);
          if (movieDetails && movieDetails.release_date) {
            year = parseInt(movieDetails.release_date.substring(0, 4));
            console.log(`📅 Got year from TMDB: ${year}`);
          }
        } catch (e) {
          console.warn(`⚠️  Could not fetch TMDB details: ${e.message}`);
        }
      }
      
      // * Fallback: Try to extract year from title (e.g., "The Batman (2022)")
      if (!year) {
        const yearMatch = video.title.match(/\((\d{4})\)|\b(19|20)\d{2}\b/);
        if (yearMatch) {
          year = parseInt(yearMatch[1] || yearMatch[0]);
          console.log(`📅 Extracted year from title: ${year}`);
        }
      }
      
      torrents = await searchMovie(video.title, year);
    }
    
    if (!torrents || torrents.length === 0) {
      const searchInfo = video.season && video.episode 
        ? ` S${String(video.season).padStart(2, '0')}E${String(video.episode).padStart(2, '0')}`
        : '';
      console.log(`❌ No alternative torrents found for ${video.title}${searchInfo}`);
      updateVideoStatus(videoId, 'failed', {
        error_message: 'No alternative torrents available'
      });
      progressTracker.delete(videoId);
      return false;
    }
    
    // * Filter out the current failed torrent hash
    const alternativeTorrents = torrents.filter(t => 
      t.infoHash && t.infoHash.toLowerCase() !== currentHash.toLowerCase()
    );
    
    if (alternativeTorrents.length === 0) {
      console.log(`❌ No different torrents available for ${video.title}`);
      updateVideoStatus(videoId, 'failed', {
        error_message: 'Only one torrent available (already tried)'
      });
      progressTracker.delete(videoId);
      return false;
    }
    
    // * Select best alternative
    const preferences = {};
    if (video.season && video.episode) {
      // * For TV shows, pass episode info for enhanced filtering
      preferences.isSearchingTVEpisode = true;
      preferences.searchTitle = video.title;
      preferences.season = video.season;
      preferences.episode = video.episode;
    } else {
      // * For movies, pass year for better matching
      const year = video.year || (video.title.match(/\((\d{4})\)/) || [])[1];
      preferences.searchTitle = year ? `${video.title} ${year}` : video.title;
    }
    const bestTorrent = selectBestTorrent(alternativeTorrents, preferences);
    console.log(`✅ Found alternative torrent:`);
    console.log(`   Seeders: ${bestTorrent.seeders}`);
    console.log(`   Size: ${(bestTorrent.size / 1024 / 1024 / 1024).toFixed(2)} GB`);
    console.log(`   Quality: ${bestTorrent.title}`);
    
    // * Add new torrent to seedbox
    let newHash;
    try {
      const magnetUrl = bestTorrent.magnetUrl || bestTorrent.link;
      
      // ! NEW: Let addTorrentViaRPC handle .torrent file download/upload automatically!
      // ! It now handles both magnet links AND Prowlarr download links properly
      console.log(`📤 Adding alternative torrent to seedbox...`);
      
      await addTorrentViaRPC(magnetUrl, 'filemoon-retry');
      
      // * Extract hash for tracking (addTorrentViaRPC will have uploaded the torrent)
      if (magnetUrl && (magnetUrl.includes('/download?') || (magnetUrl.startsWith('http') && !magnetUrl.startsWith('magnet:')))) {
        // * For Prowlarr download links, use the hash from search results
        newHash = bestTorrent.infoHash.toUpperCase();
        console.log(`✅ Alternative torrent added (Prowlarr .torrent)`);
        console.log(`   Hash: ${newHash.substring(0, 12)}...`);
      } else {
        // * For magnet links, extract hash from magnet
        const hashMatch = magnetUrl.match(/urn:btih:([A-Fa-f0-9]{32,40})/i);
        newHash = hashMatch ? hashMatch[1].toUpperCase() : bestTorrent.infoHash.toUpperCase();
        console.log(`✅ Alternative torrent added (magnet link)`);
        console.log(`   Hash: ${newHash.substring(0, 12)}...`);
      }
    
    } catch (addError) {
      console.log(`❌ Failed to add alternative torrent: ${addError.message}`);
      updateVideoStatus(videoId, 'failed', {
        error_message: `Failed to add alternative torrent: ${addError.message}`
      });
      progressTracker.delete(videoId);
      return false;
    }
    
    // * Update tracking
    tracker.torrentHash = newHash;
    tracker.torrentAttempt++;
    tracker.progress = 0;
    tracker.lastProgress = 0;
    tracker.lastUpdate = Date.now();
    tracker.stallCheckTime = Date.now() + STALL_CHECK_INTERVAL;
    
    // * Update video in database with new hash
    try {
      updateVideoStatus(videoId, 'downloading', {
        torrent_hash: newHash,
        torrent_magnet: bestTorrent.magnetUrl || bestTorrent.link, // ! Store original URL (magnet or download link)
        download_progress: 0,
        started_at: null // * Reset start time for retry
      });
      
      // * Verify update succeeded
      const updatedVideo = getVideo(videoId);
      if (updatedVideo.torrent_hash !== newHash) {
        console.error(`⚠️  Database update failed! Hash mismatch: DB=${updatedVideo.torrent_hash}, Expected=${newHash}`);
        throw new Error('Database hash update failed');
      }
      
      console.log(`✅ Database updated with new hash: ${newHash.substring(0, 12)}...`);
      
    } catch (dbError) {
      console.error(`❌ Failed to update database: ${dbError.message}`);
      updateVideoStatus(videoId, 'failed', {
        error_message: `Database update failed: ${dbError.message}`
      });
      progressTracker.delete(videoId);
      return false;
    }
    
    addLog(videoId, 'INFO', `Retrying with alternative torrent (${tracker.torrentAttempt}/${MAX_TORRENT_RETRIES}): ${bestTorrent.seeders} seeders, Hash: ${newHash.substring(0, 12)}...`);
    
    console.log(`✅ Successfully switched to alternative torrent`);
    return true;
    
  } catch (error) {
    console.error(`❌ Error handling stalled torrent:`, error);
    addLog(videoId, 'ERROR', `Stall recovery failed: ${error.message}`);
    return false;
  }
}

/**
 * Clear tracking for a video (when complete or failed)
 */
export function clearTracking(videoId) {
  progressTracker.delete(videoId);
}

/**
 * Get stall statistics
 */
export function getStallStats() {
  const stats = {
    tracked: progressTracker.size,
    videos: []
  };
  
  progressTracker.forEach((tracker, videoId) => {
    stats.videos.push({
      videoId,
      progress: (tracker.progress * 100).toFixed(1) + '%',
      seeders: tracker.seeders,
      attempt: tracker.torrentAttempt,
      nextCheckIn: Math.max(0, Math.floor((tracker.stallCheckTime - Date.now()) / 1000)) + 's'
    });
  });
  
  return stats;
}

export default {
  trackProgress,
  handleStalledTorrent,
  clearTracking,
  getStallStats
};

