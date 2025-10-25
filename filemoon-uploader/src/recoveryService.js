/**
 * 🛠️ Stuck Video Recovery Service
 *
 * Automatically detects and fixes stuck videos in the processing pipeline
 * Prevents future deadlocks and resource lock issues
 */

import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import dotenv from 'dotenv';

dotenv.config();

const DB_PATH = process.env.DATABASE_PATH?.replace('.json', '.db') || './server/database/videos.db';

export class RecoveryService {
  constructor(dbPath = DB_PATH) {
    this.dbPath = dbPath;
    this.db = null;
  }

  initialize() {
    // Ensure database directory exists
    const dbDir = dirname(this.dbPath);
    if (!existsSync(dbDir)) {
      mkdirSync(dbDir, { recursive: true });
    }

    this.db = new Database(this.dbPath);
  }

  /**
   * Detect videos stuck in 'processing' status for too long
   */
  detectStuckProcessingVideos(maxProcessingMinutes = 60) {
    const stmt = this.db.prepare(`
      SELECT id, title, status, updated_at, error_message
      FROM videos
      WHERE status = 'processing'
      AND datetime(updated_at) < datetime('now', '-${maxProcessingMinutes} minutes')
      ORDER BY updated_at ASC
    `);

    const stuckVideos = stmt.all();
    console.log(`🔍 Found ${stuckVideos.length} videos stuck in processing for > ${maxProcessingMinutes} minutes`);

    return stuckVideos;
  }

  /**
   * Detect videos with 'waiting' status that are actually stuck
   */
  detectStuckWaitingVideos(maxWaitingMinutes = 30) {
    const stmt = this.db.prepare(`
      SELECT id, title, status, updated_at, error_message
      FROM videos
      WHERE error_message LIKE '%Waiting for season pack master%'
         OR error_message LIKE '%delegating to master video%'
         OR error_message LIKE '%master to complete%'
      AND datetime(updated_at) < datetime('now', '-${maxWaitingMinutes} minutes')
      ORDER BY updated_at ASC
    `);

    const stuckVideos = stmt.all();
    console.log(`🔍 Found ${stuckVideos.length} videos stuck waiting for master`);

    return stuckVideos;
  }

  /**
   * Detect videos without torrent hashes that are stuck
   */
  detectHashlessVideos() {
    const stmt = this.db.prepare(`
      SELECT id, title, status, torrent_hash, updated_at
      FROM videos
      WHERE (torrent_hash IS NULL OR torrent_hash = '')
      AND status IN ('queued', 'processing')
      ORDER BY updated_at ASC
    `);

    const hashlessVideos = stmt.all();
    console.log(`🔍 Found ${hashlessVideos.length} videos without torrent hashes`);

    return hashlessVideos;
  }

  /**
   * Reset stuck videos to 'queued' status
   */
  resetStuckVideo(videoId, reason = 'Stuck in processing') {
    const stmt = this.db.prepare(`
      UPDATE videos
      SET status = 'queued',
          error_message = NULL,
          updated_at = datetime('now')
      WHERE id = ?
    `);

    const result = stmt.run(videoId);

    if (result.changes > 0) {
      console.log(`✅ Reset video ${videoId} to queued - Reason: ${reason}`);
      return true;
    }

    return false;
  }

  /**
   * Bulk reset stuck videos
   */
  resetStuckVideos(videoIds, reason = 'Bulk recovery') {
    if (videoIds.length === 0) return 0;

    const placeholders = videoIds.map(() => '?').join(',');
    const stmt = this.db.prepare(`
      UPDATE videos
      SET status = 'queued',
          error_message = NULL,
          updated_at = datetime('now')
      WHERE id IN (${placeholders})
    `);

    const result = stmt.run(videoIds);
    console.log(`✅ Bulk reset ${result.changes} videos to queued - Reason: ${reason}`);

    return result.changes;
  }

  /**
   * Detect and fix deadlocks (multiple videos sharing same torrent hash)
   */
  detectAndFixDeadlocks() {
    const stmt = this.db.prepare(`
      SELECT torrent_hash, COUNT(*) as count, GROUP_CONCAT(id) as video_ids
      FROM videos
      WHERE torrent_hash IS NOT NULL
      AND torrent_hash != ''
      AND status IN ('processing', 'queued')
      GROUP BY torrent_hash
      HAVING count > 10
      ORDER BY count DESC
    `);

    const potentialDeadlocks = stmt.all();

    if (potentialDeadlocks.length > 0) {
      console.log(`🚨 Found ${potentialDeadlocks.length} potential deadlocks:`);

      for (const deadlock of potentialDeadlocks) {
        console.log(`   Torrent hash: ${deadlock.torrent_hash.substring(0, 16)}... - ${deadlock.count} videos`);

        // Reset all but the lowest ID video to queued
        const videoIds = deadlock.video_ids.split(',').map(id => parseInt(id.trim()));
        const masterVideo = Math.min(...videoIds);
        const videosToReset = videoIds.filter(id => id !== masterVideo);

        if (videosToReset.length > 0) {
          this.resetStuckVideos(videosToReset, `Deadlock prevention - master: ${masterVideo}`);
        }
      }
    }

    return potentialDeadlocks.length;
  }

