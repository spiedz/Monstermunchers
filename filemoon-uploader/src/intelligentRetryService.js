/**
 * Intelligent Failed Video Retry Service
 * Automatically retries failed videos with better torrents and blacklisting
 */

import chalk from 'chalk';
import { getVideosByStatus, updateVideoStatus, addLog, getVideo } from './database.js';

const RETRY_INTERVAL = 60 * 60 * 1000; // * Check every 60 minutes
const MIN_RETRY_DELAY = 3 * 60 * 60 * 1000; // * Wait at least 3 hours before retrying
const MAX_AUTO_RETRIES = 2; // * Auto-retry failed videos up to 2 times

// * Blacklist patterns for torrents that should never be retried
const BLACKLIST_PATTERNS = [
  /no\s*peers/i,
  /no\s*seeders/i,
  /tracker\s*error/i,
  /not\s*found/i,
  /deleted/i,
  /copyright/i
];

/**
 * Check if error is retryable
 */
function isRetryable(errorMessage) {
  if (!errorMessage) return true; // * No error message = retry
  
  // * Check blacklist patterns
  for (const pattern of BLACKLIST_PATTERNS) {
    if (pattern.test(errorMessage)) {
      console.log(chalk.gray(`   🚫 Not retryable: ${errorMessage}`));
      return false;
    }
  }
  
  return true;
}

/**
 * Calculate retry priority (higher = more important to retry)
 */
function calculateRetryPriority(video) {
  let priority = 10; // * Base priority
  
  // * Higher priority for high-rated movies
  if (video.vote_average && video.vote_average >= 8.0) {
    priority += 20;
  } else if (video.vote_average && video.vote_average >= 7.0) {
    priority += 10;
  }
  
  // * Higher priority for popular movies (vote count)
  if (video.vote_count && video.vote_count >= 5000) {
    priority += 15;
  } else if (video.vote_count && video.vote_count >= 1000) {
    priority += 10;
  }
  
  // * Higher priority for recent movies
  if (video.release_date) {
    const year = parseInt(video.release_date.substring(0, 4));
    const currentYear = new Date().getFullYear();
    if (year >= currentYear - 2) {
      priority += 15; // * Very recent
    } else if (year >= currentYear - 5) {
      priority += 10; // * Recent
    } else if (year >= 2010) {
      priority += 5; // * Modern
    }
  }
  
  // * Lower priority if already retried multiple times
  if (video.retry_count) {
    priority -= video.retry_count * 5;
  }
  
  return Math.max(1, priority); // * Minimum priority of 1
}

/**
 * Process failed videos for intelligent retry
 */
export async function processFailedVideos() {
  try {
    console.log(chalk.blue('🔄 Intelligent Retry: Checking failed videos...'));
    
    const failedVideos = getVideosByStatus('failed');
    
    if (failedVideos.length === 0) {
      console.log(chalk.gray('   ✅ No failed videos to retry'));
      return { retried: 0, skipped: 0, blacklisted: 0 };
    }
    
    console.log(chalk.gray(`   📊 Found ${failedVideos.length} failed videos`));
    
    const stats = {
      retried: 0,
      skipped: 0,
      blacklisted: 0
    };
    
    const now = Date.now();
    
    for (const video of failedVideos) {
      try {
        // * Check if enough time has passed since last update
        const lastUpdate = new Date(video.updated_at).getTime();
        const timeSinceUpdate = now - lastUpdate;
        
        if (timeSinceUpdate < MIN_RETRY_DELAY) {
          // * Too soon to retry
          continue;
        }
        
        // * Check if already retried too many times
        const retryCount = video.retry_count || 0;
        if (retryCount >= MAX_AUTO_RETRIES) {
          stats.skipped++;
          continue;
        }
        
        // * Check if error is retryable
        if (!isRetryable(video.error_message)) {
          stats.blacklisted++;
          // * Mark as permanently failed
          addLog(video.id, 'BLACKLIST', `Not retryable: ${video.error_message}`);
          continue;
        }
        
        // * Calculate retry priority
        const priority = calculateRetryPriority(video);
        
        console.log(chalk.blue(`   🔄 Retrying: ${video.title}`));
        console.log(chalk.gray(`      Previous error: ${video.error_message || 'Unknown'}`));
        console.log(chalk.gray(`      Retry count: ${retryCount + 1}/${MAX_AUTO_RETRIES}`));
        console.log(chalk.gray(`      Priority: ${priority}`));
        
        // * Reset to queued with updated priority
        updateVideoStatus(video.id, 'queued', {
          priority: priority,
          error_message: null,
          torrent_hash: null,
          torrent_magnet: null,
          retry_count: retryCount + 1,
          download_progress: 0,
          upload_progress: 0
        });
        
        addLog(video.id, 'INTELLIGENT_RETRY', `Auto-retry #${retryCount + 1} with priority ${priority}`);
        
        stats.retried++;
        
        // * Limit retries per run to avoid overwhelming the system
        if (stats.retried >= 20) {
          console.log(chalk.yellow(`   ⚠️  Reached retry limit for this run (20)`));
          break;
        }
        
      } catch (error) {
        console.error(chalk.red(`   ❌ Error processing ${video.title}:`, error.message));
      }
    }
    
    if (stats.retried > 0 || stats.blacklisted > 0) {
      console.log(chalk.green(`✅ Intelligent Retry: ${stats.retried} retried, ${stats.blacklisted} blacklisted, ${stats.skipped} skipped`));
    }
    
    return stats;
    
  } catch (error) {
    console.error(chalk.red('❌ Intelligent Retry error:', error.message));
    return { retried: 0, skipped: 0, blacklisted: 0 };
  }
}

/**
 * Start intelligent retry service
 */
export function startIntelligentRetryService() {
  const enabled = process.env.ENABLE_INTELLIGENT_RETRY !== 'false'; // * Enabled by default
  
  if (!enabled) {
    console.log(chalk.gray('🔄 Intelligent Retry service disabled'));
    return;
  }
  
  console.log(chalk.blue('🔄 Starting Intelligent Retry service...'));
  console.log(chalk.gray(`   Check interval: ${RETRY_INTERVAL / 1000 / 60} minutes`));
  console.log(chalk.gray(`   Min retry delay: ${MIN_RETRY_DELAY / 1000 / 60 / 60} hours`));
  console.log(chalk.gray(`   Max auto retries: ${MAX_AUTO_RETRIES}`));
  
  // * Run immediately on startup (after 10 minutes)
  setTimeout(async () => {
    console.log(chalk.blue('🔄 Intelligent Retry: Running initial check...'));
    try {
      await processFailedVideos();
    } catch (error) {
      console.error(chalk.red('🔄 Intelligent Retry error on startup:', error.message));
    }
  }, 10 * 60 * 1000); // * Wait 10 minutes
  
  // * Then check every hour
  setInterval(async () => {
    console.log(chalk.blue('🔄 Intelligent Retry: Running scheduled check...'));
    try {
      await processFailedVideos();
    } catch (error) {
      console.error(chalk.red('🔄 Intelligent Retry interval error:', error.message));
    }
  }, RETRY_INTERVAL);
  
  console.log(chalk.green('✅ Intelligent Retry service started'));
}

export default {
  processFailedVideos,
  startIntelligentRetryService,
  isRetryable,
  calculateRetryPriority
};

