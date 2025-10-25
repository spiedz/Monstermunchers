/**
 * Database Module - SQLite (ACID-compliant, reliable, fast)
 * Replaces the problematic JSON file-based database
 */

/**
 * PRODUCTION DATABASE - SQLite
 * This is the active database module. The old JSON database is backed up as database-json.js.backup
 */

import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import dotenv from 'dotenv';

dotenv.config();

const DB_PATH = process.env.DATABASE_PATH?.replace('.json', '.db') || './server/database/videos.db';

// * Ensure database directory exists
const dbDir = dirname(DB_PATH);
if (!existsSync(dbDir)) {
  mkdirSync(dbDir, { recursive: true });
}

// * Initialize SQLite connection
let db = null;

/**
 * Initialize database connection and schema
 */
export function initDatabase() {
  console.log('📊 Initializing SQLite database...');
  
  try {
    db = new Database(DB_PATH);
    
    // * Enable WAL mode for better concurrency
    db.pragma('journal_mode = WAL');
    
    // * Create tables
    createTables();
    
    console.log('✅ Database initialized successfully');
    console.log(`📊 Database path: ${DB_PATH}`);
    
    // * Log current stats
    const stats = db.prepare('SELECT COUNT(*) as count FROM videos').get();
    console.log(`📊 Loaded ${stats.count} videos from database`);
  } catch (error) {
    console.error('❌ Database initialization failed:', error.message);
    throw error;
  }
}

// * Auto-initialize on module import
initDatabase();

/**
 * Create database tables
 */
