/**
 * 🧹 Enhanced Auto-Cleanup Service
 *
 * Intelligent cleanup system that prevents disk space issues
 * while optimizing for performance and reliability
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import dotenv from 'dotenv';

dotenv.config();

const DB_PATH = process.env.DATABASE_PATH?.replace('.json', '.db') || './server/database/videos.db';
const TORRENTS_DIR = './server/torrents';

export class EnhancedCleanupService {
  constructor() {
    this.db = null;
    this.config = {
      // Disk space thresholds
      diskThresholdWarning: 75,  // 75% - start cleanup
      diskThresholdCritical: 85, // 85% - aggressive cleanup
      diskThresholdEmergency: 95, // 95% - emergency cleanup

      // Cleanup targets
      keepRecentCompleted: 24,    // Keep completed files for 24 hours
      keepRecentFailed: 6,        // Keep failed files for 6 hours
      maxFileAge: 48,             // Delete files older than 48 hours
      maxCleanupFiles: 50,        // Maximum files to delete per run

      // Schedule settings
      checkInterval: 5 * 60 * 1000,  // Check every 5 minutes
      deepCleanInterval: 60 * 60 * 1000, // Deep clean every hour

      // File patterns to prioritize for cleanup
      cleanupPriority: [
        '*.mkv', '*.mp4', '*.avi', '*.webm',  // Video files first
        '*.torrent',                          // Torrent files second
        '*.part', '*.temp', '*.tmp'          // Temporary files third
      ]
    };

    this.stats = {
      lastRun: null,
      totalCleaned: 0,
      totalSpaceFreed: 0,
      cleanupRuns: 0,
      emergencyRuns: 0
    };

    this.isRunning = false;
  }

  initialize() {
    // Ensure database directory exists
    const dbDir = dirname(DB_PATH);
    if (!existsSync(dbDir)) {
      mkdirSync(dbDir, { recursive: true });
    }

    this.db = new Database(DB_PATH);
    console.log('🧹 Enhanced cleanup service initialized');
  }

  /**
   * Get current disk usage
   */
  getDiskUsage() {
    try {
      const stats = fs.statSync(TORRENTS_DIR);
      // This is a simplified approach - in production, use proper disk space checking
      return {
        path: TORRENTS_DIR,
        usagePercent: 0, // Would need actual disk space API
        freeSpaceGB: 0,
        totalSpaceGB: 0
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Get detailed file analysis
   */
  async analyzeFiles() {
    const analysis = {
      totalFiles: 0,
      totalSize: 0,
      byType: {},
      byAge: {
        recent: { count: 0, size: 0 },    // < 6 hours
        medium: { count: 0, size: 0 },    // 6-24 hours
        old: { count: 0, size: 0 }        // > 24 hours
      },
      candidates: []  // Files that can be safely deleted
    };

    if (!existsSync(TORRENTS_DIR)) {
      return analysis;
    }

    const now = Date.now();
    const files = fs.readdirSync(TORRENTS_DIR);

    for (const file of files) {
      const filePath = path.join(TORRENTS_DIR, file);

      try {
        const stats = fs.statSync(filePath);
        if (!stats.isFile()) continue;

        const fileSize = stats.size;
        const fileAge = (now - stats.mtime.getTime()) / (1000 * 60 * 60); // hours

        analysis.totalFiles++;
        analysis.totalSize += fileSize;

        // Categorize by type
        const ext = path.extname(file).toLowerCase();
        if (!analysis.byType[ext]) {
          analysis.byType[ext] = { count: 0, size: 0 };
        }
        analysis.byType[ext].count++;
        analysis.byType[ext].size += fileSize;

        // Categorize by age
        if (fileAge < 6) {
          analysis.byAge.recent.count++;
          analysis.byAge.recent.size += fileSize;
        } else if (fileAge < 24) {
          analysis.byAge.medium.count++;
          analysis.byAge.medium.size += fileSize;
        } else {
          analysis.byAge.old.count++;
          analysis.byAge.old.size += fileSize;
        }

        // Check if file is cleanup candidate
        if (this.isCleanupCandidate(file, filePath, stats, fileAge)) {
          analysis.candidates.push({
            file,
            path: filePath,
            size: fileSize,
            age: fileAge,
            ageCategory: fileAge < 6 ? 'recent' : fileAge < 24 ? 'medium' : 'old',
            reason: this.getCleanupReason(file, fileAge, stats)
          });
        }

      } catch (error) {
        console.warn(`⚠️  Error analyzing file ${file}:`, error.message);
      }
    }

    // Sort candidates by priority (largest files first, then oldest)
    analysis.candidates.sort((a, b) => {
      if (a.ageCategory !== b.ageCategory) {
        const priorityOrder = { old: 3, medium: 2, recent: 1 };
        return priorityOrder[b.ageCategory] - priorityOrder[a.ageCategory];
      }
      return b.size - a.size; // Largest files first
    });

    return analysis;
  }

  /**
   * Check if file is a cleanup candidate
   */
  isCleanupCandidate(filename, filePath, stats, ageHours) {
    // Don't delete very recent files
    if (ageHours < 2) return false;

    // Check file patterns
    const isVideoFile = /\.(mkv|mp4|avi|webm|mov|flv|wmv)$/i.test(filename);
    const isTempFile = /\.(part|temp|tmp|downloading)$/i.test(filename);
    const isTorrentFile = /\.torrent$/i.test(filename);

    // Get video info from database
    const videoInfo = this.getVideoInfo(filename);

    if (isVideoFile && videoInfo) {
      // Video files - check completion status
      if (videoInfo.status === 'completed' && ageHours > this.config.keepRecentCompleted) {
        return true;
      }
      if (videoInfo.status === 'failed' && ageHours > this.config.keepRecentFailed) {
        return true;
      }
      if (videoInfo.status === 'uploading' && ageHours > 12) {
        return true; // Stuck uploads
      }
    }

    // Temporary files - delete if older than 2 hours
    if (isTempFile && ageHours > 2) {
      return true;
    }

    // Torrent files - delete if older than 24 hours and video is completed
    if (isTorrentFile && ageHours > 24 && videoInfo?.status === 'completed') {
      return true;
    }

    // Very old files - delete regardless of status
    if (ageHours > this.config.maxFileAge) {
      return true;
    }

    return false;
  }

  /**
   * Get cleanup reason for file
   */
  getCleanupReason(filename, ageHours, videoInfo) {
    if (ageHours > this.config.maxFileAge) {
      return `Very old file (${Math.round(ageHours)}h)`;
    }

    if (videoInfo) {
      switch (videoInfo.status) {
        case 'completed':
          return `Completed video (${Math.round(ageHours)}h ago)`;
        case 'failed':
          return `Failed video (${Math.round(ageHours)}h ago)`;
        case 'uploading':
          return ageHours > 12 ? `Stuck upload (${Math.round(ageHours)}h)` : `Currently uploading`;
        default:
          return `Video status: ${videoInfo.status}`;
      }
    }

    if (/\.(part|temp|tmp|downloading)$/i.test(filename)) {
      return `Temporary file`;
    }

    if (/\.torrent$/i.test(filename)) {
      return `Torrent file (${Math.round(ageHours)}h old)`;
    }

    return `General cleanup (${Math.round(ageHours)}h old)`;
  }

  /**
   * Get video info from database
   */
  getVideoInfo(filename) {
    try {
      const stmt = this.db.prepare(`
        SELECT id, title, status, file_path, created_at, updated_at
        FROM videos
        WHERE file_path LIKE ? OR title LIKE ?
        LIMIT 1
      `);

      const likePattern = `%${filename}%`;
      return stmt.get(likePattern, likePattern);
    } catch (error) {
      console.warn('⚠️  Error getting video info:', error.message);
      return null;
    }
  }

  /**
   * Perform intelligent cleanup
   */
  async performCleanup(forceLevel = 'normal') {
    if (this.isRunning) {
      console.log('⚠️  Cleanup already running, skipping...');
      return { skipped: true, reason: 'Already running' };
    }

    this.isRunning = true;
    const startTime = Date.now();

    try {
      console.log(`🧹 Starting enhanced cleanup (Level: ${forceLevel})...`);

      const analysis = await this.analyzeFiles();
      const candidates = this.selectCleanupCandidates(analysis, forceLevel);

      if (candidates.length === 0) {
        console.log('✅ No cleanup candidates found');
        return {
          success: true,
          cleaned: 0,
          spaceFreed: 0,
          duration: Date.now() - startTime
        };
      }

      console.log(`📊 Found ${candidates.length} cleanup candidates`);

      // Perform cleanup
      const results = await this.deleteFiles(candidates);

      // Update statistics
      this.stats.lastRun = new Date();
      this.stats.totalCleaned += results.cleaned;
      this.stats.totalSpaceFreed += results.spaceFreed;
      this.stats.cleanupRuns++;

      if (forceLevel === 'emergency') {
        this.stats.emergencyRuns++;
      }

      console.log(`✅ Cleanup completed:`);
      console.log(`   🗑️  Files deleted: ${results.cleaned}`);
      console.log(`   💾 Space freed: ${(results.spaceFreed / 1024 / 1024).toFixed(2)} MB`);
      console.log(`   ⏱️  Duration: ${Date.now() - startTime}ms`);

      return results;

    } catch (error) {
      console.error('❌ Cleanup failed:', error);
      return { success: false, error: error.message };
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Select cleanup candidates based on level
   */
  selectCleanupCandidates(analysis, level) {
    let candidates = [...analysis.candidates];
    let maxFiles = this.config.maxCleanupFiles;

    switch (level) {
      case 'gentle':
        maxFiles = Math.floor(maxFiles * 0.3);
        // Only take very old files and failed videos
        candidates = candidates.filter(c =>
          c.ageCategory === 'old' || c.reason.includes('Failed video')
        );
        break;

      case 'normal':
        // Standard cleanup rules
        break;

      case 'aggressive':
        maxFiles = Math.floor(maxFiles * 1.5);
        // Include more recent files, but not the very latest
        candidates = candidates.filter(c => c.age > 4);
        break;

      case 'emergency':
        maxFiles = candidates.length;
        // Delete almost everything except very recent uploads
        candidates = candidates.filter(c => c.age > 1);
        break;
    }

    return candidates.slice(0, maxFiles);
  }

  /**
   * Delete files safely with logging
   */
  async deleteFiles(candidates) {
    let cleaned = 0;
    let spaceFreed = 0;
    const errors = [];

    for (const candidate of candidates) {
      try {
        // Double-check file exists and is safe to delete
        if (!existsSync(candidate.path)) {
          console.log(`ℹ️  File already deleted: ${candidate.file}`);
          continue;
        }

        // Check if file is being used (basic check)
        const stats = fs.statSync(candidate.path);
        const now = Date.now();
        const recentAccess = (now - stats.atime.getTime()) < (5 * 60 * 1000); // 5 minutes

        if (recentAccess) {
          console.log(`⚠️  Skipping recently accessed file: ${candidate.file}`);
          continue;
        }

        // Delete file
        fs.unlinkSync(candidate.path);
        cleaned++;
        spaceFreed += candidate.size;

        console.log(`🗑️  Deleted: ${candidate.file} (${(candidate.size / 1024 / 1024).toFixed(2)} MB) - ${candidate.reason}`);

      } catch (error) {
        console.error(`❌ Failed to delete ${candidate.file}:`, error.message);
        errors.push({ file: candidate.file, error: error.message });
      }
    }

    return {
      success: true,
      cleaned,
      spaceFreed,
      errors: errors.length > 0 ? errors : undefined
    };
  }

  /**
   * Start automated cleanup service
   */
  startAutomatedCleanup() {
    console.log('🤖 Starting automated cleanup service...');
    console.log(`   Check interval: ${this.config.checkInterval / 1000}s`);
    console.log(`   Deep clean interval: ${this.config.deepCleanInterval / 1000}s`);

    // Regular checks
    setInterval(async () => {
      try {
        const diskUsage = this.getDiskUsage();

        let cleanupLevel = 'gentle';
        if (diskUsage.usagePercent > this.config.diskThresholdEmergency) {
          cleanupLevel = 'emergency';
          console.log('🚨 Emergency cleanup triggered!');
        } else if (diskUsage.usagePercent > this.config.diskThresholdCritical) {
          cleanupLevel = 'aggressive';
          console.log('⚠️  Aggressive cleanup triggered!');
        } else if (diskUsage.usagePercent > this.config.diskThresholdWarning) {
          cleanupLevel = 'normal';
          console.log('📊 Normal cleanup triggered');
        }

        await this.performCleanup(cleanupLevel);

      } catch (error) {
        console.error('❌ Automated cleanup error:', error);
      }
    }, this.config.checkInterval);

    // Deep cleaning
    setInterval(async () => {
      try {
        console.log('🔍 Running deep cleanup analysis...');
        await this.performCleanup('normal');
      } catch (error) {
        console.error('❌ Deep cleanup error:', error);
      }
    }, this.config.deepCleanInterval);
  }

  /**
   * Get cleanup statistics
   */
  getStats() {
    return {
      ...this.stats,
      config: this.config,
      isRunning: this.isRunning
    };
  }

  /**
   * Manual cleanup trigger
   */
  async triggerCleanup(level = 'normal') {
    console.log(`🔧 Manual cleanup triggered (Level: ${level})`);
    return await this.performCleanup(level);
  }

  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

export default EnhancedCleanupService;