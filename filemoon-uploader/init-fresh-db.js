import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';
import fs from 'fs';

console.log('🗑️  Removing corrupted database...');
if (fs.existsSync(DATABASE.PATH)) {
  fs.unlinkSync(DATABASE.PATH);
}

console.log('📊 Creating fresh database...');
const db = new Database(DATABASE.PATH);

// Create videos table
db.exec(`
  CREATE TABLE IF NOT EXISTS videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    tmdb_id INTEGER,
    season INTEGER,
    episode INTEGER,
    year INTEGER,
    status TEXT DEFAULT 'queued',
    priority INTEGER DEFAULT 5,
    torrent_hash TEXT,
    download_progress REAL DEFAULT 0,
    file_path TEXT,
    file_size INTEGER,
    started_at DATETIME,
    completed_at DATETIME,
    error_message TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create logs table
db.exec(`
  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    level TEXT NOT NULL,
    message TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Create season_packs table
db.exec(`
  CREATE TABLE IF NOT EXISTS season_packs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    torrent_hash TEXT UNIQUE NOT NULL,
    folder_name TEXT NOT NULL,
    folder_path TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

db.close();
console.log('✅ Fresh database created successfully!');