  /**
   * Perform comprehensive recovery
   */
  performRecovery() {
    console.log(`🔧 Starting comprehensive recovery process...`);

    let totalFixed = 0;

    // 1. Fix stuck processing videos
    const stuckProcessing = this.detectStuckProcessingVideos();
    if (stuckProcessing.length > 0) {
      const processingIds = stuckProcessing.map(v => v.id);
      totalFixed += this.resetStuckVideos(processingIds, 'Stuck in processing > 60min');
    }

    // 2. Fix stuck waiting videos
    const stuckWaiting = this.detectStuckWaitingVideos();
    if (stuckWaiting.length > 0) {
      const waitingIds = stuckWaiting.map(v => v.id);
      totalFixed += this.resetStuckVideos(waitingIds, 'Stuck waiting for master > 30min');
    }

    // 3. Fix hashless videos
    const hashlessVideos = this.detectHashlessVideos();
    if (hashlessVideos.length > 0) {
      const hashlessIds = hashlessVideos.map(v => v.id);
      totalFixed += this.resetStuckVideos(hashlessIds, 'Missing torrent hash');
    }

    // 4. Fix deadlocks
    const deadlocksFixed = this.detectAndFixDeadlocks();
    totalFixed += deadlocksFixed;

    console.log(`✅ Recovery complete - Fixed ${totalFixed} videos`);

    return {
      stuckProcessing: stuckProcessing.length,
      stuckWaiting: stuckWaiting.length,
      hashlessVideos: hashlessVideos.length,
      deadlocksFixed,
      totalFixed
    };
  }

  /**
   * Run recovery automatically on schedule
   */
  startAutoRecovery(intervalMinutes = 15) {
    console.log(`⏰ Starting auto-recovery service - runs every ${intervalMinutes} minutes`);

    const runRecovery = () => {
      try {
        console.log(`🔄 Running scheduled recovery...`);
        this.performRecovery();
      } catch (error) {
        console.error(`❌ Auto-recovery failed:`, error.message);
      }
    };

    // Run immediately
    runRecovery();

    // Schedule regular runs
    setInterval(runRecovery, intervalMinutes * 60 * 1000);
  }

  /**
   * Get system health report
   */
  getHealthReport() {
    const stmt = this.db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'queued' THEN 1 ELSE 0 END) as queued,
        SUM(CASE WHEN status = 'downloading' THEN 1 ELSE 0 END) as downloading,
        SUM(CASE WHEN status = 'uploading' THEN 1 ELSE 0 END) as uploading,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
        SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing,
        SUM(CASE WHEN torrent_hash IS NULL OR torrent_hash = '' THEN 1 ELSE 0 END) as hashless,
        SUM(CASE WHEN error_message LIKE '%Waiting for%' THEN 1 ELSE 0 END) as waiting
      FROM videos
    `);

    const stats = stmt.get();

    return stats;
  }

  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

/**
 * Run recovery service as standalone script
 */
function runRecoveryService() {
  const recovery = new RecoveryService();

  try {
    recovery.initialize();

    // Get health report
    const health = recovery.getHealthReport();
    console.log(`📊 System Health Report:`);
    console.log(`   Total: ${health.total} | Queued: ${health.queued} | Processing: ${health.processing}`);
    console.log(`   Downloading: ${health.downloading} | Uploading: ${health.uploading} | Completed: ${health.completed}`);
    console.log(`   Failed: ${health.failed} | Hashless: ${health.hashless} | Waiting: ${health.waiting}`);

    // Perform recovery
    const results = recovery.performRecovery();

    console.log(`🎯 Recovery Results:`);
    console.log(`   Stuck Processing: ${results.stuckProcessing}`);
    console.log(`   Stuck Waiting: ${results.stuckWaiting}`);
    console.log(`   Hashless Videos: ${results.hashlessVideos}`);
    console.log(`   Deadlocks Fixed: ${results.deadlocksFixed}`);
    console.log(`   Total Fixed: ${results.totalFixed}`);

  } catch (error) {
    console.error(`❌ Recovery service error:`, error);
  } finally {
    recovery.close();
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runRecoveryService();
}

export default RecoveryService;