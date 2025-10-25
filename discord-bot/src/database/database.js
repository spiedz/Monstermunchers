/**
 * @file Database initialization and connection
 * @description SQLite database setup using better-sqlite3
 */

import Database from 'better-sqlite3';
import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import config from '../config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Initialize and return database connection
 * @returns {Database} SQLite database instance
 */
export function initDatabase() {
  // * Ensure data directory exists
  const dbPath = join(process.cwd(), config.databasePath);
  const dataDir = dirname(dbPath);
  
  if (!existsSync(dataDir)) {
    mkdirSync(dataDir, { recursive: true });
  }
  
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL'); // * Better performance
  
  // * Create tables
  createTables(db);
  
  console.log('✅ Database initialized');
  return db;
}

/**
 * Create database tables
 * @param {Database} db - Database instance
 */
function createTables(db) {
  // * Config table for dynamic settings
  db.exec(`
    CREATE TABLE IF NOT EXISTS config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // * Events table
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      scheduled_time DATETIME NOT NULL,
      poster_url TEXT,
      created_by TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'scheduled',
      discord_event_id TEXT
    )
  `);
  
  // * Giveaways table
  db.exec(`
    CREATE TABLE IF NOT EXISTS giveaways (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_id TEXT UNIQUE NOT NULL,
      channel_id TEXT NOT NULL,
      prize TEXT NOT NULL,
      ends_at DATETIME NOT NULL,
      created_by TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      winner_id TEXT,
      status TEXT DEFAULT 'active'
    )
  `);
  
  // * Giveaway entries table
  db.exec(`
    CREATE TABLE IF NOT EXISTS giveaway_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      giveaway_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      entered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (giveaway_id) REFERENCES giveaways(id),
      UNIQUE(giveaway_id, user_id)
    )
  `);
  
  // * Suggestions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS suggestions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message_id TEXT UNIQUE NOT NULL,
      thread_id TEXT,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      upvotes INTEGER DEFAULT 0,
      downvotes INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'open'
    )
  `);
  
  // * Suggestion votes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS suggestion_votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      suggestion_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      vote_type TEXT NOT NULL,
      voted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (suggestion_id) REFERENCES suggestions(id),
      UNIQUE(suggestion_id, user_id)
    )
  `);
  
  // * Moderation logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS mod_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      moderator_id TEXT NOT NULL,
      target_id TEXT NOT NULL,
      reason TEXT,
      duration INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // * User warnings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS warnings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      moderator_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  // * Spam tracking table
  db.exec(`
    CREATE TABLE IF NOT EXISTS spam_tracking (
      user_id TEXT PRIMARY KEY,
      message_count INTEGER DEFAULT 0,
      first_message_time INTEGER NOT NULL,
      warnings INTEGER DEFAULT 0
    )
  `);
}

export default initDatabase;




