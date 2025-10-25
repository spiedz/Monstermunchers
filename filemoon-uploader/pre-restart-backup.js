/**
 * PM2 Pre-Restart Hook
 * Creates a backup before PM2 restarts the application
 */

import { createBackup } from './src/backup-utility.js';

const DB_PATH = process.env.DATABASE_PATH || './server/database/videos.json';

console.log('🔄 PM2 Pre-Restart Hook: Creating backup...');

try {
  const backupPath = createBackup(DB_PATH, 'pre-restart');
  
  if (backupPath) {
    console.log('✅ Pre-restart backup complete!');
    process.exit(0);
  } else {
    console.warn('⚠️  Pre-restart backup failed, but continuing...');
    process.exit(0);
  }
} catch (error) {
  console.error('❌ Pre-restart backup error:', error.message);
  // * Don't block restart on backup failure
  process.exit(0);
}