function createTables() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      tmdb_id INTEGER,
      type TEXT DEFAULT 'movie',
      season INTEGER,
      episode INTEGER,
      torrent_magnet TEXT,
      torrent_hash TEXT,
      status TEXT DEFAULT 'queued',
      download_progress REAL DEFAULT 0,
      upload_progress REAL DEFAULT 0,
      file_path TEXT,
      file_size INTEGER,
      filemoon_id TEXT,
      filemoon_embed_url TEXT,
      filemoon_stream_url TEXT,
      seedbox_status TEXT,
      error_message TEXT,
      priority INTEGER DEFAULT 0,
      added_at TEXT DEFAULT (datetime('now')),
      started_at TEXT,
      updated_at TEXT DEFAULT (datetime('now')),
      completed_at TEXT,
      retry_count INTEGER DEFAULT 0
    );
    
    CREATE INDEX IF NOT EXISTS idx_status ON videos(status);
    CREATE INDEX IF NOT EXISTS idx_priority ON videos(priority DESC, added_at ASC);
    CREATE INDEX IF NOT EXISTS idx_tmdb_id ON videos(tmdb_id);
    CREATE INDEX IF NOT EXISTS idx_hash ON videos(torrent_hash);
    
    CREATE TABLE IF NOT EXISTS logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id INTEGER,
      level TEXT,
      message TEXT,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    );
    
    CREATE INDEX IF NOT EXISTS idx_logs_video ON logs(video_id);
    CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON logs(timestamp DESC);
  `);
}

/**
 * Add a new video
 */
export function addVideo(videoData) {
  const stmt = db.prepare(`
    INSERT INTO videos (
      title, tmdb_id, type, season, episode, torrent_magnet,
      torrent_hash, status, priority, file_path, seedbox_status, error_message
    ) VALUES (
      @title, @tmdb_id, @type, @season, @episode, @torrent_magnet,
      @torrent_hash, @status, @priority, @file_path, @seedbox_status, @error_message
    )
  `);

  const info = stmt.run({
    title: videoData.title,
    tmdb_id: videoData.tmdb_id || null,
    type: videoData.type || 'movie',
    season: videoData.season || null,
    episode: videoData.episode || null,
    torrent_magnet: videoData.torrent_magnet || null,
    torrent_hash: videoData.torrent_hash || null,
    status: videoData.status || 'queued',
    priority: videoData.priority || 0,
    file_path: videoData.file_path || null,
    seedbox_status: videoData.seedbox_status || null,
    error_message: videoData.notes || videoData.error_message || null
  });

  return info.lastInsertRowid;
}

/**
 * Update video
 */
export function updateVideo(videoId, updates) {
  const fields = [];
  const values = { id: videoId };
  
  for (const [key, value] of Object.entries(updates)) {
    fields.push(`${key} = @${key}`);
    values[key] = value;
  }
  
  fields.push('updated_at = CURRENT_TIMESTAMP');
  
  const stmt = db.prepare(`
    UPDATE videos 
    SET ${fields.join(', ')}
    WHERE id = @id
  `);
  
  stmt.run(values);
}

/**
 * Update video status (alias for backwards compatibility)
 */
export function updateVideoStatus(videoId, status, additionalData = {}) {
  updateVideo(videoId, { status, ...additionalData });
}

/**
 * Get video by ID
 */
export function getVideo(videoId) {
  const stmt = db.prepare('SELECT * FROM videos WHERE id = ?');
  return stmt.get(videoId);
}

/**
 * Get all videos with optional filters
 */
export function getAllVideos(filters = {}) {
  let query = 'SELECT * FROM videos WHERE 1=1';
  const params = [];
  
  if (filters.status) {
    query += ' AND status = ?';
    params.push(filters.status);
  }
  
  if (filters.type) {
    query += ' AND type = ?';
    params.push(filters.type);
  }
  
  if (filters.tmdb_id) {
    query += ' AND tmdb_id = ?';
    params.push(filters.tmdb_id);
  }

  if (filters.has_tmdb_id) {
    query += ' AND tmdb_id IS NOT NULL';
  }

  if (filters.has_embed_url) {
    query += ' AND filemoon_embed_url IS NOT NULL';
  }

  // * Add ordering
  query += ' ORDER BY priority DESC, added_at ASC';

  // * Add limit and offset if specified
  if (filters.limit) {
    query += ' LIMIT ?';
    params.push(filters.limit);

    if (filters.offset !== undefined && filters.offset !== null) {
      query += ' OFFSET ?';
      params.push(filters.offset);
    }
  }

  const stmt = db.prepare(query);
  return stmt.all(...params);
}

/**
 * Get videos by status with limit
 */
export function getVideosByStatus(status, limit = 50) {
  const stmt = db.prepare(`
    SELECT * FROM videos 
    WHERE status = ? 
    ORDER BY priority DESC, added_at ASC 
    LIMIT ?
  `);
  return stmt.all(status, limit);
}

/**
 * Delete video
 */
export function deleteVideo(videoId) {
  // * SQLite will automatically delete associated logs via CASCADE
  const stmt = db.prepare('DELETE FROM videos WHERE id = ?');
  const info = stmt.run(videoId);
  
  if (info.changes === 0) {
    throw new Error(`Video ${videoId} not found`);
  }
}

/**
 * Get statistics
 */
export function getStats() {
  const total = db.prepare('SELECT COUNT(*) as count FROM videos').get();
  const byStatus = db.prepare(`
    SELECT status, COUNT(*) as count 
    FROM videos 
    GROUP BY status
  `).all();
  
  // * Build stats object with all possible statuses
  const stats = {
    total: total.count,
    queued: 0,
    downloading: 0,
    uploading: 0,
    completed: 0,
    failed: 0,
    paused: 0
  };
  
  // * Fill in actual counts
  byStatus.forEach(row => {
    stats[row.status] = row.count;
  });
  
  return stats;
}

/**
 * Check if video exists
 */
export function videoExists(tmdbId, type = 'movie', season = null, episode = null) {
  let query = 'SELECT id FROM videos WHERE tmdb_id = ? AND type = ?';
  const params = [tmdbId, type];
  
  if (type === 'tv' && season !== null) {
    query += ' AND season = ?';
    params.push(season);
    
    if (episode !== null) {
      query += ' AND episode = ?';
      params.push(episode);
    }
  }
  
  const stmt = db.prepare(query);
  return stmt.get(...params) !== undefined;
}

/**
 * Add log entry
 */
export function addLog(videoId, level, message) {
  const stmt = db.prepare(`
    INSERT INTO logs (video_id, level, message)
    VALUES (?, ?, ?)
  `);
  
  stmt.run(videoId, level, message);
}

/**
 * Get logs for video (with alias for backwards compatibility)
 */
export function getLogsForVideo(videoId, limit = 100) {
  const stmt = db.prepare(`
    SELECT * FROM logs 
    WHERE video_id = ? 
    ORDER BY timestamp DESC 
    LIMIT ?
  `);
  
  return stmt.all(videoId, limit);
}

// * Alias for backwards compatibility
export function getVideoLogs(videoId) {
  return getLogsForVideo(videoId);
}

/**
 * Get video by hash
 */
export function getVideoByHash(hash) {
  const stmt = db.prepare('SELECT * FROM videos WHERE torrent_hash = ?');
  return stmt.get(hash);
}

/**
 * Get ALL videos with the same torrent hash (for season packs)
 */
export function getVideosByTorrentHash(hash) {
  const stmt = db.prepare('SELECT * FROM videos WHERE torrent_hash = ?');
  return stmt.all(hash);
}

/**
 * Check if other videos are still using this torrent hash
 * Returns true if there are pending/downloading videos with the same hash
 */
export function hasOtherVideosUsingTorrent(hash, excludeVideoId) {
  const stmt = db.prepare(`
    SELECT COUNT(*) as count 
    FROM videos 
    WHERE torrent_hash = ? 
      AND id != ? 
      AND status IN ('queued', 'downloading', 'processing', 'uploading')
  `);
  const result = stmt.get(hash, excludeVideoId);
  
  // * SAFETY CHECK: Also count ANY non-completed episodes to prevent premature deletion
  const allEpisodesStmt = db.prepare(`
    SELECT COUNT(*) as count 
    FROM videos 
    WHERE torrent_hash = ? 
      AND id != ? 
      AND status != 'completed'
  `);
  const allEpisodesResult = allEpisodesStmt.get(hash, excludeVideoId);
  
  // * If there are ANY non-completed episodes, keep the torrent/folder
  return result.count > 0 || allEpisodesResult.count > 0;
}

/**
 * Pause video
 */
export function pauseVideo(videoId) {
  updateVideo(videoId, { status: 'paused' });
}

/**
 * Resume video
 */
export function resumeVideo(videoId) {
  updateVideo(videoId, { status: 'queued' });
}

/**
 * Set video priority
 */
export function setVideoPriority(videoId, priority) {
  updateVideo(videoId, { priority });
}

/**
 * Increment retry count
 */
export function incrementRetryCount(videoId) {
  const video = getVideo(videoId);
  if (video) {
    const retryCount = (video.retry_count || 0) + 1;
    updateVideo(videoId, { retry_count: retryCount });
  }
}

/**
 * Check if video can be retried
 */
export function canRetry(video) {
  const MAX_RETRIES = 3;
  return (video.retry_count || 0) < MAX_RETRIES;
}

/**
 * Close database connection
 */
export function closeDatabase() {
  if (db) {
    db.close();
    console.log('✅ Database connection closed');
  }
}

/**
 * Create backup
 */
export function backupDatabase(backupPath) {
  if (!db) {
    throw new Error('Database not initialized');
  }
  
  const backup = db.backup(backupPath);
  
  return new Promise((resolve, reject) => {
    backup.step(-1); // * Copy entire database
    backup.finish();
    resolve(backupPath);
  });
}

