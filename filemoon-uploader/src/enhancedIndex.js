/**
 * 🚀 Enhanced FileMoon Uploader Service
 *
 * Main entry point with all new improvements integrated:
 * - Direct seedbox → SeekStreaming uploads
 * - Enhanced auto-cleanup and monitoring
 * - Persistent locking system
 * - Smart queue prioritization
 * - Real-time alerts and recovery
 */

import chalk from 'chalk';
import dotenv from 'dotenv';
import cron from 'node-cron';
import path from 'path';
import express from 'express';
import cors from 'cors';

// Core services
import { startServer } from './api.js';
import { getStats, getVideosByStatus, updateVideoStatus, addLog, getVideo } from './database.js';
import { uploadToSeekStreaming } from './seekstreamingUploader.js';
import { UPLOAD, DOWNLOAD } from './config.js';
import { validateConfig } from './config.js';
import { startRetryChecker } from './retryService.js';
import { isWithinSchedule, getScheduleStatus } from './schedulerService.js';
import { startNotificationServices } from './notificationService.js';
import { startAutoQueue } from './autoQueueService.js';
import { startTMDBAutoQueue } from './tmdbAutoQueueService.js';
import { startTMDBTVAutoQueue } from './tmdbTVAutoQueueService.js';
import { startIMDBTop250Service } from './imdbTop250Service.js';
import { startEmbedRefreshService } from './embedRefreshService.js';
import { downloadViaSeedbox, isSeedboxEnabled } from './seedboxDownloader.js';
import { initScheduledTasks } from './scheduledCleanup.js';
import { startGhostTorrentCleanup } from './ghostTorrentCleanup.js';

// Enhanced services - try to import, fallback if not available
let EnhancedSystemIntegration = null;
let EnhancedCleanupService = null;
let PersistentLockService = null;
let EnhancedMonitoringService = null;

try {
  EnhancedSystemIntegration = (await import('./enhancedSystemIntegration.js')).default;
} catch (error) {
  console.warn(chalk.yellow('⚠️  EnhancedSystemIntegration not available:', error.message));
}

try {
  EnhancedCleanupService = (await import('./enhancedCleanupService.js')).default;
} catch (error) {
  console.warn(chalk.yellow('⚠️  EnhancedCleanupService not available:', error.message));
}

try {
  PersistentLockService = (await import('./persistentLockService.js')).default;
} catch (error) {
  console.warn(chalk.yellow('⚠️  PersistentLockService not available:', error.message));
}

try {
  EnhancedMonitoringService = (await import('./enhancedMonitoringService.js')).default;
} catch (error) {
  console.warn(chalk.yellow('⚠️  EnhancedMonitoringService not available:', error.message));
}

dotenv.config();

// Enhanced system instance
let enhancedSystem = null;

// Legacy compatibility - keep existing in-memory sets for backward compatibility
const activeUploads = new Set();
const activeDownloads = new Set();
const activeSeasonPacks = new Set();
const activeTorrentHashes = new Set();
const activeMovieTitles = new Set();

