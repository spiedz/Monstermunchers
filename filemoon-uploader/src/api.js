/**
 * API Server
 * Express API for managing video uploads and monitoring
 */

import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import {
  addVideo,
  getVideo,
  getAllVideos,
  getVideosByStatus,
  getVideoLogs,
  getStats,
  deleteVideo,
  updateVideoStatus,
  pauseVideo,
  resumeVideo,
  setVideoPriority,
  addLog,
  videoExists
} from './database.js';
// import { validateVideoData, performHealthCheck, autoCleanup } from './healthCheckService.js';
// import { comprehensiveFailback, torrentFailback, uploadFailback, metadataFailback, intelligentRetry } from './failbackService.js';
// ! WebTorrent removed - seedbox-only mode for DMCA safety
// import { downloadTorrent, cancelDownload, getDownloadStatus, getActiveDownloads, pauseTorrent, resumeTorrent } from './torrentDownloader.js';
import { uploadToFileMoon, testFTPConnection, listFileMoonFiles } from './filemoonUploader.js';
import { searchMovie, searchTVEpisode, searchTVSeasonPack, selectBestTorrent, testJackettConnection } from './jackettService.js';
import { enrichVideoMetadata } from './tmdbService.js';
import { generateTVMetadata, isTVShow } from './tvShowHelper.js';
import { runFullCleanup } from './cleanupService.js';
import { getScheduleStatus, getScheduleRange } from './schedulerService.js';
import { QUALITY, SIZE_LIMITS, TORRENT, SCHEDULE, DOWNLOAD } from './config.js';

dotenv.config();

// * URL transformation helper function
async function transformEmbedUrl(video) {
  // * If the video already has a transformed URL (from upload), use it
  if (video.filemoon_embed_url && video.filemoon_embed_url.includes('monstermunchers.embedseek.xyz')) {
    return video.filemoon_embed_url;
  }

  // * For SeekStreaming videos, fetch the actual video code from SeekStreaming API
  if (video.embed_url && video.embed_url.includes('seekstreaming.com')) {
    try {
      const SEEKSTREAMING_API_KEY = process.env.SEEKSTREAMING_API_KEY;
      if (SEEKSTREAMING_API_KEY) {
        // * Search for the video on SeekStreaming to get the actual video code
        const axios = (await import('axios')).default;
        const response = await axios.get('https://seekstreaming.com/api/v1/video/manage', {
          headers: {
            'api-token': SEEKSTREAMING_API_KEY
          },
          params: {
            perPage: 50,
            sort: 'created_at',
            order: 'desc'
          }
        });

        if (response.data && response.data.data) {
          // * Find the matching video by filename
          const baseFileName = video.embed_url.split('/').pop().split('?')[0];
          const fileNameWithoutExt = baseFileName.replace(/\.[^/.]+$/, '');

          const matchingVideo = response.data.data.find(v => {
            const videoNameWithoutExt = v.name.replace(/\.[^/.]+$/, '');
            return videoNameWithoutExt === fileNameWithoutExt ||
                   v.name === baseFileName ||
                   v.name.includes(fileNameWithoutExt) ||
                   fileNameWithoutExt.includes(v.name.replace(/\.[^/.]+$/, ''));
          });

          if (matchingVideo && matchingVideo.id) {
            return `https://monstermunchers.embedseek.xyz/#${matchingVideo.id}`;
          }
        }
      }
    } catch (error) {
      console.error('Error fetching SeekStreaming video code:', error.message);
    }
  }

  // * Return original URL as fallback
  return video.embed_url;
}

const app = express();
const PORT = process.env.PORT || 3001;
const API_SECRET = process.env.API_SECRET;
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS?.split(',') || [
  'http://localhost:3000',
  'https://monstermunchers.com',
  'https://monstermunchers.club',
  'https://monstermunchers.xyz',
  'https://monstermunchers.embedseek.xyz',
  'http://91.98.78.170:3001'
];

// * Rate limiting configuration
// * Strict limiter for write/mutation operations
const strictLimiter = rateLimit({
  windowMs: 60 * 1000, // * 1 minute
  max: 20, // * Limit expensive operations to 20 per minute
  message: 'Too many requests, please slow down.',
  standardHeaders: true,
  legacyHeaders: false,
});

// * General API limiter (more permissive for dashboard polling)
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // * 1 minute
  max: 200, // * Allow 200 requests per minute (3.3/sec for polling)
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// * Middleware
app.use(cors({
  origin: ALLOWED_ORIGINS,
  credentials: false
}));
app.use(express.json());
// * Note: Rate limiting applied selectively to endpoints below, not globally

// * Serve static files (web dashboard)
app.use(express.static('public'));

// * Authentication middleware
function authenticate(req, res, next) {
  const apiKey = req.headers['x-api-key'];
  
  if (!API_SECRET || apiKey === API_SECRET) {
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized' });
  }
}

