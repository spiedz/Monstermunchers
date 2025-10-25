/**
 * Repair corrupted SQLite database
 * Dumps data from backup and creates fresh database
 */

import Database from 'better-sqlite3';
import fs from 'fs';

const BACKUP_DB = './server/database/videos.db.backup-20251014-182240';
const REPAIRED_DB = './server/database/videos_repaired.db';
const CURRENT_DB = './server/database/videos.db';

console.log('🔧 Starting database repair...');

try {
  // * Open backup database (read-only)
  console.log(`📖 Reading from: ${BACKUP_DB}`);
  const backup = new Database(BACKUP_DB, { readonly: true });
  
  // * Create new repaired database
  console.log(`✏️  Creating repaired database: ${REPAIRED_DB}`);
  if (fs.existsSync(REPAIRED_DB)) {
    fs.unlinkSync(REPAIRED_DB);
  }
  const repaired = new Database(REPAIRED_DB);
  
  // * Get schema from backup (exclude internal sqlite_sequence)
  const schema = backup.prepare(`
    SELECT sql FROM sqlite_master 
    WHERE sql IS NOT NULL 
      AND name != 'sqlite_sequence'
  `).all();
  console.log(`📋 Found ${schema.length} schema objects`);
  
  // * Recreate schema
  for (const { sql } of schema) {
    repaired.exec(sql);
  }
  console.log('✅ Schema recreated');
  
  // * Copy data from videos table
  const videos = backup.prepare('SELECT * FROM videos').all();
  console.log(`📦 Copying ${videos.length} videos...`);
  
  if (videos.length > 0) {
    // * Get column names dynamically from first row
    const columns = Object.keys(videos[0]);
    const placeholders = columns.map(() => '?').join(', ');
    
    const insertVideo = repaired.prepare(`
      INSERT INTO videos (${columns.join(', ')})
      VALUES (${placeholders})
    `);
    
    for (const video of videos) {
      const values = columns.map(col => video[col]);
      insertVideo.run(...values);
    }
  }
  console.log('✅ Videos copied');
  
  // * Copy logs table
  const logs = backup.prepare('SELECT * FROM logs').all();
  console.log(`📝 Copying ${logs.length} logs...`);
  
  if (logs.length > 0) {
    // * Get column names dynamically from first row
    const logColumns = Object.keys(logs[0]);
    const logPlaceholders = logColumns.map(() => '?').join(', ');
    
    const insertLog = repaired.prepare(`
      INSERT INTO logs (${logColumns.join(', ')})
      VALUES (${logPlaceholders})
    `);
    
    for (const log of logs) {
      const values = logColumns.map(col => log[col]);
      insertLog.run(...values);
    }
  }
  console.log('✅ Logs copied');
  
  backup.close();
  repaired.close();
  
  // * Replace current database with repaired one
  console.log('🔄 Replacing corrupted database with repaired version...');
  fs.renameSync(CURRENT_DB, `${CURRENT_DB}.corrupted`);
  fs.renameSync(REPAIRED_DB, CURRENT_DB);
  
  console.log('✅ Database repair complete!');
  console.log('📊 Summary:');
  console.log(`   - Videos: ${videos.length}`);
  console.log(`   - Logs: ${logs.length}`);
  console.log(`   - Corrupted file saved as: ${CURRENT_DB}.corrupted`);
  
} catch (error) {
  console.error('❌ Repair failed:', error.message);
  console.error(error);
  process.exit(1);
}

