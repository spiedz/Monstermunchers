/**
 * Add missing columns to existing SQLite database
 */

import Database from 'better-sqlite3';

const DB_PATH = './server/database/videos.db';

console.log('🔧 Adding missing columns to database...\n');

try {
  const db = new Database(DB_PATH);
  
  // * Check if columns exist before adding
  const tableInfo = db.prepare("PRAGMA table_info(videos)").all();
  const existingColumns = new Set(tableInfo.map(col => col.name));
  
  console.log('📊 Current columns:', existingColumns);
  console.log();
  
  // * Add started_at column if missing
  if (!existingColumns.has('started_at')) {
    console.log('➕ Adding started_at column...');
    db.exec('ALTER TABLE videos ADD COLUMN started_at TEXT');
    console.log('✅ Added started_at column');
  } else {
    console.log('✓ started_at column already exists');
  }
  
  // * Add retry_count column if missing
  if (!existingColumns.has('retry_count')) {
    console.log('➕ Adding retry_count column...');
    db.exec('ALTER TABLE videos ADD COLUMN retry_count INTEGER DEFAULT 0');
    console.log('✅ Added retry_count column');
  } else {
    console.log('✓ retry_count column already exists');
  }
  
  console.log();
  
  // * Set started_at for videos that are currently downloading/uploading
  console.log('🔄 Setting started_at for active videos...');
  const result = db.prepare(`
    UPDATE videos 
    SET started_at = added_at 
    WHERE (status = 'downloading' OR status = 'uploading') 
      AND started_at IS NULL
  `).run();
  
  console.log(`✅ Updated ${result.changes} videos with started_at\n`);
  
  db.close();
  
  console.log('✅ Migration complete!');
  
} catch (error) {
  console.error('❌ Migration failed:', error.message);
  process.exit(1);
}