// * Health check endpoint
app.get('/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: 'filemoon-uploader',
    version: '1.0.0',
    checks: {}
  };
  
  // * Check database
  try {
    getStats();
    health.checks.database = 'ok';
  } catch (error) {
    health.checks.database = 'error: ' + error.message;
    health.status = 'degraded';
  }
  
  // * Check memory
  const memUsage = process.memoryUsage();
  health.checks.memory = {
    used: `${(memUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
    total: `${(memUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`,
    percentage: `${((memUsage.heapUsed / memUsage.heapTotal) * 100).toFixed(1)}%`
  };
  
  // * Check active operations
  try {
    const stats = getStats();
    health.checks.activeOperations = {
      downloading: stats.downloading || 0,
      uploading: stats.uploading || 0,
      queued: stats.queued || 0
    };
  } catch (error) {
    health.checks.activeOperations = 'error';
  }
  
  // * Return appropriate status code
  const statusCode = health.status === 'ok' ? 200 : 503;
  res.status(statusCode).json(health);
});

// * Enhanced health dashboard endpoint with comprehensive metrics
app.get('/api/health-dashboard', apiLimiter, async (req, res) => {
  try {
    const Database = (await import('better-sqlite3')).default;
    const db = new Database('./server/database/videos.db');
    const { execSync } = await import('child_process');
    
    // * Basic stats
    const stats = getStats();
    const total = stats.completed + stats.failed;
    const successRate = total > 0 ? ((stats.completed / total) * 100).toFixed(2) : 0;
    
    // * Get failed video reasons breakdown
    const failedReasons = db.prepare(`
      SELECT error_message, COUNT(*) as count 
      FROM videos 
      WHERE status = 'failed' AND error_message IS NOT NULL
      GROUP BY error_message
      ORDER BY count DESC
      LIMIT 10
    `).all();
    
    // * Calculate average processing time (completed videos in last 24 hours)
    const recentCompleted = db.prepare(`
      SELECT 
        AVG(CAST((julianday(completed_at) - julianday(added_at)) * 24 * 60 AS INTEGER)) as avg_minutes,
        COUNT(*) as count
      FROM videos 
      WHERE status = 'completed' 
        AND completed_at IS NOT NULL 
        AND datetime(completed_at) >= datetime('now', '-24 hours')
    `).get();
    
    // * Calculate estimated queue completion time
    const avgMinutes = recentCompleted?.avg_minutes || 30; // Default 30 min if no data
    const throughputPerHour = recentCompleted?.count || 10; // Videos per hour
    const estimatedHours = stats.queued > 0 ? Math.ceil(stats.queued / Math.max(throughputPerHour, 1)) : 0;
    
    // * Get success rate over time (last 7 days)
    const successRateHistory = db.prepare(`
      SELECT 
        DATE(completed_at) as date,
        COUNT(*) as completed,
        (SELECT COUNT(*) FROM videos v2 
         WHERE DATE(v2.updated_at) = DATE(v1.completed_at) 
         AND v2.status = 'failed') as failed
      FROM videos v1
      WHERE status = 'completed' 
        AND datetime(completed_at) >= datetime('now', '-7 days')
      GROUP BY DATE(completed_at)
      ORDER BY date DESC
      LIMIT 7
    `).all().map(row => ({
      date: row.date,
      successRate: ((row.completed / (row.completed + row.failed)) * 100).toFixed(2),
      completed: row.completed,
      failed: row.failed
    }));
    
    // * VPS disk usage
    let diskUsage = { total: 0, used: 0, available: 0, percentUsed: 0 };
    try {
      if (process.platform === 'win32') {
        // * Windows
        const output = execSync('wmic logicaldisk get size,freespace,caption', { encoding: 'utf-8' });
        const lines = output.split('\n').filter(l => l.trim());
        if (lines.length > 1) {
          const drive = lines[1].trim().split(/\s+/);
          const freeSpace = parseInt(drive[1]) || 0;
          const totalSpace = parseInt(drive[2]) || 0;
          diskUsage = {
            total: Math.round(totalSpace / 1024 / 1024 / 1024),
            available: Math.round(freeSpace / 1024 / 1024 / 1024),
            used: Math.round((totalSpace - freeSpace) / 1024 / 1024 / 1024),
            percentUsed: totalSpace > 0 ? Math.round(((totalSpace - freeSpace) / totalSpace) * 100) : 0
          };
        }
      } else {
        // * Linux/Unix
        const output = execSync('df -BG / | tail -1', { encoding: 'utf-8' });
        const parts = output.trim().split(/\s+/);
        diskUsage = {
          total: parseInt(parts[1]),
          used: parseInt(parts[2]),
          available: parseInt(parts[3]),
          percentUsed: parseInt(parts[4])
        };
      }
    } catch (error) {
      console.error('Error getting disk usage:', error.message);
    }
    
    // * Memory usage
    const memUsage = process.memoryUsage();
    const memory = {
      rss: Math.round(memUsage.rss / 1024 / 1024),
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
      external: Math.round(memUsage.external / 1024 / 1024)
    };
    
    // * System info
    const systemInfo = {
      platform: process.platform,
      nodeVersion: process.version,
      uptime: Math.round(process.uptime()),
      uptimeFormatted: formatUptime(process.uptime())
    };
    
    // * Alerts
    const alerts = [];
    if (diskUsage.percentUsed > 80) {
      alerts.push({
        level: 'warning',
        message: `Disk usage high: ${diskUsage.percentUsed}% (${diskUsage.available}GB available)`
      });
    }
    if (diskUsage.percentUsed > 90) {
      alerts.push({
        level: 'critical',
        message: `Disk usage critical: ${diskUsage.percentUsed}% - cleanup required!`
      });
    }
    if (parseFloat(successRate) < 80) {
      alerts.push({
        level: 'warning',
        message: `Success rate low: ${successRate}% (target: 90%+)`
      });
    }
    if (stats.failed > 100) {
      alerts.push({
        level: 'warning',
        message: `High failure count: ${stats.failed} failed videos`
      });
    }
    if (memory.heapUsed > 1000) {
      alerts.push({
        level: 'warning',
        message: `High memory usage: ${memory.heapUsed}MB`
      });
    }
    
    db.close();
    
    res.json({
      timestamp: new Date().toISOString(),
      status: 'ok',
      
      // * Overall stats
      stats: {
        total: stats.total,
        queued: stats.queued,
        downloading: stats.downloading,
        uploading: stats.uploading,
        completed: stats.completed,
        failed: stats.failed,
        paused: stats.paused,
        successRate: parseFloat(successRate),
        successRateFormatted: `${successRate}%`
      },
      
      // * Performance metrics
      performance: {
        avgProcessingTimeMinutes: Math.round(avgMinutes),
        throughputPerHour: throughputPerHour,
        estimatedQueueCompletionHours: estimatedHours,
        estimatedQueueCompletionFormatted: formatHours(estimatedHours),
        maxConcurrentDownloads: DOWNLOAD.MAX_CONCURRENT
      },
      
      // * Success rate history (last 7 days)
      successRateHistory,
      
      // * Failed video reasons
      failedReasons,
      
      // * Resource usage
      resources: {
        disk: diskUsage,
        memory,
        system: systemInfo
      },
      
      // * Alerts
      alerts,
      
      // * Configuration
      config: {
        maxConcurrent: DOWNLOAD.MAX_CONCURRENT,
        preferQuality: QUALITY.PREFER,
        minSeeders: TORRENT.MIN_SEEDERS,
        maxFileSizeGB: SIZE_LIMITS.MAX_GB,
        scheduleEnabled: SCHEDULE.ENABLED
      }
    });
    
  } catch (error) {
    console.error('Error generating health dashboard:', error);
    res.status(500).json({ error: 'Failed to generate health dashboard', details: error.message });
  }
});

// * Helper function to format uptime
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  
  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  } else if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else {
    return `${minutes}m`;
  }
}

// * Helper function to format hours
function formatHours(hours) {
  if (hours === 0) {
    return 'Queue empty';
  } else if (hours < 1) {
    return `${Math.round(hours * 60)} minutes`;
  } else if (hours < 24) {
    return `${hours} hours`;
  } else {
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    return `${days}d ${remainingHours}h`;
  }
}

// * Get statistics (public endpoint - read-only data)
app.get('/api/stats', (req, res) => {
  try {
    const stats = getStats();
    // ! No active downloads tracking in seedbox-only mode
    // const activeDownloads = getActiveDownloads();
    
    res.json({
      ...stats,
      activeDownloads: 0,
      downloads: []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== PUBLIC API ENDPOINTS (No auth required) =====

// * PUBLIC: Get all available movies
app.get('/api/public/movies', (req, res) => {
  try {
    const { limit, offset } = req.query;
    const movies = getAllVideos({
      type: 'movie',
      status: 'completed',
      has_tmdb_id: true,
      has_embed_url: true,
      limit: limit ? parseInt(limit) : 1000,
      offset: offset ? parseInt(offset) : 0
    });

    // * Return simplified movie data for streaming site
    const simplifiedMovies = movies.map(movie => ({
      id: movie.id,
      title: movie.title,
      tmdb_id: movie.tmdb_id,
      embed_url: movie.filemoon_embed_url,
      stream_url: movie.filemoon_stream_url,
      completed_at: movie.completed_at
    }));

    res.json({
      total: simplifiedMovies.length,
      movies: simplifiedMovies
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * PUBLIC: Get all available TV shows/series
app.get('/api/public/series', (req, res) => {
  try {
    const { limit, offset } = req.query;
    const series = getAllVideos({
      type: 'tv',
      status: 'completed',
      has_tmdb_id: true,
      limit: limit ? parseInt(limit) : 5000,  // Higher limit for TV episodes
      offset: offset ? parseInt(offset) : 0
    });

    // * Group episodes by show
    const showsMap = new Map();
    series.filter(ep => ep.filemoon_embed_url || ep.seekstreaming_embed_url).forEach(episode => {
      if (!showsMap.has(episode.tmdb_id)) {
        showsMap.set(episode.tmdb_id, {
          tmdb_id: episode.tmdb_id,
          title: episode.title,
          episodes: []
        });
      }
      
      showsMap.get(episode.tmdb_id).episodes.push({
        id: episode.id,
        season: episode.season,
        episode: episode.episode,
        embed_url: episode.seekstreaming_embed_url || episode.filemoon_embed_url,
        stream_url: episode.seekstreaming_stream_url || episode.filemoon_stream_url,
        completed_at: episode.completed_at
      });
    });
    
    // * Sort episodes within each show by season and episode number
    const shows = Array.from(showsMap.values()).map(show => {
      show.episodes.sort((a, b) => {
        // * Sort by season first, then by episode
        if (a.season !== b.season) {
          return a.season - b.season;
        }
        return a.episode - b.episode;
      });
      return show;
    });
    
    res.json({
      total: shows.length,
      shows: shows
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * PUBLIC: Get video by TMDB ID (no auth required for streaming site)
app.get('/api/public/video/:tmdb_id', (req, res) => {
  try {
    const tmdbId = parseInt(req.params.tmdb_id);
    const videos = getAllVideos({ tmdb_id: tmdbId, status: 'completed' });
    
    if (videos.length === 0) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    // * Return the first completed video (most recent)
    const video = videos[0];
    res.json({
      id: video.id,
      title: video.title,
      tmdb_id: video.tmdb_id,
      type: video.type,
      season: video.season,
      episode: video.episode,
      embed_url: video.filemoon_embed_url,
      stream_url: video.filemoon_stream_url,
      completed_at: video.completed_at
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Get all videos (public endpoint - read-only data)
app.get('/api/videos', (req, res) => {
  try {
    const { status, type, tmdb_id, limit, offset } = req.query;
    
    const filters = {
      status,
      type,
      tmdb_id: tmdb_id ? parseInt(tmdb_id) : undefined,
      limit: limit ? parseInt(limit) : 50,
      offset: offset ? parseInt(offset) : 0
    };
    
    const videos = getAllVideos(filters);
    res.json(videos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Get video by ID (public endpoint - read-only data)
app.get('/api/videos/:id', (req, res) => {
  try {
    const video = getVideo(parseInt(req.params.id));
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    // ! Seedbox-only mode - no local download status tracking
    // const downloadStatus = getDownloadStatus(video.id);
    
    res.json({
      ...video
      // downloadStatus removed for seedbox-only mode
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Get video logs (public endpoint - read-only data)  
app.get('/api/videos/:id/logs', (req, res) => {
  try {
    const logs = getVideoLogs(parseInt(req.params.id));
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Queue Management Endpoints

// * Get queue entries (public endpoint - read-only data)
app.get('/api/queue', (req, res) => {
  try {
    const queuedVideos = getAllVideos({ status: 'queued' });
    res.json(queuedVideos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Bulk add movies to queue
// * Bulk add complete season packs
app.post('/api/bulk-add-seasons', strictLimiter, async (req, res) => {
  try {
    const { seasons } = req.body; // * Array of { title, tmdb_id, season, priority }
    
    // * Validate input
    if (!seasons || !Array.isArray(seasons)) {
      return res.status(400).json({ 
        error: 'Request body must contain a "seasons" array' 
      });
    }
    
    if (seasons.length === 0) {
      return res.status(400).json({ 
        error: 'Seasons array cannot be empty' 
      });
    }
    
    if (seasons.length > 50) {
      return res.status(400).json({ 
        error: 'Maximum 50 seasons per batch. Please split into smaller batches.' 
      });
    }
    
    const startTime = Date.now();
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📺 BULK SEASON PACK ADD: Processing ${seasons.length} seasons...`);
    console.log(`⏰ Started at: ${new Date().toLocaleTimeString()}`);
    console.log(`${'='.repeat(60)}\n`);
    
    const results = [];
    const stats = {
      duplicates: 0,
      errors: 0,
      added: 0,
      total_episodes: 0
    };
    
    for (let i = 0; i < seasons.length; i++) {
      const seasonData = seasons[i];
      console.log(`\n[${i + 1}/${seasons.length}] Processing: ${seasonData.title || 'Unknown'} Season ${seasonData.season}`);
      
      try {
        // * Validate season data
        if (!seasonData.title || !seasonData.season) {
          results.push({ 
            success: false, 
            title: seasonData.title || 'Unknown',
            season: seasonData.season,
            message: 'Missing required fields (title, season)' 
          });
          stats.errors++;
          continue;
        }
        
        // * Get TMDB ID if not provided
        let tmdb_id = seasonData.tmdb_id;
        if (!tmdb_id) {
          console.log(`  🔍 No TMDB ID provided, searching...`);
          try {
            const enriched = await enrichVideoMetadata({
              title: seasonData.title,
              type: 'tv'
            });
            tmdb_id = enriched.tmdb_id;
            if (tmdb_id) {
              console.log(`  ✅ Found TMDB ID: ${tmdb_id}`);
            }
          } catch (error) {
            console.log(`  ❌ Could not find TMDB ID: ${error.message}`);
            results.push({ 
              success: false, 
              title: seasonData.title,
              season: seasonData.season,
              message: 'Could not find series in TMDB database' 
            });
            stats.errors++;
            continue;
          }
        }
        
        // * Fetch season details from TMDB to get episode count
        console.log(`  📊 Fetching season details from TMDB...`);
        let episodeCount = 0;
        let seasonInfo = null;
        
        try {
          const tmdbResponse = await fetch(
            `https://api.themoviedb.org/3/tv/${tmdb_id}/season/${seasonData.season}?api_key=${process.env.TMDB_API_KEY}`
          );
          
          if (tmdbResponse.ok) {
            seasonInfo = await tmdbResponse.json();
            episodeCount = seasonInfo.episodes?.length || 0;
            console.log(`  ✅ Found ${episodeCount} episodes in season ${seasonData.season}`);
          } else {
            console.log(`  ⚠️  Could not fetch season details from TMDB`);
          }
        } catch (error) {
          console.log(`  ⚠️  Error fetching season details: ${error.message}`);
        }
        
        if (episodeCount === 0) {
          results.push({ 
            success: false,
            title: seasonData.title,
            season: seasonData.season,
            message: 'Season not found or has no episodes' 
          });
          stats.errors++;
          continue;
        }
        
        // * Check if season pack already exists (check for any episode from this season)
        const existing = getAllVideos({ 
          tmdb_id: tmdb_id, 
          type: 'tv',
          season: seasonData.season
        });
        
        if (existing.length > 0) {
          console.log(`  ⚠️  Season already in queue/database (${existing.length} episodes found)`);
          results.push({
            success: false,
            skipped: true,
            title: seasonData.title,
            season: seasonData.season,
            episode_count: existing.length,
            message: `Season already in database (${existing.length} episodes)`
          });
          stats.duplicates++;
          continue;
        }
        
        // * Add each episode as a separate entry
        let addedEpisodes = 0;
        for (let ep = 1; ep <= episodeCount; ep++) {
          const episodeTitle = `${seasonData.title} S${String(seasonData.season).padStart(2, '0')}E${String(ep).padStart(2, '0')}`;
          
          const videoId = addVideo({
            title: episodeTitle,
            tmdb_id: tmdb_id,
            type: 'tv',
            season: seasonData.season,
            episode: ep,
            priority: seasonData.priority || 0,
            status: 'queued'
          });
          
          addedEpisodes++;
        }
        
        console.log(`  ✅ Added ${addedEpisodes} episodes for ${seasonData.title} Season ${seasonData.season}`);
        
        results.push({
          success: true,
          title: seasonData.title,
          season: seasonData.season,
          episode_count: addedEpisodes,
          message: `Successfully queued ${addedEpisodes} episodes`
        });
        
        stats.added++;
        stats.total_episodes += addedEpisodes;
        
      } catch (error) {
        console.error(`  ❌ Error processing ${seasonData.title} Season ${seasonData.season}:`, error.message);
        results.push({
          success: false,
          title: seasonData.title,
          season: seasonData.season,
          message: error.message
        });
        stats.errors++;
      }
    }
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📊 BULK SEASON PACK ADD COMPLETE`);
    console.log(`✅ Successfully added: ${stats.added} seasons (${stats.total_episodes} episodes)`);
    console.log(`⚠️  Skipped (duplicates): ${stats.duplicates}`);
    console.log(`❌ Failed: ${stats.errors}`);
    console.log(`⏱️  Total time: ${duration}s`);
    console.log(`${'='.repeat(60)}\n`);
    
    res.json({
      success: true,
      added: stats.added,
      duplicates: stats.duplicates,
      failed: stats.errors,
      total_episodes: stats.total_episodes,
      duration_seconds: parseFloat(duration),
      details: results
    });
    
  } catch (error) {
    console.error('❌ Bulk season pack add error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

app.post('/api/queue/bulk', strictLimiter, async (req, res) => {
  try {
    const { movies } = req.body; // * Array of { title, tmdb_id, priority }
    
    // * Validate input
    if (!movies || !Array.isArray(movies)) {
      return res.status(400).json({ 
        error: 'Request body must contain a "movies" array' 
      });
    }
    
    if (movies.length === 0) {
      return res.status(400).json({ 
        error: 'Movies array cannot be empty' 
      });
    }
    
    if (movies.length > 200) {
      return res.status(400).json({ 
        error: 'Maximum 200 movies per batch. Please split into smaller batches.' 
      });
    }
    
    const startTime = Date.now();
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📦 BULK ADD: Processing ${movies.length} movies...`);
    console.log(`⏰ Started at: ${new Date().toLocaleTimeString()}`);
    console.log(`${'='.repeat(60)}\n`);
    
    const results = [];
    const stats = {
      duplicates: 0,
      noTorrents: 0,
      tmdbNotFound: 0,
      errors: 0,
      added: 0
    };
    
    for (let i = 0; i < movies.length; i++) {
      const movie = movies[i];
      console.log(`\n[${i + 1}/${movies.length}] Processing: ${movie.title || 'Unknown'}`);
      
      try {
        // * Validate movie data
        if (!movie.title) {
          results.push({ 
            success: false, 
            title: movie.title || 'Unknown', 
            reason: 'Missing title field' 
          });
          continue;
        }
        
        // * If no tmdb_id provided, try to search TMDB by title and year
        let tmdb_id = movie.tmdb_id;
        if (!tmdb_id && movie.year) {
          console.log(`  🔍 No TMDB ID provided, searching by title and year...`);
          try {
            const enriched = await enrichVideoMetadata({
              title: movie.title,
              year: movie.year,
              type: 'movie'
            });
            tmdb_id = enriched.tmdb_id;
            if (tmdb_id) {
              console.log(`  ✅ Found TMDB ID: ${tmdb_id}`);
            } else {
              console.log(`  ❌ TMDB search returned no ID`);
            }
          } catch (error) {
            console.log(`  ❌ Could not find TMDB ID: ${error.message}`);
            results.push({ 
              success: false, 
              title: movie.title, 
              reason: `Could not find movie in TMDB database: ${error.message}` 
            });
            stats.tmdbNotFound++;
            continue;
          }
        }
        
        if (!tmdb_id) {
          console.log(`  ❌ Failed: No TMDB ID found`);
          results.push({ 
            success: false, 
            title: movie.title, 
            reason: 'Could not find movie in TMDB database (no matching results)' 
          });
          stats.tmdbNotFound++;
          continue;
        }
        
        // * Check for duplicates FIRST (by TMDB ID)
        const existing = getAllVideos({ tmdb_id: tmdb_id, type: 'movie' });
        if (existing.length > 0) {
          const existingVideo = existing[0];
          console.log(`  ⚠️  Already exists: ${existingVideo.title} (Status: ${existingVideo.status})`);
          
          if (existingVideo.status === 'completed') {
            results.push({
              success: false,
              title: movie.title,
              reason: `Already completed (ID: ${existingVideo.id})`,
              existing_video_id: existingVideo.id,
              existing_status: 'completed'
            });
          } else {
            results.push({
              success: false,
              title: movie.title,
              reason: `Already in queue (Status: ${existingVideo.status}, ID: ${existingVideo.id})`,
              existing_video_id: existingVideo.id,
              existing_status: existingVideo.status
            });
          }
          stats.duplicates++;
          continue;
        }
        
        // * Enrich with TMDB data
        console.log(`  🎬 Enriching with TMDB data...`);
        const enriched = await enrichVideoMetadata({
          title: movie.title,
          tmdb_id: tmdb_id,
          type: 'movie'
        });
        
        // * Search for torrent
        console.log(`  🔍 Searching for torrents...`);
        const torrents = await searchMovie(enriched.title, enriched.year);
        
        if (torrents.length > 0) {
          const best = selectBestTorrent(torrents);
          console.log(`  ✅ Found torrent: ${best.title} (${best.size})`);
          console.log(`  🔍 Magnet: ${best.magnetUrl ? 'YES (' + best.magnetUrl.length + ' chars)' : 'NO'}, Hash: ${best.infoHash || 'NO'}`);
          
          const video = addVideo({
            title: enriched.title,
            tmdb_id: enriched.tmdb_id,
            type: 'movie',
            torrent_magnet: best.magnetUrl,  // ! FIXED: was best.magnet
            torrent_hash: best.infoHash,      // ! FIXED: was best.hash
            priority: movie.priority || 0
          });
          
          results.push({ 
            success: true, 
            title: movie.title,
            video_id: video.id,
            tmdb_id: enriched.tmdb_id
          });
          stats.added++;
          console.log(`  ✅ Added to queue (ID: ${video.id})`);
        } else {
          console.log(`  ❌ No torrents found`);
          results.push({ 
            success: false, 
            title: movie.title, 
            reason: 'No torrents found' 
          });
          stats.noTorrents++;
        }
      } catch (error) {
        console.log(`  ❌ Error: ${error.message}`);
        results.push({ 
          success: false, 
          title: movie.title, 
          reason: error.message 
        });
        stats.errors++;
      }
    }
    
    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(1);
    const successCount = results.filter(r => r.success).length;
    const failCount = movies.length - successCount;
    
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📊 BULK ADD COMPLETE`);
    console.log(`${'='.repeat(60)}`);
    console.log(`✅ Successfully added: ${successCount}/${movies.length} (${((successCount/movies.length)*100).toFixed(1)}%)`);
    console.log(`❌ Failed: ${failCount}/${movies.length} (${((failCount/movies.length)*100).toFixed(1)}%)`);
    console.log(`\n📈 Failure Breakdown:`);
    console.log(`   🔄 Duplicates (already in queue): ${stats.duplicates}`);
    console.log(`   🎬 TMDB not found: ${stats.tmdbNotFound}`);
    console.log(`   🔍 No torrents available: ${stats.noTorrents}`);
    console.log(`   ⚠️  Other errors: ${stats.errors}`);
    console.log(`\n⏱️  Total time: ${duration}s`);
    console.log(`⚡ Average: ${(duration/movies.length).toFixed(2)}s per movie`);
    console.log(`${'='.repeat(60)}\n`);
    
    res.json({ 
      results, 
      total: movies.length, 
      added: successCount,
      failed: failCount,
      stats: {
        duplicates: stats.duplicates,
        tmdbNotFound: stats.tmdbNotFound,
        noTorrents: stats.noTorrents,
        errors: stats.errors,
        duration: duration,
        avgTimePerMovie: (duration/movies.length).toFixed(2)
      }
    });
  } catch (error) {
    console.error('❌ Bulk add error:', error);
    res.status(500).json({ error: error.message });
  }
});

// * Add new video to queue (public endpoint for web interface)
app.post('/api/videos', apiLimiter, async (req, res) => {
  try {
    let { title, tmdb_id, type, season, episode, torrent_magnet, torrent_hash, priority, status, notes } = req.body;
    
    // * Auto-detect TV show from title if not specified
    if (!type && isTVShow(title)) {
      const tvMeta = generateTVMetadata(title);
      if (tvMeta) {
        type = tvMeta.type;
        season = tvMeta.season;
        episode = tvMeta.episode;
        title = tvMeta.title;
      }
    }
    
    // * 🛡️ ENHANCED VALIDATION: Use health check validation
    // const validation = validateVideoData({
    //   title,
    //   tmdb_id: parseInt(tmdb_id),
    //   type,
    //   season: parseInt(season),
    //   episode: parseInt(episode),
    //   torrent_hash
    // });
    
    // if (!validation.valid) {
    //   return res.status(400).json({
    //     error: 'Validation failed',
    //     details: validation.errors
    //   });
    // }
    
    // * Basic validation (fallback)
    if (!title) {
      return res.status(400).json({
        error: 'Missing required field: title'
      });
    }
    
    if (!type) {
      type = 'movie';
    }
    
    if (!['movie', 'tv', 'series', 'season_pack'].includes(type)) {
      return res.status(400).json({
        error: 'Invalid type. Must be "movie", "tv", "series", or "season_pack"'
      });
    }
    
    // * Enrich with TMDB metadata first
    // * Check for duplicates BEFORE processing (by TMDB ID if available)
    if (tmdb_id) {
      // * For TV shows, check TMDB ID + season + episode (not just TMDB ID)
      if (type === 'tv' || type === 'series') {
        const existing = videoExists(tmdb_id, type, season, episode);
        if (existing) {
          return res.status(409).json({
            error: 'Episode already exists',
            message: `This episode is already in the queue: S${season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')}`
          });
        }
      } else {
        // * For movies, check TMDB ID only
        const existing = getAllVideos({ tmdb_id, type: 'movie' });
        if (existing.length > 0) {
          const existingVideo = existing[0];
          return res.status(409).json({
            error: 'Video already exists',
            existing_video: {
              id: existingVideo.id,
              title: existingVideo.title,
              status: existingVideo.status,
              tmdb_id: existingVideo.tmdb_id
            },
            message: existingVideo.status === 'completed' 
              ? `This movie is already completed and uploaded (ID: ${existingVideo.id})`
              : `This movie is already in the queue with status: ${existingVideo.status} (ID: ${existingVideo.id})`
          });
        }
      }
    }
    
    let videoData = {
      title,
      tmdb_id,
      type,
      season,
      episode,
      torrent_magnet,
      torrent_hash,
      priority
    };
    
    // * Preserve status and notes if they were set (for pending_search bypass)
    const preserveStatus = status;
    const preserveNotes = notes;

    videoData = await enrichVideoMetadata(videoData);

    // * If torrent data not provided, auto-search for it (unless seedbox is enabled or pending_search status)
    if (!videoData.torrent_magnet || !videoData.torrent_hash) {
      // * Check if we should bypass torrent search (pending_search status)
      if (preserveStatus === 'pending_search') {
        console.log(`⏸️  Torrent search bypassed for: ${videoData.title}`);
        console.log(`   📋 Status set to pending_search - will process later`);
        // Set status to pending_search and skip torrent search
        videoData.status = 'pending_search';
        videoData.notes = preserveNotes || 'Added via auto discovery - torrent search bypassed';
      } else {
        // * Check if seedbox is enabled - if so, skip local torrent search
        const { isSeedboxEnabled } = await import('./seedboxDownloader.js');

        if (isSeedboxEnabled()) {
          console.log(`🌱 Seedbox enabled - skipping local torrent search for: ${videoData.title}`);
          console.log(`   📋 Will let seedbox handle torrent search automatically`);
        } else {
        console.log(`🔍 No torrent provided, searching for: ${videoData.title}`);

        let torrents = [];
        if (videoData.type === 'movie') {
          torrents = await searchMovie(videoData.title, videoData.year);
        } else if (videoData.type === 'season_pack') {
          // * Extract show name and season from title (e.g., "Game of Thrones S01 Season Pack" -> "Game of Thrones", 1)
          const seasonMatch = videoData.title.match(/^(.+?)\s+S(\d{1,2})\s+Season\s+Pack$/i);
          if (seasonMatch) {
            const showName = seasonMatch[1];
            const season = parseInt(seasonMatch[2]);
            torrents = await searchTVSeasonPack(showName, season);
          } else {
            console.log(`❌ Could not parse season pack title: ${videoData.title}`);
            return res.status(400).json({
              error: 'Invalid season pack title format. Expected: "Show Name S01 Season Pack"'
            });
          }
        } else if (videoData.type === 'series' || videoData.type === 'tv') {
          torrents = await searchTVEpisode(videoData.title, videoData.season, videoData.episode);
        }

        if (torrents.length === 0) {
          return res.status(404).json({
            error: 'No torrents found for this title'
          });
        }

        const best = selectBestTorrent(torrents, {
          searchTitle: videoData.year ? `${videoData.title} ${videoData.year}` : videoData.title,
          minSeeders: 5,
          preferredQuality: '1080p',
          maxSizeGB: videoData.type === 'movie' ? 20 : 5,
          minSizeGB: videoData.type === 'movie' ? 0.5 : 0.1
        });
        videoData.torrent_magnet = best.magnetUrl;  // ! Fixed: was best.magnet
        videoData.torrent_hash = best.infoHash;      // ! Fixed: was best.hash

        console.log(`✅ Found torrent: ${best.title} (${(best.size / 1024 / 1024 / 1024).toFixed(2)} GB, ${best.seeders} seeders)`);
        console.log(`🔍 DEBUG: Magnet length: ${best.magnetUrl ? best.magnetUrl.length : 0}, Hash: ${best.infoHash ? best.infoHash.substring(0, 20) : 'NONE'}`);
        console.log(`🔍 DEBUG: videoData.torrent_magnet length: ${videoData.torrent_magnet ? videoData.torrent_magnet.length : 0}`);
        console.log(`🔍 DEBUG: videoData.torrent_hash: ${videoData.torrent_hash ? videoData.torrent_hash.substring(0, 20) : 'NONE'}`);
              }
      }
    }

    // * If status was set to pending_search, ensure it's preserved even if torrent data exists
    if (preserveStatus === 'pending_search') {
      videoData.status = 'pending_search';
      videoData.notes = preserveNotes || 'Added via auto discovery - torrent search bypassed';
    }

    // * Add to database
    console.log(`🔍 DEBUG: About to add video with magnet: ${videoData.torrent_magnet ? 'YES (' + videoData.torrent_magnet.length + ' chars)' : 'NO'}`);
    const videoId = addVideo(videoData);
    console.log(`🔍 DEBUG: Video added with ID: ${videoId}`);
    
    res.status(201).json({
      id: videoId,
      message: 'Video added to queue',
      video: getVideo(videoId)
    });
  } catch (error) {
    if (error.message.includes('already exists')) {
      res.status(409).json({ error: error.message });
    } else {
      res.status(500).json({ error: error.message });
    }
  }
});

