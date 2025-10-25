/**
 * Migration Script: JSON → SQLite
 * Safely migrates all video data from JSON database to SQLite
 */

import { readFileSync, existsSync, copyFileSync } from 'fs';
import Database from 'better-sqlite3';
import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// * Paths
const JSON_DB_PATH = './server/database/videos.json';
const SQLITE_DB_PATH = './server/database/videos.db';
const BACKUP_PATH = `./server/database/backups/videos-pre-migration-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;

console.log('═══════════════════════════════════════════════════════════');
console.log('🔄 DATABASE MIGRATION: JSON → SQLite');
console.log('═══════════════════════════════════════════════════════════\n');

// * Step 1: Create backup of JSON database
console.log('📦 Step 1: Creating backup of JSON database...');
try {
  if (existsSync(JSON_DB_PATH)) {
    copyFileSync(JSON_DB_PATH, BACKUP_PATH);
    console.log(`✅ Backup created: ${BACKUP_PATH}\n`);
  } else {
    console.log('⚠️  No existing JSON database found, starting fresh\n');
  }
} catch (error) {
  console.error('❌ Backup failed:', error.message);
  process.exit(1);
}

// * Step 2: Load data from JSON database
console.log('📖 Step 2: Loading data from JSON database...');
let jsonData = { videos: [], logs: [], nextId: 1, nextLogId: 1 };

try {
  if (existsSync(JSON_DB_PATH)) {
    const data = readFileSync(JSON_DB_PATH, 'utf8');
    jsonData = JSON.parse(data);
    console.log(`✅ Loaded ${jsonData.videos?.length || 0} videos from JSON database\n`);
  } else {
    console.log('✅ Starting with empty database\n');
  }
} catch (error) {
  console.error('❌ Failed to load JSON database:', error.message);
  process.exit(1);
}

// * Step 3: Initialize SQLite database
console.log('🗄️  Step 3: Initializing SQLite database...');
let db;

try {
  db = new Database(SQLITE_DB_PATH);
  
  // * Enable WAL mode
  db.pragma('journal_mode = WAL');
  
  // * Create tables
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
      added_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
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
  
  console.log('✅ SQLite schema created\n');
} catch (error) {
  console.error('❌ SQLite initialization failed:', error.message);
  process.exit(1);
}

// * Step 4: Migrate videos
console.log('📥 Step 4: Migrating videos...');
let migratedCount = 0;
let errorCount = 0;

const insertVideo = db.prepare(`
  INSERT INTO videos (
    id, title, tmdb_id, type, season, episode, torrent_magnet, 
    torrent_hash, status, download_progress, upload_progress,
    file_path, file_size, filemoon_id, filemoon_embed_url,
    filemoon_stream_url, seedbox_status, error_message, priority,
    added_at, updated_at
  ) VALUES (
    @id, @title, @tmdb_id, @type, @season, @episode, @torrent_magnet,
    @torrent_hash, @status, @download_progress, @upload_progress,
    @file_path, @file_size, @filemoon_id, @filemoon_embed_url,
    @filemoon_stream_url, @seedbox_status, @error_message, @priority,
    @added_at, @updated_at
  )
`);

const insertMany = db.transaction((videos) => {
  for (const video of videos) {
    try {
      insertVideo.run({
        id: video.id,
        title: video.title,
        tmdb_id: video.tmdb_id || null,
        type: video.type || 'movie',
        season: video.season || null,
        episode: video.episode || null,
        torrent_magnet: video.torrent_magnet || null,
        torrent_hash: video.torrent_hash || null,
        status: video.status || 'queued',
        download_progress: video.download_progress || 0,
        upload_progress: video.upload_progress || 0,
        file_path: video.file_path || null,
        file_size: video.file_size || null,
        filemoon_id: video.filemoon_id || null,
        filemoon_embed_url: video.filemoon_embed_url || null,
        filemoon_stream_url: video.filemoon_stream_url || null,
        seedbox_status: video.seedbox_status || null,
        error_message: video.error_message || null,
        priority: video.priority || 0,
        added_at: video.added_at || new Date().toISOString(),
        updated_at: video.updated_at || new Date().toISOString()
      });
      migratedCount++;
    } catch (error) {
      console.error(`⚠️  Error migrating video ${video.id} (${video.title}):`, error.message);
      errorCount++;
    }
  }
});

try {
  if (jsonData.videos && jsonData.videos.length > 0) {
    insertMany(jsonData.videos);
    console.log(`✅ Migrated ${migratedCount} videos`);
    if (errorCount > 0) {
      console.log(`⚠️  ${errorCount} videos had errors\n`);
    } else {
      console.log();
    }
  } else {
    console.log('✅ No videos to migrate\n');
  }
} catch (error) {
  console.error('❌ Migration failed:', error.message);
  process.exit(1);
}

// * Step 5: Migrate logs (if any)
console.log('📝 Step 5: Migrating logs...');
let logsCount = 0;

if (jsonData.logs && jsonData.logs.length > 0) {
  const insertLog = db.prepare(`
    INSERT INTO logs (id, video_id, level, message, timestamp)
    VALUES (@id, @video_id, @level, @message, @timestamp)
  `);
  
  const insertLogs = db.transaction((logs) => {
    for (const log of logs) {
      try {
        insertLog.run({
          id: log.id,
          video_id: log.video_id,
          level: log.level,
          message: log.message,
          timestamp: log.timestamp || new Date().toISOString()
        });
        logsCount++;
      } catch (error) {
        // * Skip logs for videos that don't exist
      }
    }
  });
  
  insertLogs(jsonData.logs);
  console.log(`✅ Migrated ${logsCount} log entries\n`);
} else {
  console.log('✅ No logs to migrate\n');
}

// * Step 6: Verify migration
console.log('✅ Step 6: Verifying migration...');
const count = db.prepare('SELECT COUNT(*) as count FROM videos').get();
const stats = db.prepare(`
  SELECT status, COUNT(*) as count 
  FROM videos 
  GROUP BY status
`).all();

console.log(`📊 Total videos in SQLite: ${count.count}`);
console.log('📊 Videos by status:');
stats.forEach(row => {
  console.log(`   ${row.status}: ${row.count}`);
});
console.log();

// * Step 7: Close database
db.close();

console.log('═══════════════════════════════════════════════════════════');
console.log('✅ MIGRATION COMPLETE!');
console.log('═══════════════════════════════════════════════════════════');
console.log();
console.log('📋 Summary:');
console.log(`   Videos migrated: ${migratedCount}`);
console.log(`   Logs migrated: ${logsCount}`);
console.log(`   Errors: ${errorCount}`);
console.log();
console.log('📦 Backup location: ' + BACKUP_PATH);
console.log('🗄️  SQLite database: ' + SQLITE_DB_PATH);
console.log();
console.log('🔄 Next steps:');
console.log('   1. Update your application to use the new SQLite database');
console.log('   2. Restart PM2: pm2 restart filemoon-uploader');
console.log('   3. Test functionality');
console.log('   4. If successful, the old JSON file can be archived');
console.log();






