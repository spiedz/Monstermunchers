/**
 * Retry Service
 * Automatically retries failed downloads/uploads
 */

import { getAllVideos, updateVideoStatus, canRetry, incrementRetryCount } from './database.js';
import { RETRY } from './config.js';
import chalk from 'chalk';

/**
 * Check for videos that can be retried
 */
export async function checkRetryQueue() {
  const failedVideos = getAllVideos({ status: 'failed' });
  const cutoffTime = Date.now() - (RETRY.RETRY_AFTER_MINUTES * 60 * 1000);
  
  for (const video of failedVideos) {
    // * Check if enough time has passed since last retry
    const lastRetryTime = video.last_retry_at 
      ? new Date(video.last_retry_at).getTime()
      : new Date(video.created_at).getTime();
    
    if (lastRetryTime < cutoffTime && canRetry(video)) {
      console.log(chalk.yellow(`🔄 Retrying failed video: ${video.title} (Attempt ${video.retry_count + 1}/${video.max_retries})`));
      
      try {
        incrementRetryCount(video.id);
        
        // * Reset to appropriate status based on where it failed
        // ! IMPORTANT: Don't reset upload_progress to 0 - preserve for FTP resume!
        
        if (video.file_path && video.download_progress === 1) {
          // * Failed during upload - resume upload (keep upload_progress for FTP resume)
          console.log(chalk.cyan(`   ℹ️  Failed during upload at ${(video.upload_progress * 100).toFixed(2)}% - will resume`));
          updateVideoStatus(video.id, 'uploading', {
            error_message: null
            // * Keep upload_progress - FTP resume will use this!
          });
        } else {
          // * Failed during download - restart from scratch
          console.log(chalk.cyan(`   ℹ️  Failed during download - restarting`));
          updateVideoStatus(video.id, 'queued', {
            error_message: null,
            download_progress: 0,
            upload_progress: 0
          });
        }
        
        console.log(chalk.green(`✅ Video ${video.title} added back to queue`));
      } catch (error) {
        console.error(chalk.red(`❌ Failed to retry video ${video.id}:`), error.message);
      }
    }
  }
}

/**
 * Start automatic retry checker (runs every 5 minutes)
 */
export function startRetryChecker() {
  console.log(chalk.blue('🔄 Starting automatic retry service...'));
  
  // * Check immediately
  checkRetryQueue();
  
  // * Then check every 5 minutes
  setInterval(checkRetryQueue, 5 * 60 * 1000);
}

export default {
  checkRetryQueue,
  startRetryChecker
};


