/**
 * FileMoon Uploader Service
 * Main entry point
 */

import chalk from 'chalk';
import dotenv from 'dotenv';
import cron from 'node-cron';
import path from 'path';
import { startServer } from './api.js';
import { getStats, getVideosByStatus, updateVideoStatus, addLog, getVideo } from './database.js';
// ! WebTorrent removed - seedbox-only mode for DMCA safety
// import { downloadTorrent } from './torrentDownloader.js';
import { uploadToFileMoon } from './filemoonUploader.js';
import { uploadToSeekStreaming } from './seekstreamingUploader.js';
// * Sonarr/Radarr integration removed - using enhanced Jackett filtering instead
import { UPLOAD, DOWNLOAD } from './config.js';
import { validateConfig } from './config.js';
import { startRetryChecker } from './retryService.js';
import { isWithinSchedule, getScheduleStatus } from './schedulerService.js';
import { runFullCleanup } from './cleanupService.js';
import { scheduleOrphanedEpisodeCleanup } from './orphanedEpisodeCleanupService.js';
import { scheduleFilePathMonitoring } from './filePathMonitoringService.js';
// import { performHealthCheck, autoCleanup } from './healthCheckService.js';
// import { comprehensiveFailback, intelligentRetry } from './failbackService.js';
// import { startScheduledFailback } from './failbackTriggerService.js';
import { notifyDownloadStarted, notifyError, startNotificationServices } from './notificationService.js';
import { startAutoQueue } from './autoQueueService.js';
import { startTMDBAutoQueue } from './tmdbAutoQueueService.js';
import { startTMDBTVAutoQueue } from './tmdbTVAutoQueueService.js';
import { startIMDBTop250Service } from './imdbTop250Service.js';
import { startIntelligentRetryService } from './intelligentRetryService.js';
import { startEmbedRefreshService } from './embedRefreshService.js';
// import { startAutoQueueManager } from './autoQueueManager.js'; // ! Temporarily disabled
import { downloadViaSeedbox, isSeedboxEnabled } from './seedboxDownloader.js';
import { initScheduledTasks } from './scheduledCleanup.js';
import { startGhostTorrentCleanup } from './ghostTorrentCleanup.js';

dotenv.config();

// * Track videos currently being processed to prevent duplicates
const activeUploads = new Set();
const activeDownloads = new Set();
const activeSeasonPacks = new Set(); // * Track season packs being processed concurrently
// * Track torrent hashes currently being downloaded to prevent downloading the same torrent multiple times
const activeTorrentHashes = new Set();
// * Track movie titles currently being processed to prevent duplicate searches for the same movie
const activeMovieTitles = new Set();