// * Add TV episode using Sonarr's search (better than Jackett direct)
app.post('/api/videos/sonarr-search', apiLimiter, async (req, res) => {
  try {
    const { title, season, episode, priority = 0 } = req.body;
    
    if (!title || !season || !episode) {
      return res.status(400).json({
        error: 'Missing required fields: title, season, episode'
      });
    }
    
    const { searchEpisodeViaSonarr } = await import('./sonarrRadarrSearchAPI.js');
    
    console.log(`🔍 Searching via Sonarr: ${title} S${season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')}`);
    
    const torrentInfo = await searchEpisodeViaSonarr(title, season, episode);
    
    console.log(`✅ Sonarr found: ${torrentInfo.release_title}`);
    console.log(`   Quality: ${torrentInfo.quality}, Seeders: ${torrentInfo.seeders}, Size: ${(torrentInfo.size / 1024 / 1024 / 1024).toFixed(2)} GB`);
    
    // * Check for duplicates
    if (videoExists(torrentInfo.tmdb_id || torrentInfo.tvdb_id, 'tv', season, episode)) {
      return res.status(409).json({
        error: 'Episode already in queue',
        message: `${title} S${season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')} is already queued`
      });
    }
    
    // * Add to our queue
    const videoData = {
      title: torrentInfo.title,
      tmdb_id: torrentInfo.tmdb_id || torrentInfo.tvdb_id,
      type: 'tv',
      season: season,
      episode: episode,
      torrent_magnet: torrentInfo.torrent_magnet,
      torrent_hash: torrentInfo.torrent_hash,
      priority: priority
    };
    
    const videoId = addVideo(videoData);
    
    res.status(201).json({
      id: videoId,
      message: 'Episode added to queue via Sonarr',
      video: getVideo(videoId),
      search_info: {
        quality: torrentInfo.quality,
        seeders: torrentInfo.seeders,
        size_gb: (torrentInfo.size / 1024 / 1024 / 1024).toFixed(2),
        indexer: torrentInfo.indexer
      }
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Add movie using Radarr's search (better than Jackett direct)
app.post('/api/videos/radarr-search', apiLimiter, async (req, res) => {
  try {
    const { title, year, priority = 0 } = req.body;
    
    if (!title) {
      return res.status(400).json({
        error: 'Missing required field: title'
      });
    }
    
    const { searchMovieViaRadarr } = await import('./sonarrRadarrSearchAPI.js');
    
    console.log(`🔍 Searching via Radarr: ${title}${year ? ` (${year})` : ''}`);
    
    const torrentInfo = await searchMovieViaRadarr(title, year);
    
    console.log(`✅ Radarr found: ${torrentInfo.release_title}`);
    console.log(`   Quality: ${torrentInfo.quality}, Seeders: ${torrentInfo.seeders}, Size: ${(torrentInfo.size / 1024 / 1024 / 1024).toFixed(2)} GB`);
    
    // * Check for duplicates
    if (videoExists(torrentInfo.tmdb_id, 'movie')) {
      return res.status(409).json({
        error: 'Movie already in queue',
        message: `${title} is already queued`
      });
    }
    
    // * Add to our queue
    const videoData = {
      title: torrentInfo.title,
      tmdb_id: torrentInfo.tmdb_id,
      type: 'movie',
      year: torrentInfo.year,
      torrent_magnet: torrentInfo.torrent_magnet,
      torrent_hash: torrentInfo.torrent_hash,
      priority: priority
    };
    
    const videoId = addVideo(videoData);
    
    res.status(201).json({
      id: videoId,
      message: 'Movie added to queue via Radarr',
      video: getVideo(videoId),
      search_info: {
        quality: torrentInfo.quality,
        seeders: torrentInfo.seeders,
        size_gb: (torrentInfo.size / 1024 / 1024 / 1024).toFixed(2),
        indexer: torrentInfo.indexer
      }
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Add entire season pack - searches, downloads, and creates entries for all episodes
app.post('/api/season-pack', apiLimiter, async (req, res) => {
  try {
    const { title, tmdb_id, season } = req.body;
    
    if (!tmdb_id || !season) {
      return res.status(400).json({
        error: 'Missing required fields: tmdb_id, season'
      });
    }
    
    const { searchSeasonPackByTMDB } = await import('./seasonPackService.js');
    
    console.log(`📦 Season pack request: TMDB ${tmdb_id}, Season ${season}`);
    
    const result = await searchSeasonPackByTMDB(parseInt(tmdb_id), parseInt(season));
    
    res.status(201).json({
      success: true,
      message: `Season pack processed: ${result.created} episodes created, ${result.skipped} skipped`,
      ...result
    });
    
  } catch (error) {
    console.error('Season pack error:', error);
    res.status(500).json({ error: error.message });
  }
});

// * Add complete series - searches for S01-S05 packs and creates entries for ALL seasons
app.post('/api/complete-series', apiLimiter, async (req, res) => {
  try {
    const { title, tmdb_id } = req.body;
    
    if (!tmdb_id) {
      return res.status(400).json({
        error: 'Missing required field: tmdb_id'
      });
    }
    
    const { searchCompleteSeriesByTMDB } = await import('./seasonPackService.js');
    
    console.log(`📺 Complete series request: TMDB ${tmdb_id}`);
    
    const result = await searchCompleteSeriesByTMDB(parseInt(tmdb_id));
    
    res.status(201).json({
      success: true,
      message: `Complete series processed: ${result.created} episodes created across ${result.totalSeasons} seasons`,
      ...result
    });
    
  } catch (error) {
    console.error('Complete series error:', error);
    res.status(500).json({ error: error.message });
  }
});

// * Start processing a video (download + upload)
app.post('/api/videos/:id/process', authenticate, async (req, res) => {
  try {
    const videoId = parseInt(req.params.id);
    const video = getVideo(videoId);
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    if (video.status !== 'queued' && video.status !== 'failed') {
      return res.status(400).json({
        error: `Cannot process video with status: ${video.status}`
      });
    }
    
    // ! Seedbox-only mode - downloads handled by processQueue in index.js
    // * This endpoint just queues the video, processing happens automatically
    
    res.json({
      message: 'Processing started',
      videoId
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Cancel a download
app.post('/api/videos/:id/cancel', authenticate, (req, res) => {
  try {
    const videoId = parseInt(req.params.id);
    // ! Seedbox-only mode - no local cancel needed
    // const canceled = cancelDownload(videoId);
    
    // * Just mark as failed in database
    updateVideoStatus(videoId, 'failed', { error_message: 'Canceled by user' });
    
    if (true) {
      res.json({ message: 'Download canceled' });
    } else {
      res.status(404).json({ error: 'No active download found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Retry a failed video
app.post('/api/videos/:id/retry', authenticate, async (req, res) => {
  try {
    const videoId = parseInt(req.params.id);
    const video = getVideo(videoId);
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    // * Reset status
    updateVideoStatus(videoId, 'queued', {
      error_message: null,
      download_progress: 0,
      upload_progress: 0
    });
    
    res.json({ message: 'Video reset to queue' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Retry ALL failed videos
app.post('/api/videos/retry-all-failed', authenticate, strictLimiter, async (req, res) => {
  try {
    const failedVideos = getVideosByStatus('failed');
    
    if (failedVideos.length === 0) {
      return res.json({ 
        message: 'No failed videos to retry', 
        count: 0 
      });
    }
    
    // * Reset all failed videos to queued
    let retryCount = 0;
    for (const video of failedVideos) {
      updateVideoStatus(video.id, 'queued', {
        error_message: null,
        download_progress: 0,
        upload_progress: 0
      });
      retryCount++;
    }
    
    res.json({ 
      message: `Successfully reset ${retryCount} failed videos to queue`,
      count: retryCount
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Pause a video
app.post('/api/videos/:id/pause', authenticate, (req, res) => {
  try {
    const videoId = parseInt(req.params.id);
    const video = getVideo(videoId);
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    // ! Seedbox-only mode - no local pause needed
    // pauseTorrent(videoId);
    
    // * Update database
    pauseVideo(videoId);
    
    res.json({ message: 'Video paused' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Resume a video
app.post('/api/videos/:id/resume', authenticate, (req, res) => {
  try {
    const videoId = parseInt(req.params.id);
    const video = getVideo(videoId);
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    // ! Seedbox-only mode - no local resume needed
    // resumeTorrent(videoId);
    
    // * Update database
    resumeVideo(videoId);
    
    res.json({ message: 'Video resumed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Set video priority
app.post('/api/videos/:id/priority', authenticate, (req, res) => {
  try {
    const videoId = parseInt(req.params.id);
    const { priority } = req.body;
    
    if (priority === undefined || typeof priority !== 'number') {
      return res.status(400).json({ error: 'Priority must be a number' });
    }
    
    const video = getVideo(videoId);
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    setVideoPriority(videoId, priority);
    
    res.json({ message: `Priority set to ${priority}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Delete a video
app.delete('/api/videos/:id', authenticate, (req, res) => {
  try {
    const videoId = parseInt(req.params.id);
    const video = getVideo(videoId);
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    // ! Seedbox-only mode - no local cancel needed
    // cancelDownload(videoId);
    
    // * Delete from database
    deleteVideo(videoId);
    
    res.json({ message: 'Video deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Test FileMoon FTP connection
app.get('/api/filemoon/test', authenticate, async (req, res) => {
  try {
    const result = await testFTPConnection();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * List files on FileMoon FTP server
app.get('/api/filemoon/files', authenticate, async (req, res) => {
  try {
    const files = await listFileMoonFiles();
    res.json(files);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Search torrents via Jackett
app.get('/api/jackett/search', authenticate, async (req, res) => {
  try {
    const { title, year, type, season, episode } = req.query;
    
    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }
    
    let results;
    
    if (type === 'series' && season && episode) {
      results = await searchTVEpisode(title, parseInt(season), parseInt(episode));
    } else {
      results = await searchMovie(title, year);
    }
    
    res.json({
      query: { title, year, type, season, episode },
      count: results.length,
      results
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Auto-add best torrent from Jackett search
app.post('/api/jackett/auto-add', authenticate, strictLimiter, async (req, res) => {
  try {
    const { title, year, tmdb_id, type, season, episode, preferences } = req.body;
    
    if (!title || !type) {
      return res.status(400).json({ error: 'Title and type are required' });
    }
    
    // * Search via Jackett
    let results;
    if (type === 'series' && season && episode) {
      results = await searchTVEpisode(title, parseInt(season), parseInt(episode));
    } else {
      results = await searchMovie(title, year);
    }
    
    if (results.length === 0) {
      return res.status(404).json({ error: 'No torrents found' });
    }
    
    // * Select best torrent with search title for matching
    const searchTitleForMatch = year ? `${title} ${year}` : title;
    const bestTorrent = selectBestTorrent(results, {
      ...preferences,
      searchTitle: searchTitleForMatch
    });
    
    if (!bestTorrent) {
      return res.status(404).json({ error: 'No suitable torrent found' });
    }
    
    // * Add to database
    const videoId = addVideo({
      title: bestTorrent.title,
      tmdb_id,
      type,
      season,
      episode,
      torrent_magnet: bestTorrent.magnetUrl,
      torrent_hash: bestTorrent.infoHash
    });
    
    res.status(201).json({
      message: 'Best torrent added automatically',
      videoId,
      torrent: {
        title: bestTorrent.title,
        seeders: bestTorrent.seeders,
        size: (bestTorrent.size / 1024 / 1024 / 1024).toFixed(2) + ' GB',
        quality: bestTorrent.quality,
        resolution: bestTorrent.resolution,
        indexer: bestTorrent.indexer
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Test Jackett connection
app.get('/api/jackett/test', authenticate, async (req, res) => {
  try {
    const result = await testJackettConnection();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Get completed videos (for frontend integration)
// * PUBLIC ENDPOINT - No authentication required for streaming site
app.get('/api/completed', (req, res) => {
  try {
    const { tmdb_id, type, season, episode } = req.query;
    
    const filters = {
      status: 'completed',
      type,
      tmdb_id: tmdb_id ? parseInt(tmdb_id) : undefined
    };
    
    const videos = getAllVideos(filters);
    
    // * Filter by season/episode if provided
    let results = videos;
    if (season) {
      results = results.filter(v => v.season === parseInt(season));
    }
    if (episode) {
      results = results.filter(v => v.episode === parseInt(episode));
    }
    
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Get TV show season info from TMDB (episode count, etc.)
app.get('/api/tmdb/tv/:tmdb_id/season/:season', async (req, res) => {
  try {
    const tmdbId = parseInt(req.params.tmdb_id);
    const seasonNumber = parseInt(req.params.season);
    
    const { getSeasonDetails } = await import('./tmdbService.js');
    const seasonData = await getSeasonDetails(tmdbId, seasonNumber);
    
    if (!seasonData) {
      return res.status(404).json({
        error: 'Season not found on TMDB',
        tmdb_id: tmdbId,
        season: seasonNumber
      });
    }
    
    res.json({
      season_number: seasonData.season_number,
      episode_count: seasonData.episodes.length,
      name: seasonData.name,
      air_date: seasonData.air_date,
      overview: seasonData.overview,
      episodes: seasonData.episodes.map(ep => ({
        episode_number: ep.episode_number,
        name: ep.name,
        air_date: ep.air_date
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Search TV show on TMDB
app.get('/api/tmdb/tv/search', async (req, res) => {
  try {
    const { title } = req.query;
    
    if (!title) {
      return res.status(400).json({ error: 'Title parameter required' });
    }
    
    const { searchTVShow } = await import('./tmdbService.js');
    const show = await searchTVShow(title);
    
    if (!show) {
      return res.status(404).json({
        error: 'TV show not found on TMDB',
        title
      });
    }
    
    res.json({
      tmdb_id: show.id,
      name: show.name,
      first_air_date: show.first_air_date,
      overview: show.overview,
      number_of_seasons: show.number_of_seasons,
      number_of_episodes: show.number_of_episodes
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Get video embed URL by TMDB ID (simplified endpoint for streaming site)
// * PUBLIC ENDPOINT - Returns single video or null
app.get('/api/embed/:tmdb_id', async (req, res) => {
  try {
    const tmdb_id = parseInt(req.params.tmdb_id);
    const { type, season, episode } = req.query;
    
    const filters = {
      status: 'completed',
      tmdb_id,
      type: type || 'movie'
    };
    
    let videos = getAllVideos(filters);
    
    // * Filter by season/episode if provided (for TV shows)
    if (season) {
      videos = videos.filter(v => v.season === parseInt(season));
    }
    if (episode) {
      videos = videos.filter(v => v.episode === parseInt(episode));
    }
    
    if (videos.length === 0) {
      return res.status(404).json({
        error: 'Video not found',
        tmdb_id,
        message: 'This video has not been uploaded yet'
      });
    }
    
    // * Return the first match (or most recent if multiple)
    const video = videos.sort((a, b) => 
      new Date(b.completed_at) - new Date(a.completed_at)
    )[0];
    
    // * Return clean response for streaming site
    res.json({
      tmdb_id: video.tmdb_id,
      title: video.title,
      type: video.type,
      season: video.season,
      episode: video.episode,
      embed_url: await transformEmbedUrl(video),
      stream_url: video.seekstreaming_stream_url || video.filemoon_stream_url,
      file_size: video.file_size,
      completed_at: video.completed_at
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Get current configuration
app.get('/api/config', authenticate, (req, res) => {
  try {
    res.json({
      quality: {
        prefer: QUALITY.PREFER,
        min: QUALITY.MIN,
        max: QUALITY.MAX,
        avoidCAM: QUALITY.AVOID_CAM,
        avoidTS: QUALITY.AVOID_TS
      },
      sizeLimits: {
        maxGB: SIZE_LIMITS.MAX_GB,
        minGB: SIZE_LIMITS.MIN_GB
      },
      torrent: {
        minSeeders: TORRENT.MIN_SEEDERS,
        maxConnections: TORRENT.MAX_CONNECTIONS,
        uploadLimit: TORRENT.UPLOAD_LIMIT
      },
      download: {
        maxConcurrent: DOWNLOAD.MAX_CONCURRENT,
        autoDelete: DOWNLOAD.AUTO_DELETE
      },
      schedule: {
        enabled: SCHEDULE.ENABLED,
        startHour: SCHEDULE.START_HOUR,
        endHour: SCHEDULE.END_HOUR,
        range: getScheduleRange(),
        status: getScheduleStatus()
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Get schedule status
app.get('/api/schedule', authenticate, (req, res) => {
  try {
    res.json({
      enabled: SCHEDULE.ENABLED,
      startHour: SCHEDULE.START_HOUR,
      endHour: SCHEDULE.END_HOUR,
      range: getScheduleRange(),
      status: getScheduleStatus()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Trigger manual cleanup
app.post('/api/cleanup', authenticate, strictLimiter, async (req, res) => {
  try {
    runFullCleanup();
    res.json({ message: 'Cleanup triggered successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Refresh embed URL for a video (check FileMoon API for real file code)
app.post('/api/videos/:id/refresh-embed', authenticate, async (req, res) => {
  try {
    const videoId = parseInt(req.params.id);
    const video = getVideo(videoId);
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    if (video.status !== 'completed') {
      return res.status(400).json({ error: 'Video must be completed to refresh embed' });
    }
    
    // * Import the file info function (we'll need to export it)
    const { getFileInfo } = await import('./filemoonUploader.js');
    
    // * Try to get updated file info from FileMoon API
    const fileInfo = await getFileInfo(video.filemoon_id);
    
    if (fileInfo) {
      // * Update database with refreshed info
      updateVideoStatus(videoId, 'completed', {
        filemoon_id: fileInfo.filecode,
        filemoon_embed_url: `https://filemoon.sx/e/${fileInfo.filecode}`,
        filemoon_stream_url: `https://filemoon.sx/${fileInfo.filecode}`
      });
      
      addLog(videoId, 'REFRESHED', `Embed URL refreshed: ${fileInfo.filecode}`);
      
      res.json({
        message: 'Embed URL refreshed successfully',
        file_code: fileInfo.filecode,
        embed_url: `https://filemoon.sx/e/${fileInfo.filecode}`,
        canplay: fileInfo.canplay
      });
    } else {
      res.status(404).json({ error: 'Could not fetch file info from FileMoon API' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Error handler
// * Force retry a stuck/failed upload (with resume from last progress)
app.post('/api/videos/:id/retry-upload', authenticate, async (req, res) => {
  try {
    const video = getVideo(parseInt(req.params.id));
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    if (!video.file_path) {
      return res.status(400).json({ error: 'No file path - video not downloaded yet' });
    }
    
    console.log(`🔄 Manual retry requested for video ${video.id}: ${video.title}`);
    
    // * Reset to uploading status (keep upload_progress for resume)
    updateVideoStatus(video.id, 'uploading', {
      error_message: null,
      paused: false
    });
    
    addLog(video.id, 'RETRY_MANUAL', 'Manual retry triggered by user (will resume from last progress)');
    
    res.json({
      message: 'Upload retry triggered (will resume from last progress)',
      video: getVideo(video.id)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Direct upload API for Python script
app.post('/api/upload', async (req, res) => {
  try {
    const { videoId, filePath, title } = req.body;
    
    if (!videoId || !filePath || !title) {
      return res.status(400).json({ 
        error: 'Missing required fields: videoId, filePath, title' 
      });
    }
    
    const video = getVideo(parseInt(videoId));
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    if (video.status === 'uploading') {
      return res.status(409).json({ 
        error: 'Video is already being uploaded' 
      });
    }
    
    console.log(`🚀 Direct upload triggered for ${video.title} (ID: ${video.id})`);
    
    // Simply update status to uploading - the existing processUploads will pick it up
    updateVideoStatus(video.id, 'uploading', {
      upload_progress: 0
    });
    
    res.json({
      message: 'Upload status updated - will be processed by upload queue',
      videoId: video.id,
      title: video.title
    });
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// * Force FRESH upload from 0% (ignores partial uploads on server)
app.post('/api/videos/:id/retry-upload-fresh', authenticate, async (req, res) => {
  try {
    const video = getVideo(parseInt(req.params.id));
    
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }
    
    if (!video.file_path) {
      return res.status(400).json({ error: 'No file path - video not downloaded yet' });
    }
    
    console.log(`🔄 FRESH upload requested for video ${video.id}: ${video.title} (will restart from 0%)`);
    
    // * Reset to uploading status AND reset upload_progress to 0 (fresh upload)
    updateVideoStatus(video.id, 'uploading', {
      error_message: null,
      paused: false,
      upload_progress: 0  // ! Force fresh upload from 0%
    });
    
    addLog(video.id, 'RETRY_FRESH', 'Manual FRESH upload triggered by user (restart from 0%)');
    
    res.json({
      message: 'Fresh upload triggered (will restart from 0%)',
      video: getVideo(video.id),
      note: 'The system will delete any partial file on the server and upload fresh'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================================
// * PUBLIC STREAMING API (No Authentication) - Similar to 111movies.com
// ============================================================================

/**
 * Get movie by TMDB ID (public, no auth)
 * GET /public/movie/{tmdb_id}
 */
app.get('/public/movie/:id', async (req, res) => {
  try {
    const tmdbId = parseInt(req.params.id);
    
    if (isNaN(tmdbId)) {
      return res.status(400).json({
        error: 'Invalid ID',
        message: 'ID must be a numeric TMDB ID'
      });
    }
    
    const video = getAllVideos().find(v => 
      v.tmdb_id === tmdbId && 
      v.type === 'movie' &&
      v.status === 'completed' &&
      v.embed_url
    );
    
    if (!video) {
      return res.status(404).json({
        error: 'Movie not available',
        message: 'Movie is not in our library or not yet ready'
      });
    }
    
    res.json({
      id: video.tmdb_id,
      title: video.title,
      year: video.year,
      quality: video.quality,
      embed_url: await transformEmbedUrl(video),
      poster: video.poster_url,
      rating: video.imdb_rating
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get TV episode by TMDB ID, season, episode (public, no auth)
 * GET /public/tv/{tmdb_id}/{season}/{episode}
 */
app.get('/public/tv/:id/:season/:episode', async (req, res) => {
  try {
    const tmdbId = parseInt(req.params.id);
    const season = parseInt(req.params.season);
    const episode = parseInt(req.params.episode);
    
    if (isNaN(tmdbId) || isNaN(season) || isNaN(episode)) {
      return res.status(400).json({
        error: 'Invalid parameters',
        message: 'ID, season, and episode must be numbers'
      });
    }
    
    const video = getAllVideos().find(v =>
      v.tmdb_id === tmdbId &&
      (v.type === 'tv' || v.type === 'series') &&
      v.season === season &&
      v.episode === episode &&
      v.status === 'completed' &&
      (v.filemoon_embed_url || v.seekstreaming_embed_url)
    );
    
    if (!video) {
      return res.status(404).json({
        error: 'Episode not available',
        message: `S${season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')} is not in our library or not yet ready`
      });
    }
    
    res.json({
      id: video.tmdb_id,
      title: video.title,
      season,
      episode,
      quality: video.quality,
      embed_url: await transformEmbedUrl(video),
      poster: video.poster_url
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get all available movies (public, no auth)
 * GET /public/movies?page=1&limit=20&sort=recent
 */
app.get('/public/movies', async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const sort = req.query.sort || 'recent'; // * recent, title, rating
    const offset = (page - 1) * limit;
    
    const allVideos = getAllVideos();
    
    // * Filter available movies
    let movies = allVideos.filter(v =>
      v.type === 'movie' &&
      v.status === 'completed' &&
      v.filemoon_embed_url &&
      v.tmdb_id
    );
    
    // * Sort movies
    if (sort === 'title') {
      movies.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (sort === 'rating') {
      movies.sort((a, b) => (parseFloat(b.imdb_rating) || 0) - (parseFloat(a.imdb_rating) || 0));
    } else {
      // * Default: recent (by completion date)
      movies.sort((a, b) => new Date(b.completed_at || 0) - new Date(a.completed_at || 0));
    }
    
    const total = movies.length;
    const paginatedMovies = movies.slice(offset, offset + limit);
    
    // * Format response
    const results = await Promise.all(paginatedMovies.map(async v => ({
      id: v.tmdb_id,
      title: v.title,
      year: v.year,
      quality: v.quality,
      embed_url: await transformEmbedUrl(v),
      poster: v.poster_url,
      backdrop: v.backdrop_url,
      rating: v.imdb_rating,
      genres: v.genres ? JSON.parse(v.genres) : []
    })));
    
    res.json({
      success: true,
      total: total,
      page: page,
      limit: limit,
      total_pages: Math.ceil(total / limit),
      results: results
    });
    
  } catch (error) {
    console.error('❌ Error in /public/movies endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// * Redirect old /public/shows to /public/tv for backward compatibility
app.get('/public/shows', (req, res) => {
  const queryString = req.url.split('?')[1] || '';
  res.redirect(301, `/public/tv${queryString ? '?' + queryString : ''}`);
});

/**
 * Get all available TV shows (public, no auth)
 * GET /public/tv?page=1&limit=20
 */
app.get('/public/tv', async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const offset = (page - 1) * limit;
    
    const allVideos = getAllVideos();
    
    // * Group episodes by show
    const showsMap = new Map();
    
    const filteredVideos = allVideos.filter(v =>
      (v.type === 'tv' || v.type === 'series') &&
      v.status === 'completed' &&
      (v.seekstreaming_embed_url || v.filemoon_embed_url) &&
      v.tmdb_id &&
      v.season &&
      v.episode
    );

    // * Transform URLs in parallel
    const videosWithTransformedUrls = await Promise.all(
      filteredVideos.map(async v => ({
        ...v,
        transformed_embed_url: await transformEmbedUrl(v)
      }))
    );

    videosWithTransformedUrls.forEach(v => {
      const key = v.tmdb_id;

      if (!showsMap.has(key)) {
        showsMap.set(key, {
          id: v.tmdb_id,
          title: v.title,
          poster: v.poster_url,
          backdrop: v.backdrop_url,
          rating: v.imdb_rating,
          genres: v.genres ? JSON.parse(v.genres) : [],
          seasons: {}
        });
      }

      const show = showsMap.get(key);
      const seasonNum = parseInt(v.season);

      if (!show.seasons[seasonNum]) {
        show.seasons[seasonNum] = [];
      }

      show.seasons[seasonNum].push({
        episode: parseInt(v.episode),
        title: v.episode_title || `Episode ${v.episode}`,
        embed_url: v.transformed_embed_url
      });
    });
    
    // * Convert to array and sort seasons/episodes
    const shows = Array.from(showsMap.values()).map(show => {
      const sortedSeasons = {};
      Object.keys(show.seasons).sort((a, b) => parseInt(a) - parseInt(b)).forEach(seasonNum => {
        sortedSeasons[seasonNum] = show.seasons[seasonNum].sort((a, b) => a.episode - b.episode);
      });
      
      return {
        id: show.id,
        title: show.title,
        poster: show.poster,
        backdrop: show.backdrop,
        rating: show.rating,
        genres: show.genres,
        seasons: sortedSeasons,
        total_seasons: Object.keys(sortedSeasons).length,
        total_episodes: Object.values(sortedSeasons).reduce((sum, eps) => sum + eps.length, 0)
      };
    });
    
    const total = shows.length;
    const paginatedShows = shows.slice(offset, offset + limit);
    
    res.json({
      success: true,
      total: total,
      page: page,
      limit: limit,
      total_pages: Math.ceil(total / limit),
      results: paginatedShows
    });
    
  } catch (error) {
    console.error('❌ Error in /public/shows endpoint:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// * 🛡️ HEALTH CHECK ENDPOINTS
app.get('/api/health-check', authenticate, async (req, res) => {
  try {
    const result = await performHealthCheck();
    res.json(result);
  } catch (error) {
    res.status(500).json({
      error: 'Health check failed',
      message: error.message
    });
  }
});

app.post('/api/auto-cleanup', authenticate, strictLimiter, async (req, res) => {
  try {
    const cleaned = await autoCleanup();
    res.json({
      success: true,
      cleaned,
      message: `Auto-cleanup completed: ${cleaned} items cleaned`
    });
  } catch (error) {
    res.status(500).json({
      error: 'Auto-cleanup failed',
      message: error.message
    });
  }
});

// * 🛡️ FAILBACK ENDPOINTS
app.post('/api/videos/:id/failback', authenticate, strictLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { type, reason } = req.body;
    
    if (!type) {
      return res.status(400).json({
        error: 'Missing failback type'
      });
    }
    
    const result = await comprehensiveFailback(parseInt(id), type, reason || 'Manual failback');
    
    res.json({
      success: result.success,
      message: result.success ? 'Failback successful' : 'Failback failed',
      details: result
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failback failed',
      message: error.message
    });
  }
});

app.post('/api/videos/:id/torrent-failback', authenticate, strictLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const result = await torrentFailback(parseInt(id), reason || 'Manual torrent failback');
    
    res.json({
      success: result.success,
      message: result.success ? 'Torrent failback successful' : 'Torrent failback failed',
      details: result
    });
  } catch (error) {
    res.status(500).json({
      error: 'Torrent failback failed',
      message: error.message
    });
  }
});

app.post('/api/videos/:id/upload-failback', authenticate, strictLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const result = await uploadFailback(parseInt(id), reason || 'Manual upload failback');
    
    res.json({
      success: result.success,
      message: result.success ? 'Upload failback successful' : 'Upload failback failed',
      details: result
    });
  } catch (error) {
    res.status(500).json({
      error: 'Upload failback failed',
      message: error.message
    });
  }
});

app.post('/api/videos/:id/metadata-failback', authenticate, strictLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const result = await metadataFailback(parseInt(id), reason || 'Manual metadata failback');
    
    res.json({
      success: result.success,
      message: result.success ? 'Metadata failback successful' : 'Metadata failback failed',
      details: result
    });
  } catch (error) {
    res.status(500).json({
      error: 'Metadata failback failed',
      message: error.message
    });
  }
});

app.post('/api/videos/:id/intelligent-retry', authenticate, strictLimiter, async (req, res) => {
  try {
    const { id } = req.params;
    const { operation, maxRetries } = req.body;
    
    if (!operation) {
      return res.status(400).json({
        error: 'Missing operation parameter'
      });
    }
    
    const result = await intelligentRetry(parseInt(id), operation, maxRetries || 3);
    
    res.json({
      success: true,
      message: 'Intelligent retry scheduled',
      details: result
    });
  } catch (error) {
    res.status(500).json({
      error: 'Intelligent retry failed',
      message: error.message
    });
  }
});

// * Auto Movie Discovery API Endpoints
app.get('/api/auto-discovery/config', authenticate, async (req, res) => {
  try {
    const fs = (await import('fs')).promises;
    const path = await import('path');
    const configPath = path.join(process.cwd(), 'auto-discovery-config.json');

    try {
      const configData = await fs.readFile(configPath, 'utf8');
      const config = JSON.parse(configData);
      res.json(config);
    } catch (error) {
      // Return default config if file doesn't exist
      res.json({
        enabled: false,
        movies_per_run: 10,
        min_vote_average: 7.0,
        min_vote_count: 1000,
        priority: 5,
        last_run: null,
        total_added: 0
      });
    }
  } catch (error) {
    res.status(500).json({
      error: 'Failed to load config',
      message: error.message
    });
  }
});

app.post('/api/auto-discovery/toggle', authenticate, async (req, res) => {
  try {
    const fs = (await import('fs')).promises;
    const path = await import('path');
    const configPath = path.join(process.cwd(), 'auto-discovery-config.json');
    const { enabled } = req.body;

    // Load existing config or create new one
    let config;
    try {
      const configData = await fs.readFile(configPath, 'utf8');
      config = JSON.parse(configData);
    } catch (error) {
      config = {
        enabled: false,
        movies_per_run: 10,
        min_vote_average: 7.0,
        min_vote_count: 1000,
        priority: 5,
        last_run: null,
        total_added: 0
      };
    }

    // Update enabled status
    config.enabled = enabled;

    // Save config
    await fs.writeFile(configPath, JSON.stringify(config, null, 2));

    res.json({
      success: true,
      message: `Auto-discovery ${enabled ? 'enabled' : 'disabled'}`,
      config
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to toggle auto-discovery',
      message: error.message
    });
  }
});

app.post('/api/auto-discovery/run', authenticate, strictLimiter, async (req, res) => {
  try {
    const { spawn } = await import('child_process');
    const path = await import('path');

    const scriptPath = path.join(process.cwd(), 'auto-movie-discovery.py');

    // Run the Python script
    const python = spawn('python3', [scriptPath]);

    let output = '';
    let errorOutput = '';

    python.stdout.on('data', (data) => {
      output += data.toString();
    });

    python.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    python.on('close', (code) => {
      if (code === 0) {
        // Parse output to extract added count
        const addedMatch = output.match(/Successfully added: (\d+)/);
        const failedMatch = output.match(/Failed: (\d+)/);
        const addedCount = addedMatch ? parseInt(addedMatch[1]) : 0;
        const failedCount = failedMatch ? parseInt(failedMatch[1]) : 0;

        // Extract movie titles from output
        const movieMatches = output.match(/\[\d+\/\d+\] (.+?) \((\d{4}|\d{4}-\d{2}-\d{2}|N\/A)\)/g);
        const movies = movieMatches ? movieMatches.map(match => {
          const titleMatch = match.match(/\] (.+?) \(/);
          const yearMatch = match.match(/\((\d{4})/);
          return {
            title: titleMatch ? titleMatch[1] : 'Unknown',
            year: yearMatch ? yearMatch[1] : 'N/A'
          };
        }) : [];

        res.json({
          success: true,
          added: addedCount,
          failed: failedCount,
          movies: movies,
          output: output
        });
      } else {
        res.status(500).json({
          error: 'Discovery script failed',
          message: errorOutput || output,
          code: code
        });
      }
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed to run discovery',
      message: error.message
    });
  }
});

app.use((err, req, res, next) => {
  console.error('API Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

export function startServer() {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 FileMoon Uploader API running on port ${PORT}`);
    console.log(`📊 Dashboard: http://0.0.0.0:${PORT}`);
    console.log(`📊 Health check: http://0.0.0.0:${PORT}/health`);
  });
}

export default app;