console.log(chalk.cyan.bold(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║   🎬  Enhanced FileMoon Uploader Service               ║
║   📦  v2.0 - Next Generation Processing Pipeline        ║
║   🚀  Direct Seedbox Uploads • Smart Queues            ║
║   🔒  Persistent Locks • Real-time Monitoring           ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
`));

async function startEnhancedServices() {
  console.log(chalk.blue.bold('🚀 Initializing Enhanced Services...'));

  // Initialize enhanced services individually with fallback
  const services = {};

  try {
    if (EnhancedCleanupService) {
      services.cleanup = new EnhancedCleanupService();
      services.cleanup.initialize();
      services.cleanup.startAutomatedCleanup();
      console.log(chalk.green('   ✓ Enhanced Cleanup Service'));
    }
  } catch (error) {
    console.warn(chalk.yellow(`   ⚠️  Enhanced Cleanup Service failed: ${error.message}`));
  }

  try {
    if (PersistentLockService) {
      services.locks = new PersistentLockService();
      services.locks.initialize();
      console.log(chalk.green('   ✓ Persistent Lock Service'));
    }
  } catch (error) {
    console.warn(chalk.yellow(`   ⚠️  Persistent Lock Service failed: ${error.message}`));
  }

  try {
    if (EnhancedMonitoringService) {
      services.monitoring = new EnhancedMonitoringService();
      services.monitoring.initialize();
      services.monitoring.startMonitoring();
      console.log(chalk.green('   ✓ Enhanced Monitoring Service'));
    }
  } catch (error) {
    console.warn(chalk.yellow(`   ⚠️  Enhanced Monitoring Service failed: ${error.message}`));
  }

  try {
    if (EnhancedSystemIntegration && Object.keys(services).length > 0) {
      enhancedSystem = new EnhancedSystemIntegration();
      await enhancedSystem.initialize();
      console.log(chalk.green('   ✓ Enhanced System Integration'));
    }
  } catch (error) {
    console.warn(chalk.yellow(`   ⚠️  Enhanced System Integration failed: ${error.message}`));
  }

  console.log(chalk.green.bold(`✅ ${Object.keys(services).length} Enhanced Services Started!`));

  // Make services available globally
  global.enhancedServices = services;
  if (enhancedSystem) {
    global.enhancedSystem = enhancedSystem;
  }

  return services;
}

async function main() {
  console.log(chalk.blue('🔧 Validating configuration...'));

  // More permissive validation for enhanced deployment
  const validation = validateConfig();
  if (!validation.isValid) {
    console.warn(chalk.yellow('⚠️  Configuration warnings:'));
    validation.errors.forEach(error => console.warn(chalk.yellow(`   • ${error}`)));

    // Only exit on critical errors
    const criticalErrors = validation.errors.filter(error =>
      error.includes('Database') || error.includes('API')
    );

    if (criticalErrors.length > 0) {
      console.error(chalk.red('❌ Critical configuration errors:'));
      criticalErrors.forEach(error => console.error(chalk.red(`   • ${error}`)));
      process.exit(1);
    }

    console.log(chalk.yellow('⚠️  Continuing with warnings...'));
  }

  console.log(chalk.green('✅ Configuration validated (with warnings)'));

  // Initialize enhanced services first
  await startEnhancedServices();

  // Start notification services
  try {
    startNotificationServices();
    console.log(chalk.green('📢 Notification services started'));
  } catch (error) {
    console.warn(chalk.yellow('⚠️  Warning: Failed to start notification services:'), error.message);
  }

  // Start API servers
  try {
    await startServer();
    console.log(chalk.green('🌐 FileMoon Uploader API running on port 3001'));
    console.log(chalk.green('📊 Dashboard: http://0.0.0.0:3001'));
    console.log(chalk.green('📊 Health check: http://0.0.0.0:3001/health'));

    // Public streaming API
    const publicApp = express();
    publicApp.use(cors());
    publicApp.use(express.json());

    // Public movie endpoint
    publicApp.get('/movie/:tmdbId', (req, res) => {
      try {
        const video = getVideo(req.params.tmdbId, 'movie');
        if (video && video.filemoon_embed_url) {
          res.json({
            success: true,
            embed_url: video.filemoon_embed_url,
            stream_url: video.filemoon_stream_url,
            title: video.title,
            year: video.year
          });
        } else {
          res.status(404).json({ success: false, error: 'Video not found' });
        }
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // Public TV endpoint
    publicApp.get('/tv/:tmdbId/:season/:episode', (req, res) => {
      try {
        const video = getVideo(req.params.tmdbId, 'tv', req.params.season, req.params.episode);
        if (video && video.filemoon_embed_url) {
          res.json({
            success: true,
            embed_url: video.filemoon_embed_url,
            stream_url: video.filemoon_stream_url,
            title: video.title,
            season: video.season,
            episode: video.episode
          });
        } else {
          res.status(404).json({ success: false, error: 'Episode not found' });
        }
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    publicApp.listen(3002, '0.0.0.0', () => {
      console.log(chalk.green('🌐 Public Streaming API running on port 3002'));
      console.log(chalk.green('📺 Movie endpoint: http://0.0.0.0:3002/movie/{id}'));
      console.log(chalk.green('📺 TV endpoint: http://0.0.0.0:3002/tv/{id}/{season}/{episode}'));
      console.log(chalk.green('🔓 Authentication: DISABLED (public access)'));
      console.log(chalk.green('🌍 CORS: ENABLED (all origins)'));
    });

  } catch (error) {
    console.error(chalk.red('❌ Failed to start API servers:'), error.message);
    process.exit(1);
  }

  console.log(chalk.blue('🔄 Starting enhanced auto-processing queue...'));
  startEnhancedAutoProcessing();

  console.log(chalk.blue('🔄 Starting automatic retry service...'));
  startRetryChecker();

  console.log(chalk.blue('🔄 Starting enhanced cleanup services...'));
  initScheduledTasks();
  startGhostTorrentCleanup();

  console.log(chalk.blue('🔄 Starting SeekStreaming embed refresh service...'));
  startEmbedRefreshService();

  console.log(chalk.blue('🔄 Starting autonomous content discovery...'));

  // Auto-queue services
  try {
    startAutoQueue();
    startTMDBAutoQueue();
    startTMDBTVAutoQueue();
    startIMDBTop250Service();
    console.log(chalk.green('🤖 Autonomous content discovery started'));
  } catch (error) {
    console.warn(chalk.yellow('⚠️  Warning: Failed to start some auto-queue services:'), error.message);
  }

  // Enhanced schedule monitoring
  const scheduleStatus = getScheduleStatus();
  if (scheduleStatus.enabled) {
    console.log(chalk.blue(`⏰ Schedule: Active (${scheduleStatus.description})`));
  } else {
    console.log(chalk.blue('⏰ Schedule: Disabled - downloads run 24/7'));
  }

  // Initialize enhanced scheduled maintenance
  try {
    cron.schedule('0 */2 * * *', async () => {
      if (enhancedSystem) {
        console.log(chalk.blue('🧹 Running enhanced scheduled cleanup...'));
        await enhancedSystem.triggerManualCleanup('normal');
      }
    });

    cron.schedule('0 3 * * *', async () => {
      if (enhancedSystem) {
        console.log(chalk.blue('🔍 Running deep system health check...'));
        await enhancedSystem.triggerHealthCheck();
      }
    });

    console.log(chalk.green('📅 Enhanced scheduled tasks initialized'));

  } catch (error) {
    console.warn(chalk.yellow('⚠️  Warning: Failed to initialize enhanced scheduled tasks:'), error.message);
  }

  // Graceful shutdown handling
  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);

  // Enhanced system status
  console.log(chalk.green.bold('✅ Enhanced FileMoon Uploader Service started successfully!'));

  // Display system statistics
  try {
    const stats = getStats();
    console.log(chalk.blue('📊 Current Statistics:'));
    console.log(chalk.white(`   Total Videos: ${stats.total}`));
    console.log(chalk.white(`   ⏳ Queued: ${stats.queued}`));
    console.log(chalk.white(`   ⬇️  Downloading: ${stats.downloading}`));
    console.log(chalk.white(`   ⬆️  Uploading: ${stats.uploading}`));
    console.log(chalk.white(`   ✅ Completed: ${stats.completed}`));
    console.log(chalk.white(`   ❌ Failed: ${stats.failed}`));
    console.log(chalk.white(`   ⏸️  Paused: ${stats.paused}`));

    if (enhancedSystem) {
      const enhancedStats = enhancedSystem.getSystemStats();
      console.log(chalk.green(`\\n🚀 Enhanced Features Active:`));
      console.log(chalk.white(`   System Uptime: ${Math.round(enhancedStats.uptime / 1000 / 60)} minutes`));

      if (enhancedStats.services.monitoring) {
        console.log(chalk.green(`   ✓ Real-time monitoring & alerts`));
      }
      if (enhancedStats.services.cleanup) {
        console.log(chalk.green(`   ✓ Intelligent auto-cleanup`));
      }
      if (enhancedStats.services.locks) {
        console.log(chalk.green(`   ✓ Persistent locking system`));
      }
      if (enhancedStats.services.directUpload) {
        console.log(chalk.green(`   ✓ Direct seedbox uploads`));
      }
    }

  } catch (error) {
    console.warn(chalk.yellow('⚠️  Warning: Could not display statistics:'), error.message);
  }

  console.log(chalk.green.bold('\\n🎬 Enhanced FileMoon Uploader is ready! 🚀'));
}

/**
 * Enhanced auto-processing with smart queue management
 */
function startEnhancedAutoProcessing() {
  const checkInterval = 10 * 1000; // Check every 10 seconds

  async function processQueue() {
    try {
      // Get current stats
      const stats = getStats();
      const maxConcurrent = parseInt(process.env.MAX_CONCURRENT_DOWNLOADS) || 8;

      // Check if we can process more videos
      const activeProcessing = stats.downloading + stats.uploading;

      if (activeProcessing < maxConcurrent && stats.queued > 0) {
        console.log(chalk.blue(`📋 Found ${stats.queued} queued, ${activeProcessing}/${maxConcurrent} active, videos to process: ${Math.min(maxConcurrent - activeProcessing, stats.queued)}`));
        console.log(chalk.white(`   🔒 Active downloads: ${Array.from(activeDownloads).join(', ') || 'none'}`));
        console.log(chalk.white(`   🔒 Active titles: ${Array.from(activeMovieTitles).join(', ') || 'none'}`));
        console.log(chalk.white(`   🔒 Active hashes: ${Array.from(activeTorrentHashes).join(', ') || 'none'}`));

        // Try enhanced processing first
        if (enhancedSystem) {
          try {
            const result = await enhancedSystem.processNextVideo();
            if (result.success) {
              console.log(chalk.green(`✅ Enhanced processing started for video ID: ${result.videoId}`));
              return;
            }
          } catch (error) {
            console.warn(chalk.yellow('⚠️  Enhanced processing failed, falling back to legacy:', error.message));
          }
        }

        // Fallback to legacy processing
        processNextVideoLegacy();
      }

    } catch (error) {
      console.error(chalk.red('❌ Error in enhanced queue processing:'), error.message);
    }
  }

  // Start the processing loop
  setInterval(processQueue, checkInterval);

  // Run immediately
  setTimeout(processQueue, 5000);
}

/**
 * Legacy video processing (fallback)
 */
async function processNextVideoLegacy() {
  try {
    const maxConcurrent = parseInt(process.env.MAX_CONCURRENT_DOWNLOADS) || 8;
    const stats = getStats();

    if (stats.downloading >= maxConcurrent) {
      return; // At max capacity
    }

    // Get next queued video
    const video = getVideosByStatus('queued', 1)[0];
    if (!video) {
      return; // No videos in queue
    }

    console.log(chalk.blue(`🎬 Starting: ${video.title} (Priority: ${video.priority})`));

    // Update status to processing
    updateVideoStatus(video.id, 'processing');

    // Lock resources
    const normalizedTitle = video.title.toLowerCase().replace(/[^a-z0-9]/g, '');
    activeDownloads.add(video.id.toString());
    activeMovieTitles.add(normalizedTitle);
    if (video.torrent_hash) {
      activeTorrentHashes.add(video.torrent_hash);
    }

    // Process the video
    processVideo(video)
      .then(result => {
        console.log(chalk.green(`✅ Completed: ${video.title}`));
      })
      .catch(error => {
        console.error(chalk.red(`❌ Failed to process ${video.title}:`), error.message);
        updateVideoStatus(video.id, 'failed', { error: error.message });
      })
      .finally(() => {
        // Release locks
        activeDownloads.delete(video.id.toString());
        activeMovieTitles.delete(normalizedTitle);
        if (video.torrent_hash) {
          activeTorrentHashes.delete(video.torrent_hash);
        }
      });

  } catch (error) {
    console.error(chalk.red('❌ Error in legacy video processing:'), error.message);
  }
}

/**
 * Process individual video (legacy)
 */
async function processVideo(video) {
  if (!isSeedboxEnabled()) {
    throw new Error('Seedbox is not enabled');
  }

  const startTime = Date.now();
  let filePath = null;

  try {
    console.log(chalk.blue(`🌱 Using seedbox for: ${video.title}`));
    console.log(chalk.blue(`🌱 Downloading via seedbox: ${video.title}`));

    // Download via seedbox
    const result = await downloadViaSeedbox(video.id);

    // Enhanced validation
    if (!result) {
      throw new Error('Download failed - no result returned from seedbox');
    }

    if (result.skipped || result.waiting || result.alreadyDownloaded) {
      console.log(chalk.yellow(`⏭️  Skipping upload phase - video in special state`));
      if (result.reason) console.log(chalk.gray(`   Reason: ${result.reason}`));
      return;
    }

    if (!result.filePath) {
      throw new Error(`Download did not return a file path. Result: ${JSON.stringify(result).substring(0, 200)}`);
    }

    filePath = result.filePath;

    if (!filePath || filePath === 'UNDEFINED' || filePath === 'undefined') {
      throw new Error(`File path is invalid: ${filePath}`);
    }

    // Update video status
    updateVideoStatus(video.id, 'uploading');

    console.log(chalk.blue(`📤 Uploading to SeekStreaming: ${video.title}`));

    // Upload to SeekStreaming
    const uploadResult = await uploadToSeekStreaming(filePath, video);

    if (uploadResult.success) {
      updateVideoStatus(video.id, 'completed');

      const processingTime = (Date.now() - startTime) / 1000;
      console.log(chalk.green(`✅ Processing completed for ${video.title} in ${processingTime}s`));

      // Log completion if enhanced system is available
      if (enhancedSystem) {
        console.log(chalk.green(`📊 Enhanced metrics available for: ${video.title}`));
      }

    } else {
      throw new Error(uploadResult.error || 'Upload failed');
    }

  } catch (error) {
    console.error(chalk.red(`❌ Processing failed for ${video.title}:`), error.message);
    updateVideoStatus(video.id, 'failed', { error: error.message });
    throw error;
  }
}

/**
 * Graceful shutdown handler
 */
async function gracefulShutdown(signal) {
  console.log(chalk.blue(`\\n⚠️  ${signal} received, shutting down gracefully...`));

  try {
    if (enhancedSystem) {
      console.log(chalk.blue('🔄 Shutting down enhanced services...'));
      await enhancedSystem.close();
    }

    console.log(chalk.green('✅ Enhanced services shutdown complete'));
    console.log(chalk.yellow('⚠️  Shutting down gracefully...'));

    setTimeout(() => {
      console.log(chalk.red('💀 Forcing shutdown...'));
      process.exit(1);
    }, 30000);

    process.exit(0);

  } catch (error) {
    console.error(chalk.red('❌ Error during shutdown:'), error.message);
    process.exit(1);
  }
}

// Error handling
process.on('uncaughtException', (error) => {
  console.error(chalk.red.bold('💀 Uncaught Exception:'), error);
  if (enhancedSystem) {
    enhancedSystem.close();
  }
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error(chalk.red.bold('💀 Unhandled Rejection at:'), promise, 'reason:', reason);
  if (enhancedSystem) {
    enhancedSystem.close();
  }
  process.exit(1);
});

// Start the enhanced service
main().catch(error => {
  console.error(chalk.red.bold('💀 Failed to start enhanced service:'), error);
  process.exit(1);
});