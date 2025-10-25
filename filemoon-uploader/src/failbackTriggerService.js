/**
 * Failback Trigger Service
 * Automatically triggers failback systems based on failure patterns
 */

import chalk from 'chalk';
import { getAllVideos, updateVideoStatus, addLog } from './database.js';
import { comprehensiveFailback } from './failbackService.js';

/**
 * 🛡️ AUTOMATIC FAILBACK TRIGGER: Monitor and trigger failbacks automatically
 */
export async function triggerAutomaticFailbacks() {
  console.log(chalk.blue(`\n🔍 Checking for automatic failback triggers...`));
  
  try {
    const allVideos = getAllVideos();
    let triggered = 0;
    
    // * Check for videos that need failback
    const failedVideos = allVideos.filter(v => v.status === 'failed');
    
    for (const video of failedVideos) {
      const shouldTrigger = await shouldTriggerFailback(video);
      
      if (shouldTrigger) {
        console.log(chalk.yellow(`🔄 Triggering automatic failback for video ${video.id}: ${video.title}`));
        
        try {
          const failbackType = determineFailbackType(video);
          const result = await comprehensiveFailback(video.id, failbackType, 'Automatic failback trigger');
          
          if (result.success) {
            console.log(chalk.green(`✅ Automatic failback successful for video ${video.id}`));
            triggered++;
          } else {
            console.log(chalk.yellow(`⚠️  Automatic failback partially successful for video ${video.id}`));
          }
        } catch (error) {
          console.error(chalk.red(`❌ Automatic failback failed for video ${video.id}: ${error.message}`));
        }
      }
    }
    
    if (triggered > 0) {
      console.log(chalk.green(`✅ Triggered ${triggered} automatic failbacks`));
    } else {
      console.log(chalk.gray(`   No videos need automatic failback`));
    }
    
    return {
      success: true,
      triggered
    };
    
  } catch (error) {
    console.error(chalk.red(`❌ Automatic failback trigger failed: ${error.message}`));
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Determine if failback should be triggered for a video
 */
async function shouldTriggerFailback(video) {
  // * Don't trigger if already attempted
  if (video.failback_attempted) {
    return false;
  }
  
  // * Don't trigger if too many retries
  const retryCount = video.retry_count || 0;
  if (retryCount >= 3) {
    return false;
  }
  
  // * Don't trigger if failed too recently (avoid spam)
  const failedAt = new Date(video.updated_at);
  const now = new Date();
  const timeSinceFailure = now - failedAt;
  
  if (timeSinceFailure < 5 * 60 * 1000) { // 5 minutes
    return false;
  }
  
  // * Check error patterns that suggest failback might help
  const errorMessage = video.error_message || '';
  
  // * Torrent-related errors
  if (errorMessage.includes('torrent') || 
      errorMessage.includes('download') || 
      errorMessage.includes('seedbox') ||
      errorMessage.includes('hash')) {
    return true;
  }
  
  // * Upload-related errors
  if (errorMessage.includes('upload') || 
      errorMessage.includes('ftp') || 
      errorMessage.includes('filemoon') ||
      errorMessage.includes('seekstreaming')) {
    return true;
  }
  
  // * Metadata-related errors
  if (errorMessage.includes('tmdb') || 
      errorMessage.includes('metadata') || 
      errorMessage.includes('enrich')) {
    return true;
  }
  
  // * Network-related errors
  if (errorMessage.includes('timeout') || 
      errorMessage.includes('connection') || 
      errorMessage.includes('network')) {
    return true;
  }
  
  return false;
}

/**
 * Determine the appropriate failback type based on error
 */
function determineFailbackType(video) {
  const errorMessage = video.error_message || '';
  
  // * Torrent-related errors
  if (errorMessage.includes('torrent') || 
      errorMessage.includes('download') || 
      errorMessage.includes('seedbox') ||
      errorMessage.includes('hash')) {
    return 'torrent_failed';
  }
  
  // * Upload-related errors
  if (errorMessage.includes('upload') || 
      errorMessage.includes('ftp') || 
      errorMessage.includes('filemoon') ||
      errorMessage.includes('seekstreaming')) {
    return 'upload_failed';
  }
  
  // * Metadata-related errors
  if (errorMessage.includes('tmdb') || 
      errorMessage.includes('metadata') || 
      errorMessage.includes('enrich')) {
    return 'metadata_failed';
  }
  
  // * Timeout errors
  if (errorMessage.includes('timeout')) {
    return 'download_timeout';
  }
  
  // * Default to torrent failback for unknown errors
  return 'torrent_failed';
}

/**
 * 🛡️ PATTERN-BASED FAILBACK: Trigger failbacks based on failure patterns
 */
export async function patternBasedFailback() {
  console.log(chalk.blue(`\n🔍 Running pattern-based failback analysis...`));
  
  try {
    const allVideos = getAllVideos();
    const patterns = analyzeFailurePatterns(allVideos);
    
    let triggered = 0;
    
    for (const pattern of patterns) {
      if (pattern.shouldTrigger) {
        console.log(chalk.yellow(`🔄 Pattern-based failback: ${pattern.description}`));
        
        for (const videoId of pattern.affectedVideos) {
          try {
            const result = await comprehensiveFailback(videoId, pattern.failbackType, pattern.description);
            
            if (result.success) {
              triggered++;
            }
          } catch (error) {
            console.error(chalk.red(`❌ Pattern failback failed for video ${videoId}: ${error.message}`));
          }
        }
      }
    }
    
    console.log(chalk.green(`✅ Pattern-based failback triggered ${triggered} recoveries`));
    
    return {
      success: true,
      patterns: patterns.length,
      triggered
    };
    
  } catch (error) {
    console.error(chalk.red(`❌ Pattern-based failback failed: ${error.message}`));
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Analyze failure patterns in videos
 */
function analyzeFailurePatterns(videos) {
  const patterns = [];
  
  // * Pattern 1: Multiple videos with same torrent hash failing
  const hashGroups = {};
  videos.filter(v => v.status === 'failed' && v.torrent_hash).forEach(video => {
    if (!hashGroups[video.torrent_hash]) {
      hashGroups[video.torrent_hash] = [];
    }
    hashGroups[video.torrent_hash].push(video);
  });
  
  Object.entries(hashGroups).forEach(([hash, videos]) => {
    if (videos.length > 1) {
      patterns.push({
        type: 'shared_torrent_failure',
        description: `Multiple videos with same torrent hash failing (${videos.length} videos)`,
        affectedVideos: videos.map(v => v.id),
        failbackType: 'torrent_failed',
        shouldTrigger: true
      });
    }
  });
  
  // * Pattern 2: Recent failures with similar error messages
  const recentFailures = videos.filter(v => {
    const failedAt = new Date(v.updated_at);
    const now = new Date();
    return v.status === 'failed' && (now - failedAt) < 30 * 60 * 1000; // 30 minutes
  });
  
  const errorGroups = {};
  recentFailures.forEach(video => {
    const errorKey = video.error_message || 'unknown';
    if (!errorGroups[errorKey]) {
      errorGroups[errorKey] = [];
    }
    errorGroups[errorKey].push(video);
  });
  
  Object.entries(errorGroups).forEach(([error, videos]) => {
    if (videos.length >= 2) {
      patterns.push({
        type: 'repeated_error',
        description: `Repeated error pattern: ${error} (${videos.length} videos)`,
        affectedVideos: videos.map(v => v.id),
        failbackType: determineFailbackType(videos[0]),
        shouldTrigger: true
      });
    }
  });
  
  // * Pattern 3: Videos stuck in downloading status for too long
  const stuckVideos = videos.filter(v => {
    if (v.status !== 'downloading') return false;
    
    const startedAt = new Date(v.started_at || v.updated_at);
    const now = new Date();
    const stuckTime = now - startedAt;
    
    return stuckTime > 2 * 60 * 60 * 1000; // 2 hours
  });
  
  if (stuckVideos.length > 0) {
    patterns.push({
      type: 'stuck_downloads',
      description: `Videos stuck in downloading status (${stuckVideos.length} videos)`,
      affectedVideos: stuckVideos.map(v => v.id),
      failbackType: 'download_timeout',
      shouldTrigger: true
    });
  }
  
  return patterns;
}

/**
 * 🛡️ SCHEDULED FAILBACK: Run failback checks on schedule
 */
export function startScheduledFailback() {
  console.log(chalk.blue(`🛡️ Starting scheduled failback service...`));
  
  // * Run every 15 minutes
  setInterval(async () => {
    try {
      await triggerAutomaticFailbacks();
    } catch (error) {
      console.error(chalk.red(`❌ Scheduled failback failed: ${error.message}`));
    }
  }, 15 * 60 * 1000);
  
  // * Run pattern-based failback every hour
  setInterval(async () => {
    try {
      await patternBasedFailback();
    } catch (error) {
      console.error(chalk.red(`❌ Pattern-based failback failed: ${error.message}`));
    }
  }, 60 * 60 * 1000);
  
  console.log(chalk.green(`✅ Scheduled failback service started`));
}