console.log(chalk.cyan.bold(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🎬  FileMoon Uploader Service                         ║
║   📦  Automated Torrent → FileMoon Pipeline             ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
`));

// * Check configuration
function checkConfig() {
  const validation = validateConfig();
  
  if (!validation.valid) {
    console.error(chalk.red.bold('❌ Missing required configuration:'));
    validation.errors.forEach(error => {
      console.error(chalk.red(`   - ${error}`));
    });
    console.error(chalk.yellow('\n⚠️  Please configure your .env file'));
    console.error(chalk.cyan('\n📝 Get your FileMoon credentials from:'));
    console.error(chalk.cyan('   https://filemoon.sx/account'));
    process.exit(1);
  }
  
  console.log(chalk.green('✅ Configuration validated'));
}

// * Upload to configured provider (SeekStreaming or FileMoon)
async function uploadVideo(videoId, filePath, title) {
  // * 🔄 CRITICAL FIX: For delegated episodes, refresh video data to get updated file paths
  // * This fixes the issue where delegated episodes have stale file_path data
  if (!filePath || filePath === 'UNDEFINED') {
    console.log(chalk.yellow(`🔄 Refreshing video data for upload: ${title}`));
    const freshVideo = getVideo(videoId);

    if (freshVideo && freshVideo.file_path && freshVideo.file_path !== 'UNDEFINED') {
      console.log(chalk.green(`✅ Found updated file path in database: ${freshVideo.file_path}`));
      filePath = freshVideo.file_path; // Update the filePath with fresh data
    }
  }

  // * 🛡️ ENHANCED UPLOAD VALIDATION: Comprehensive file path and existence validation
  const { validateFilePath } = await import('./episodeValidationService.js');

  const validation = validateFilePath(filePath);
  if (!validation.valid) {
    console.error(chalk.red(`❌ UPLOAD VALIDATION FAILED: Cannot upload ${title}`));
    console.error(chalk.red(`   Reason: ${validation.error}`));
    console.error(chalk.red(`   File Path: ${filePath || 'undefined'}`));
    
    let errorMessage = 'Cannot upload - file path validation failed';
    if (validation.reason === 'episode_created_before_season_pack') {
      errorMessage = 'Cannot upload - file path is undefined (episode created before season pack download)';
    } else if (validation.reason === 'file_not_found') {
      errorMessage = `Cannot upload - file not found: ${validation.error}`;
    } else if (validation.reason === 'empty_file') {
      errorMessage = 'Cannot upload - file exists but is empty';
    }
    
    updateVideoStatus(videoId, 'failed', {
      error_message: errorMessage
    });
    
    throw new Error(`Upload validation failed: ${validation.error}`);
  }
  
  console.log(chalk.green(`✅ File validation passed: ${path.basename(filePath)} (${(validation.size / 1024 / 1024 / 1024).toFixed(2)} GB)`));
  
  const provider = UPLOAD.PROVIDER;
  const uploadMethod = process.env.SEEKSTREAMING_UPLOAD_METHOD || 'ftp'; // * 'ftp' or 'tus'
  
  try {
    if (provider === 'seekstreaming') {
      if (uploadMethod === 'tus') {
        console.log(chalk.cyan(`🚀 Uploading to SeekStreaming (SEEKSTREAMING-COMPLIANT TUS): ${title}`));
        // * Import SeekStreaming-compliant TUS uploader dynamically
        const { uploadToSeekStreamingCompliant } = await import('./seekstreaming-compliant-tus.js');
        return await uploadToSeekStreamingCompliant(videoId, filePath, title);
      } else {
        console.log(chalk.cyan(`📤 Uploading to SeekStreaming (Optimized FTP): ${title}`));
        // * Use optimized FTP uploader for better performance and error handling
        const { uploadToSeekStreamingOptimized } = await import('./optimizedFTPUploader.js');
        return await uploadToSeekStreamingOptimized(videoId, filePath, title);
      }
    } else {
      console.log(chalk.cyan(`📤 Uploading to FileMoon: ${title}`));
      return await uploadToFileMoon(videoId, filePath, title);
    }
  } catch (error) {
    console.error(chalk.red(`❌ Upload failed with ${provider} (${uploadMethod}): ${error.message}`));
    
    // * 🛡️ ENHANCED UPLOAD FAILBACK: Try multiple strategies
    try {
      // * Strategy 1: Try fallback provider
      const fallback = UPLOAD.FALLBACK_PROVIDER;
      if (fallback && fallback !== provider) {
        console.log(chalk.yellow(`⚠️  Trying fallback provider: ${fallback}`));
        
        if (fallback === 'seekstreaming') {
          return await uploadToSeekStreaming(videoId, filePath, title);
        } else {
          return await uploadToFileMoon(videoId, filePath, title);
        }
      }
      
      // * Strategy 2: Use comprehensive failback system (disabled)
      // const failbackResult = await comprehensiveFailback(videoId, 'upload_failed', error.message);
      
      // if (failbackResult.success) {
      //   console.log(chalk.green(`✅ Upload failback successful`));
      //   return failbackResult;
      // }
      
    } catch (failbackError) {
      console.error(chalk.red(`❌ Upload failback failed: ${failbackError.message}`));
    }
    
    throw error;
  }
}

// * Check for ready-to-upload videos (downloads that completed but haven't started uploading yet)
async function processUploads() {
  try {
    // * Reduce console spam - only log every 10 seconds
    const now = Date.now();
    if (!global.lastUploadCheck || (now - global.lastUploadCheck) > 10000) {
      console.log(chalk.blue('🔍 processUploads: Checking for uploads...'));
      global.lastUploadCheck = now;
    }
    const MAX_CONCURRENT_UPLOADS = 1; // * Reduced to 1 to prevent upload overload and stuck uploads
    
    // * Check how many uploads are currently active
    if (activeUploads.size >= MAX_CONCURRENT_UPLOADS) {
      // console.log(chalk.gray(`⏸️  Upload slots full (${activeUploads.size}/${MAX_CONCURRENT_UPLOADS})`));
      return; // * Wait for a slot to open up
    }
    
    // * Check videos that finished downloading (status = 'downloading' with download_progress = 1)
    const downloadedVideos = getVideosByStatus('downloading');
    
    // * Also check queued videos that are ready to upload (download_progress = 1)
    const queuedVideos = getVideosByStatus('queued');
    
    // * Combine both lists and filter out season pack entries - they should not be uploaded, only individual episodes
    const allReadyVideos = [...downloadedVideos, ...queuedVideos];
    const uploadableVideos = allReadyVideos.filter(video => 
      video.type !== 'season_pack' && 
      video.download_progress >= 1 && 
      video.file_path
    );
    
    // * Only show detailed status when logging (every 10 seconds)
    if (global.lastUploadCheck && (now - global.lastUploadCheck) < 1000) {
      console.log(chalk.gray(`   Found ${downloadedVideos.length} videos with 'downloading' status`));
      console.log(chalk.gray(`   Found ${queuedVideos.length} videos with 'queued' status`));
      console.log(chalk.gray(`   ${uploadableVideos.length} uploadable videos (${downloadedVideos.length} from downloading, ${queuedVideos.length} from queued)`));
    }
    
    for (const video of uploadableVideos) {
      // * Check if we've reached the upload limit
      if (activeUploads.size >= MAX_CONCURRENT_UPLOADS) {
        break; // * Stop processing, slots are full
      }
      
      // * Check if download is complete and upload hasn't started
      if (video.download_progress >= 1 && video.file_path && !activeUploads.has(video.id)) {
        console.log(chalk.magenta(`📤 Starting upload for completed download: ${video.title} (Slot ${activeUploads.size + 1}/${MAX_CONCURRENT_UPLOADS})`));
        
        // * Mark as actively uploading to prevent duplicates
        activeUploads.add(video.id);
        
        // * Change status to uploading before starting upload
        updateVideoStatus(video.id, 'uploading', {
          upload_progress: 0
        });
        
        (async () => {
          try {
            // * For TV episodes, include S##E## in the title
            let uploadTitle = video.title;
            if ((video.type === 'tv' || video.type === 'series') && video.season && video.episode) {
              uploadTitle = `${video.title} S${video.season.toString().padStart(2, '0')}E${video.episode.toString().padStart(2, '0')}`;
            }
            
            await uploadVideo(video.id, video.file_path, uploadTitle);
            console.log(chalk.green(`✅ Upload complete: ${video.title}`));
          } catch (error) {
            console.error(chalk.red(`❌ Upload failed for ${video.title}:`), error.message);
            // * Re-queue if file is missing
            if (error.message.includes('ENOENT') || error.message.includes('no such file')) {
              updateVideoStatus(video.id, 'failed', {
                error_message: `File not found: ${error.message}`
              });
            }
          } finally {
            // * Remove from active uploads
            activeUploads.delete(video.id);
          }
        })();
      }
    }
    
    // * ALSO check videos already in 'uploading' status that aren't actively being uploaded
    // * This handles stuck uploads or manually retried videos
    const uploadingVideos = getVideosByStatus('uploading');
    
    // * Filter out season pack entries from stuck uploads too
    const uploadableStuckVideos = uploadingVideos.filter(video => video.type !== 'season_pack');
    
    // * Only show detailed status when logging (every 10 seconds)
    if (global.lastUploadCheck && (now - global.lastUploadCheck) < 1000) {
      console.log(chalk.gray(`   Found ${uploadingVideos.length} videos with 'uploading' status`));
      console.log(chalk.gray(`   ${uploadableStuckVideos.length} uploadable from uploading status`));
    }
    
    for (const video of uploadableStuckVideos) {
      // * Check if we've reached the upload limit
      if (activeUploads.size >= MAX_CONCURRENT_UPLOADS) {
        break; // * Stop processing, slots are full
      }
      
      // * Check if upload is stuck (not in activeUploads set)
      if (video.file_path && !activeUploads.has(video.id)) {
        console.log(chalk.cyan(`🔄 Resuming stuck upload: ${video.title} (at ${(video.upload_progress * 100).toFixed(2)}%) - Slot ${activeUploads.size + 1}/${MAX_CONCURRENT_UPLOADS}`));
        
        // * Mark as actively uploading to prevent duplicates
        activeUploads.add(video.id);
        
        (async () => {
          try {
            // * For TV episodes, include S##E## in the title
            let uploadTitle = video.title;
            if ((video.type === 'tv' || video.type === 'series') && video.season && video.episode) {
              uploadTitle = `${video.title} S${video.season.toString().padStart(2, '0')}E${video.episode.toString().padStart(2, '0')}`;
            }
            
            await uploadVideo(video.id, video.file_path, uploadTitle);
            console.log(chalk.green(`✅ Upload complete: ${video.title}`));
          } catch (error) {
            console.error(chalk.red(`❌ Upload failed for ${video.title}:`), error.message);
            // * Re-queue if file is missing
            if (error.message.includes('ENOENT') || error.message.includes('no such file')) {
              updateVideoStatus(video.id, 'failed', {
                error_message: `File not found: ${error.message}`
              });
            }
          } finally {
            // * Remove from active uploads
            activeUploads.delete(video.id);
          }
        })();
      }
    }
  } catch (error) {
    console.error(chalk.red('Error processing uploads:'), error);
  }
}

// * Process season pack videos (they download and create individual episodes) - CONCURRENT VERSION
async function processSeasonPacks() {
  try {
    const seasonPackVideos = getVideosByStatus('queued').filter(v => v.type === 'season_pack');

    if (seasonPackVideos.length === 0) {
      return;
    }

    const maxConcurrentSeasonPacks = DOWNLOAD.MAX_CONCURRENT_SEASON_PACKS;
    const currentlyDownloading = getVideosByStatus('downloading').filter(v => v.type === 'season_pack');
    const availableSlots = maxConcurrentSeasonPacks - currentlyDownloading.length;

    if (availableSlots <= 0) {
      // * All season pack slots are full
      return;
    }

    const videosToProcess = seasonPackVideos.slice(0, availableSlots);

    if (videosToProcess.length > 0) {
      console.log(chalk.blue(`📦 Processing ${videosToProcess.length} season packs (${availableSlots} slots available, max: ${maxConcurrentSeasonPacks})...`));
    }

    for (const video of videosToProcess) {
      // * Skip if already being processed
      if (activeSeasonPacks.has(video.id)) {
        continue;
      }

      try {
        console.log(chalk.cyan(`📦 Starting season pack: ${video.title} (Slot ${activeSeasonPacks.size + 1}/${maxConcurrentSeasonPacks})`));

        // * Mark as actively processing to prevent duplicates
        activeSeasonPacks.add(video.id);

        // * Mark as downloading
        updateVideoStatus(video.id, 'downloading', {
          download_progress: 0
        });

        // * Process asynchronously (don't await, let them run in parallel)
        (async () => {
          try {
            console.log(chalk.cyan(`🌱 Downloading via seedbox: ${video.title}`));
            // * Process via seedbox (this will call the Python script)
            const result = await downloadViaSeedbox(video.id);

            if (result.success) {
              console.log(chalk.green(`✅ Season pack processed: ${video.title}`));
            } else {
              console.log(chalk.red(`❌ Season pack failed: ${video.title}`));
            }

          } catch (error) {
            console.error(chalk.red(`❌ Season pack error for ${video.title}:`), error.message);
            updateVideoStatus(video.id, 'failed', {
              error_message: `Season pack processing failed: ${error.message}`
            });
          } finally {
            // * Remove from active season packs
            activeSeasonPacks.delete(video.id);
            console.log(chalk.gray(`   🔓 Released season pack slot: ${video.title}`));
          }
        })();

      } catch (error) {
        console.error(chalk.red(`❌ Failed to start season pack ${video.title}:`), error.message);
        activeSeasonPacks.delete(video.id);
      }
    }

  } catch (error) {
    console.error(chalk.red('Error processing season packs:'), error);
  }
}

// * Start auto-processing queue (runs continuously)
async function processQueue() {
  try {
    // * Check if within schedule
    if (!isWithinSchedule()) {
      console.log(chalk.yellow('⏰ Outside schedule window, skipping processing'));
      setTimeout(processQueue, 60000); // * Check again in 1 minute
      return;
    }
    
    // * 🛡️ HEALTH CHECK: Disabled for now
    // const now = new Date();
    // if (!global.lastHealthCheck || (now - global.lastHealthCheck) > 10 * 60 * 1000) {
    //   await performHealthCheck();
    //   global.lastHealthCheck = now;
    // }
    
    // * Check for videos ready to upload
    await processUploads();
    
    // * Process season packs first (they create individual episodes)
    await processSeasonPacks();
    
    const queuedVideos = getVideosByStatus('queued');
    const downloadingVideos = getVideosByStatus('downloading');
    const maxConcurrent = parseInt(process.env.MAX_CONCURRENT_DOWNLOADS) || 2;
    
    // * 🛡️ QUEUE PROTECTION: Filter out episodes without file paths and season packs
    const validQueuedVideos = queuedVideos.filter(video => {
      // * Skip season pack type videos - they are processed differently
      if (video.type === 'season_pack') {
        console.log(chalk.cyan(`📦 SEASON PACK: Skipping ${video.title} - season packs are processed by downloadViaSeedbox`));
        return false;
      }
      
      if (video.type === 'tv' && (!video.file_path || video.file_path === 'UNDEFINED')) {
        console.log(chalk.yellow(`⚠️  QUEUE PROTECTION: Skipping ${video.title} - no file path (episode created before season pack download)`));
        updateVideoStatus(video.id, 'failed', {
          error_message: 'Episode created before season pack download - file path undefined'
        });
        return false;
      }
      return true;
    });
    
    // * Check if we can start more downloads
    if (downloadingVideos.length >= maxConcurrent) {
      // * Wait for slots to open up
      setTimeout(processQueue, 5000);
      return;
    }
    
    if (validQueuedVideos.length === 0) {
      // * No videos in queue, check again in 10 seconds
      setTimeout(processQueue, 10000);
      return;
    }
    
    console.log(chalk.blue(`📋 Found ${validQueuedVideos.length} queued, ${downloadingVideos.length} downloading (max: ${maxConcurrent})`));
    
    // * Process as many videos as we have slots for
    const availableSlots = maxConcurrent - downloadingVideos.length;
    const videosToProcess = validQueuedVideos.slice(0, availableSlots);
    
    console.log(chalk.gray(`   📊 Available slots: ${availableSlots}, Videos to process: ${videosToProcess.length}`));
    console.log(chalk.gray(`   🔒 Active downloads: ${Array.from(activeDownloads).join(', ')}`));
    console.log(chalk.gray(`   🔒 Active titles: ${Array.from(activeMovieTitles).join(', ')}`));
    console.log(chalk.gray(`   🔒 Active hashes: ${Array.from(activeTorrentHashes).map(h => h.substring(0, 8)).join(', ')}`));
    
    for (const video of videosToProcess) {
      // * Skip if already being processed
      if (activeDownloads.has(video.id)) {
        console.log(chalk.yellow(`⏭️  Skipping ${video.title} (ID: ${video.id}) - already in activeDownloads set`));
        continue;
      }
      
      // * Create unique identifier for TV shows (title + season + episode) or movies (just title)
      let uniqueKey;
      if ((video.type === 'tv' || video.type === 'series') && video.season && video.episode) {
        // * For TV shows, include season and episode in the key
        uniqueKey = `${video.title.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim()} s${video.season.toString().padStart(2, '0')}e${video.episode.toString().padStart(2, '0')}`;
      } else {
        // * For movies, just use normalized title
        uniqueKey = video.title.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
      }
      
      // * Skip if this movie/episode is already being processed
      if (activeMovieTitles.has(uniqueKey)) {
        console.log(chalk.yellow(`⏭️  Skipping ${video.title} - already processing`));
        continue;
      }
      
      // * NOTE: We do NOT skip based on torrent hash anymore!
      // * Season packs share the same hash across multiple episodes
      // * The addTorrentToSeedbox function handles duplicate detection
      // * This allows multiple episodes to process from the same torrent simultaneously
      
      console.log(chalk.yellow(`🎬 Starting: ${video.title} (Priority: ${video.priority || 0})`));
      
      // * Mark as actively downloading to prevent duplicates
      activeDownloads.add(video.id);
      activeMovieTitles.add(uniqueKey);
      console.log(chalk.gray(`   🔒 Locked: "${uniqueKey}"`));
      
      // * Update database status to 'downloading' immediately so queue.html shows it
      updateVideoStatus(video.id, 'downloading', {
        download_progress: 0
      });
      
      // * Send notification (disabled to avoid rate limits - use daily summary instead)
      // notifyDownloadStarted(video);
      
      // * Process asynchronously (don't await, let them run in parallel)
      (async () => {
        try {
          let filePath;
          
          // * Seedbox ONLY - VPS never torrents (DMCA safety)
          if (!isSeedboxEnabled()) {
            throw new Error('Seedbox is disabled! VPS torrenting not allowed for DMCA safety.');
          }
          
          console.log(chalk.cyan(`🌱 Using seedbox for: ${video.title}`));
          const result = await downloadViaSeedbox(video.id);
          filePath = result.filePath;
          
          // * Update hash tracking if hash was discovered during download
          const updatedVideo = getVideo(video.id);
          if (updatedVideo && updatedVideo.torrent_hash && !video.torrent_hash) {
            activeTorrentHashes.add(updatedVideo.torrent_hash);
            video.torrent_hash = updatedVideo.torrent_hash; // * Update for cleanup in finally block
            console.log(chalk.gray(`   🔒 Locked discovered hash: ${updatedVideo.torrent_hash.substring(0, 12)}...`));
          }
          
          // * Mark as actively uploading to prevent duplicates
          activeUploads.add(video.id);
          
          // * Change status to uploading BEFORE starting upload (prevents processUploads interference)
          updateVideoStatus(video.id, 'uploading', {
            upload_progress: 0
          });
          
          // * Upload to configured provider
          // * For TV episodes, include S##E## in the title
          let uploadTitle = video.title;
          if ((video.type === 'tv' || video.type === 'series') && video.season && video.episode) {
            uploadTitle = `${video.title} S${video.season.toString().padStart(2, '0')}E${video.episode.toString().padStart(2, '0')}`;
          }
          
          await uploadVideo(video.id, filePath, uploadTitle);
          
          console.log(chalk.green(`✅ Successfully processed: ${video.title}`));
          
          // * Trigger queue check immediately after completion
          setTimeout(processQueue, 1000);
        } catch (error) {
          console.error(chalk.red(`❌ Failed to process ${video.title}:`), error.message);
          
          // * 🛡️ COMPREHENSIVE FAILBACK: Try to recover from failure
          try {
            // const failbackResult = await comprehensiveFailback(video.id, 'download_failed', error.message);
            
            // if (failbackResult.success) {
            //   console.log(chalk.green(`✅ Failback successful for ${video.title}`));
            //   // * Continue processing with failback result
            //   setTimeout(processQueue, 1000);
            //   return;
            // } else {
            //   console.log(chalk.yellow(`⚠️  Failback partially successful for ${video.title}`));
            // }
          } catch (failbackError) {
            console.error(chalk.red(`❌ Failback failed for ${video.title}:`), failbackError.message);
          }
          
          // * Notify error only for critical failures (disabled to avoid rate limits)
          // notifyError(video, error);
          
          // * Trigger queue check after error too
          setTimeout(processQueue, 1000);
        } finally {
          // * Remove from active sets
          activeDownloads.delete(video.id);
          activeUploads.delete(video.id);
          
          // * Release the title/episode lock
          let uniqueKey;
          if ((video.type === 'tv' || video.type === 'series') && video.season && video.episode) {
            uniqueKey = `${video.title.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim()} s${video.season.toString().padStart(2, '0')}e${video.episode.toString().padStart(2, '0')}`;
          } else {
            uniqueKey = video.title.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
          }
          if (activeMovieTitles.has(uniqueKey)) {
            activeMovieTitles.delete(uniqueKey);
            console.log(chalk.gray(`   🔓 Released: "${uniqueKey}"`));
          }
          
          // * Release the torrent hash lock
          if (video.torrent_hash && activeTorrentHashes.has(video.torrent_hash)) {
            activeTorrentHashes.delete(video.torrent_hash);
            console.log(chalk.gray(`   🔓 Released hash: ${video.torrent_hash.substring(0, 12)}...`));
          }
        }
      })();
    }
    
    // * Check queue again soon
    setTimeout(processQueue, 5000);
  } catch (error) {
    console.error(chalk.red('Error processing queue:'), error);
    setTimeout(processQueue, 30000); // * Retry after 30s
  }
}

// * Display statistics
function displayStats() {
  const stats = getStats();
  
  console.log(chalk.cyan.bold('\n📊 Current Statistics:'));
  console.log(chalk.white(`   Total Videos: ${stats.total}`));
  console.log(chalk.yellow(`   ⏳ Queued: ${stats.queued}`));
  console.log(chalk.blue(`   ⬇️  Downloading: ${stats.downloading}`));
  console.log(chalk.magenta(`   ⬆️  Uploading: ${stats.uploading}`));
  console.log(chalk.green(`   ✅ Completed: ${stats.completed}`));
  console.log(chalk.red(`   ❌ Failed: ${stats.failed}`));
  console.log(chalk.gray(`   ⏸️  Paused: ${stats.paused}`));
  console.log('');
  console.log(chalk.cyan(`⏰ Schedule: ${getScheduleStatus()}`));
  console.log('');
}

// ! Resume function disabled - seedbox-only mode (no local downloads to resume)
// * Old downloads are no longer compatible since we removed WebTorrent
async function resumeIncompleteDownloads() {
  console.log(chalk.blue('🔄 Checking for old incomplete downloads...'));
  
  try {
    const downloadingVideos = getVideosByStatus('downloading');
    
    for (const video of downloadingVideos) {
      if (video.download_progress < 1) {
        // * Old incomplete download from before seedbox migration
        console.log(chalk.yellow(`⚠️  Found old incomplete download: ${video.title} - resetting to queued`));
        updateVideoStatus(video.id, 'queued');
        addLog(video.id, 'RESET', 'Reset to queued after migration to seedbox-only mode');
      } else if (video.download_progress >= 1 && video.file_path) {
        // * Download complete, just needs upload
        console.log(chalk.yellow(`📤 Found completed download awaiting upload: ${video.title}`));
      }
    }
  } catch (error) {
    console.error(chalk.red('Error checking downloads:'), error);
  }
}

// * Main initialization
async function main() {
  try {
    checkConfig();
    
    // * Display stats
    displayStats();
    
    // * Start API server (includes public streaming endpoints)
    startServer();
    
    // * Start public streaming API server (port 3002)
    const { startPublicAPI } = await import('./public-api.js');
    startPublicAPI();
    
    // * Resume any incomplete downloads
    setTimeout(resumeIncompleteDownloads, 3000); // * Resume after 3 seconds
    
    // * Start auto-processing
    console.log(chalk.blue('🔄 Starting auto-processing queue...'));
    setTimeout(processQueue, 5000); // * Start after 5 seconds
    
    // * Start retry checker
    startRetryChecker();
    
    // * Start auto-queue service (legacy - for series from auto-queue.txt)
    // startAutoQueue(); // DISABLED - Manual queue management only
    
    // * Start TMDB auto-queue service (automatically discovers popular/trending movies)
    // startTMDBAutoQueue(); // DISABLED - Manual queue management only
    
    // * Start TMDB TV auto-queue service (automatically discovers popular/trending TV shows)
    // startTMDBTVAutoQueue(); // DISABLED - Manual queue management only
    
    // * Start IMDB Top 250 service (queues classic high-quality movies)
    // startIMDBTop250Service(); // DISABLED - Causes Prowlarr overload with rare/old films
    
    // * Start Intelligent Retry service (auto-retries failed videos with better torrents)
    startIntelligentRetryService();
    
    // ! Autonomous queue manager temporarily disabled (enable after seedbox testing)
    // startAutoQueueManager();
    
    // * Start embed refresh service (background job to update file codes)
    startEmbedRefreshService();
    
    // * Start ghost torrent cleanup service (detects and fixes stuck downloads)
    startGhostTorrentCleanup();
    
    // * 🛡️ Start orphaned episode cleanup service (prevents file path issues)
    scheduleOrphanedEpisodeCleanup();
    
    // * 🔍 Start file path monitoring service (comprehensive monitoring and alerting)
    scheduleFilePathMonitoring();
    
    // * Initialize scheduled maintenance tasks (backups, orphan cleanup)
    initScheduledTasks();
    
    // * Start notification services (daily summary, alerts)
    await startNotificationServices();
    
    // * 🛡️ Start scheduled failback service (disabled)
    // startScheduledFailback();
    
    // * Schedule cleanup (runs daily at 3 AM)
    cron.schedule('0 3 * * *', () => {
      console.log(chalk.blue('🧹 Running scheduled cleanup...'));
      runFullCleanup();
    });
    
    // * Display stats periodically
    setInterval(displayStats, 60000); // * Every minute
    
    // * Enhanced Jackett TV filtering now handles all searches
    console.log(chalk.green('✅ Enhanced TV episode filtering enabled (Sonarr-quality filtering via Jackett)'));
    
    console.log(chalk.green.bold('\n✅ Service started successfully!'));
    
  } catch (error) {
    console.error(chalk.red.bold('❌ Failed to start service:'), error);
    process.exit(1);
  }
}

// * Handle graceful shutdown
process.on('SIGINT', () => {
  console.log(chalk.yellow('\n⚠️  Shutting down gracefully...'));
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log(chalk.yellow('\n⚠️  Shutting down gracefully...'));
  process.exit(0);
});

// * Start the service
main();

