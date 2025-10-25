/**
 * Health Check Service
 * Monitors and fixes common issues in the system
 */

import chalk from 'chalk';
import { getAllVideos, updateVideoStatus } from './database.js';

/**
 * 🛡️ HEALTH CHECK: Detect and fix stuck downloads
 * Runs automatically to prevent system issues
 */
export async function performHealthCheck() {
  console.log(chalk.blue(`\n🔍 Performing Health Check...`));
  
  const issues = [];
  
  try {
    // * Check 1: Detect stuck downloads with shared torrent hashes
    const stuckDownloads = detectStuckDownloads();
    if (stuckDownloads.length > 0) {
      issues.push({
        type: 'stuck_downloads',
        count: stuckDownloads.length,
        description: `Found ${stuckDownloads.length} stuck downloads with shared torrent hashes`
      });
      
      // * Auto-fix: Apply fallback system
      await fixStuckDownloads(stuckDownloads);
    }
    
    // * Check 2: Detect invalid season/episode combinations
    const invalidSeasons = detectInvalidSeasons();
    if (invalidSeasons.length > 0) {
      issues.push({
        type: 'invalid_seasons',
        count: invalidSeasons.length,
        description: `Found ${invalidSeasons.length} episodes with invalid season data`
      });
      
      // * Auto-fix: Mark as invalid
      await fixInvalidSeasons(invalidSeasons);
    }
    
    // * Check 3: Detect orphaned episodes (episodes without valid torrents)
    const orphanedEpisodes = detectOrphanedEpisodes();
    if (orphanedEpisodes.length > 0) {
      issues.push({
        type: 'orphaned_episodes',
        count: orphanedEpisodes.length,
        description: `Found ${orphanedEpisodes.length} orphaned episodes`
      });
    }
    
    // * Check 4: Detect duplicate episodes
    const duplicateEpisodes = detectDuplicateEpisodes();
    if (duplicateEpisodes.length > 0) {
      issues.push({
        type: 'duplicate_episodes',
        count: duplicateEpisodes.length,
        description: `Found ${duplicateEpisodes.length} duplicate episodes`
      });
    }
    
    // * Report results
    if (issues.length === 0) {
      console.log(chalk.green(`✅ Health check passed - no issues found`));
    } else {
      console.log(chalk.yellow(`⚠️  Health check found ${issues.length} issue types:`));
      issues.forEach(issue => {
        console.log(chalk.yellow(`   - ${issue.description}`));
      });
    }
    
    return {
      success: true,
      issues: issues.length,
      details: issues
    };
    
  } catch (error) {
    console.error(chalk.red(`❌ Health check failed: ${error.message}`));
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Detect stuck downloads with shared torrent hashes
 */
function detectStuckDownloads() {
  const allVideos = getAllVideos();
  const downloadingVideos = allVideos.filter(v => v.status === 'downloading');
  
  // Group by torrent hash
  const hashGroups = {};
  downloadingVideos.forEach(video => {
    if (video.torrent_hash) {
      if (!hashGroups[video.torrent_hash]) {
        hashGroups[video.torrent_hash] = [];
      }
      hashGroups[video.torrent_hash].push(video);
    }
  });
  
  // Find shared torrent hashes
  const sharedHashes = Object.entries(hashGroups).filter(([hash, videos]) => videos.length > 1);
  
  return sharedHashes.flatMap(([hash, videos]) => videos.slice(1)); // Return all except master
}

/**
 * Fix stuck downloads by applying fallback system
 */
async function fixStuckDownloads(stuckVideos) {
  console.log(chalk.cyan(`🔧 Auto-fixing ${stuckVideos.length} stuck downloads...`));
  
  // Group by torrent hash
  const hashGroups = {};
  stuckVideos.forEach(video => {
    if (!hashGroups[video.torrent_hash]) {
      hashGroups[video.torrent_hash] = [];
    }
    hashGroups[video.torrent_hash].push(video);
  });
  
  // Apply fallback system
  Object.entries(hashGroups).forEach(([hash, videos]) => {
    const allVideosWithHash = getAllVideos().filter(v => v.torrent_hash === hash);
    const masterVideo = allVideosWithHash.sort((a, b) => a.id - b.id)[0];
    
    videos.forEach(video => {
      if (video.id !== masterVideo.id) {
        updateVideoStatus(video.id, 'processing', {
          error_message: `Auto-fixed: Waiting for season pack master (ID: ${masterVideo.id}) to complete`
        });
      }
    });
  });
  
  console.log(chalk.green(`✅ Fixed ${stuckVideos.length} stuck downloads`));
}

/**
 * Detect invalid season/episode combinations
 */
function detectInvalidSeasons() {
  const allVideos = getAllVideos();
  
  return allVideos.filter(video => {
    // Check for episodes with invalid season numbers
    if (video.type === 'tv' && video.season) {
      if (video.season < 1 || video.season > 50) {
        return true;
      }
      
      // Check for episodes with invalid episode numbers
      if (video.episode && (video.episode < 1 || video.episode > 50)) {
        return true;
      }
    }
    
    return false;
  });
}

/**
 * Fix invalid seasons by marking them as invalid
 */
async function fixInvalidSeasons(invalidVideos) {
  console.log(chalk.cyan(`🔧 Auto-fixing ${invalidVideos.length} invalid season episodes...`));
  
  invalidVideos.forEach(video => {
    updateVideoStatus(video.id, 'failed', {
      error_message: `Auto-fixed: Invalid season/episode data (S${video.season}E${video.episode})`
    });
  });
  
  console.log(chalk.green(`✅ Fixed ${invalidVideos.length} invalid season episodes`));
}

/**
 * Detect orphaned episodes (episodes without valid torrents)
 */
function detectOrphanedEpisodes() {
  const allVideos = getAllVideos();
  
  return allVideos.filter(video => {
    return video.type === 'tv' && 
           video.status === 'downloading' && 
           (!video.torrent_hash || video.torrent_hash.length !== 40);
  });
}

/**
 * Detect duplicate episodes
 */
function detectDuplicateEpisodes() {
  const allVideos = getAllVideos();
  const tvEpisodes = allVideos.filter(v => v.type === 'tv');
  
  const duplicates = [];
  const seen = new Set();
  
  tvEpisodes.forEach(video => {
    const key = `${video.tmdb_id}-${video.season}-${video.episode}`;
    if (seen.has(key)) {
      duplicates.push(video);
    } else {
      seen.add(key);
    }
  });
  
  return duplicates;
}

/**
 * 🛡️ PREVENTIVE MEASURES: Validate data before adding
 */
export function validateVideoData(videoData) {
  const errors = [];
  
  // Validate title
  if (!videoData.title || typeof videoData.title !== 'string' || videoData.title.trim().length === 0) {
    errors.push('Invalid title');
  }
  
  // Validate TMDB ID
  if (!videoData.tmdb_id || typeof videoData.tmdb_id !== 'number' || videoData.tmdb_id <= 0) {
    errors.push('Invalid TMDB ID');
  }
  
  // Validate type
  if (!videoData.type || !['movie', 'tv'].includes(videoData.type)) {
    errors.push('Invalid type (must be movie or tv)');
  }
  
  // Validate TV show data
  if (videoData.type === 'tv') {
    if (!videoData.season || typeof videoData.season !== 'number' || videoData.season < 1) {
      errors.push('Invalid season number');
    }
    
    if (!videoData.episode || typeof videoData.episode !== 'number' || videoData.episode < 1) {
      errors.push('Invalid episode number');
    }
  }
  
  // Validate torrent hash
  if (videoData.torrent_hash && videoData.torrent_hash.length !== 40) {
    errors.push('Invalid torrent hash format');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * 🛡️ AUTO-CLEANUP: Clean up invalid data
 */
export async function autoCleanup() {
  console.log(chalk.blue(`\n🧹 Starting Auto-Cleanup...`));
  
  const allVideos = getAllVideos();
  let cleaned = 0;
  
  // Clean up videos with invalid torrent hashes
  const invalidHashVideos = allVideos.filter(v => 
    v.torrent_hash && v.torrent_hash.length !== 40
  );
  
  invalidHashVideos.forEach(video => {
    updateVideoStatus(video.id, 'failed', {
      error_message: 'Auto-cleanup: Invalid torrent hash format'
    });
    cleaned++;
  });
  
  // Clean up videos with invalid season/episode data
  const invalidSeasonVideos = allVideos.filter(v => 
    v.type === 'tv' && (
      !v.season || v.season < 1 || v.season > 50 ||
      !v.episode || v.episode < 1 || v.episode > 50
    )
  );
  
  invalidSeasonVideos.forEach(video => {
    updateVideoStatus(video.id, 'failed', {
      error_message: 'Auto-cleanup: Invalid season/episode data'
    });
    cleaned++;
  });
  
  console.log(chalk.green(`✅ Auto-cleanup completed: ${cleaned} items cleaned`));
  
  return cleaned;
}



