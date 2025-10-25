/**
 * Migration Script: Add completed_at column to videos table
 */

import Database from 'better-sqlite3';
import dotenv from 'dotenv';

dotenv.config();

const DB_PATH = process.env.DATABASE_PATH || './server/database/videos.db';

console.log('🔧 Running database migration: Add completed_at column\n');

try {
  const db = new Database(DB_PATH);
  
  // * Check if column already exists
  const tableInfo = db.pragma('table_info(videos)');
  const hasCompletedAt = tableInfo.some(col => col.name === 'completed_at');
  
  if (hasCompletedAt) {
    console.log('✅ Column "completed_at" already exists - no migration needed');
  } else {
    console.log('📝 Adding "completed_at" column to videos table...');
    db.exec('ALTER TABLE videos ADD COLUMN completed_at TEXT');
    console.log('✅ Migration complete! Column "completed_at" added successfully');
  }
  
  db.close();
  
  console.log('\n📊 Migration finished!');
} catch (error) {
  console.error('❌ Migration failed:', error.message);
  process.exit(1);
}






