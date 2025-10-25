import fs from 'fs';
import path from 'path';

const DB_PATH = './server/database/videos.json';
const BACKUP_DIR = './server/database/backups';
const MAX_BACKUPS = 10;

// * Create backup directory if it doesn't exist
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  console.log('✅ Created backup directory');
}

// * Create timestamped backup
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupPath = path.join(BACKUP_DIR, `videos-${timestamp}.json`);

try {
  fs.copyFileSync(DB_PATH, backupPath);
  console.log(`✅ Backup created: ${backupPath}`);
  
  // * Get file size
  const stats = fs.statSync(backupPath);
  const data = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  console.log(`   Videos: ${data.videos.length}`);
  console.log(`   Size: ${(stats.size / 1024).toFixed(2)} KB`);
  
  // * Clean up old backups (keep only MAX_BACKUPS)
  const backups = fs.readdirSync(BACKUP_DIR)
    .filter(f => f.startsWith('videos-') && f.endsWith('.json'))
    .map(f => ({
      name: f,
      path: path.join(BACKUP_DIR, f),
      time: fs.statSync(path.join(BACKUP_DIR, f)).mtime.getTime()
    }))
    .sort((a, b) => b.time - a.time);
  
  if (backups.length > MAX_BACKUPS) {
    const toDelete = backups.slice(MAX_BACKUPS);
    toDelete.forEach(backup => {
      fs.unlinkSync(backup.path);
      console.log(`🗑️  Deleted old backup: ${backup.name}`);
    });
  }
  
  console.log(`\n📊 Total backups: ${Math.min(backups.length, MAX_BACKUPS)}`);
} catch (error) {
  console.error('❌ Backup failed:', error.message);
  process.exit(1);
}






