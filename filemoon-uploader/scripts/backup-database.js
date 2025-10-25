#!/usr/bin/env node

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const config = {
  databasePath: path.join(__dirname, '..', 'server', 'database', 'videos.db'),
  backupDir: path.join(__dirname, '..', 'server', 'database', 'backups'),
  retentionDays: {
    hourly: 1,    // Keep hourly backups for 1 day
    daily: 7,     // Keep daily backups for 7 days
    weekly: 4,    // Keep weekly backups for 4 weeks
    monthly: 12   // Keep monthly backups for 12 months
  },
  compressionEnabled: true,
  s3Enabled: false, // Set to true if you want S3 backups
  s3Config: {
    bucket: 'monstermunchers-backups',
    region: 'us-east-1'
  }
};

// Ensure backup directory exists
if (!fs.existsSync(config.backupDir)) {
  fs.mkdirSync(config.backupDir, { recursive: true });
}

function getTimestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function createBackup(type = 'manual') {
  const timestamp = getTimestamp();
  const filename = `videos-${timestamp}-${type}.db`;
  const filePath = path.join(config.backupDir, filename);

  console.log(`🗄️  Creating ${type} backup: ${filename}`);

  try {
    // Create backup by copying the database file
    fs.copyFileSync(config.databasePath, filePath);

    // Get file size for logging
    const stats = fs.statSync(filePath);
    const sizeMB = (stats.size / 1024 / 1024).toFixed(2);

    console.log(`✅ Backup created: ${filename} (${sizeMB} MB)`);

    // Create JSON export as well
    createJSONExport(filename.replace('.db', '.json'));

    return { success: true, file: filename, size: stats.size };
  } catch (error) {
    console.error(`❌ Backup failed: ${error.message}`);
    return { success: false, error: error.message };
  }
}

function createJSONExport(filename) {
  try {
    const db = new Database(config.databasePath);
    const videos = db.prepare('SELECT * FROM videos').all();

    const jsonData = {
      export_date: new Date().toISOString(),
      total_videos: videos.length,
      movies: videos.filter(v => v.type === 'movie').length,
      tv_episodes: videos.filter(v => v.type === 'tv').length,
      videos: videos
    };

    const jsonPath = path.join(config.backupDir, filename);
    fs.writeFileSync(jsonPath, JSON.stringify(jsonData, null, 2));

    console.log(`📄 JSON export created: ${filename}`);

    db.close();
  } catch (error) {
    console.error(`❌ JSON export failed: ${error.message}`);
  }
}

function cleanupOldBackups() {
  console.log('🧹 Cleaning up old backups...');

  const files = fs.readdirSync(config.backupDir);
  const now = new Date();
  let deletedCount = 0;

  files.forEach(file => {
    const filePath = path.join(config.backupDir, file);
    const stats = fs.statSync(filePath);
    const ageInDays = (now - stats.mtime) / (1000 * 60 * 60 * 24);

    // Check if it's a scheduled backup (keep manual backups longer)
    const isScheduled = file.includes('-scheduled-');

    if (isScheduled) {
      // Cleanup logic for scheduled backups
      let shouldDelete = false;

      if (ageInDays > config.retentionDays.hourly && file.includes('hourly')) {
        shouldDelete = true;
      } else if (ageInDays > config.retentionDays.daily && file.includes('daily')) {
        shouldDelete = true;
      } else if (ageInDays > config.retentionDays.weekly && file.includes('weekly')) {
        shouldDelete = true;
      } else if (ageInDays > config.retentionDays.monthly && file.includes('monthly')) {
        shouldDelete = true;
      } else if (ageInDays > 30) {
        // Default: delete any scheduled backup older than 30 days
        shouldDelete = true;
      }

      if (shouldDelete) {
        fs.unlinkSync(filePath);
        deletedCount++;
        console.log(`   🗑️  Deleted old backup: ${file}`);
      }
    }
  });

  console.log(`✅ Cleanup completed. Deleted ${deletedCount} old backups.`);
}

function listBackups() {
  const files = fs.readdirSync(config.backupDir)
    .filter(file => file.startsWith('videos-') && file.endsWith('.db'))
    .sort()
    .reverse();

  console.log('\n📋 Available Backups:');
  console.log('─'.repeat(80));

  files.forEach(file => {
    const filePath = path.join(config.backupDir, file);
    const stats = fs.statSync(filePath);
    const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
    const ageInHours = (Date.now() - stats.mtime.getTime()) / (1000 * 60 * 60);

    const ageText = ageInHours < 1 ? 'Just now' :
                   ageInHours < 24 ? `${Math.round(ageInHours)}h ago` :
                   `${Math.round(ageInHours / 24)}d ago`;

    console.log(`${file.padEnd(60)} ${sizeMB.padStart(6)} MB  ${ageText}`);
  });

  console.log('─'.repeat(80));
  console.log(`Total: ${files.length} backups`);
}

function restoreBackup(filename) {
  const backupPath = path.join(config.backupDir, filename);
  const dbPath = config.databasePath;

  if (!fs.existsSync(backupPath)) {
    console.error(`❌ Backup file not found: ${filename}`);
    return false;
  }

  console.log(`🔄 Restoring from backup: ${filename}`);

  try {
    // Create a backup of current database before restore
    const preRestoreBackup = `videos-${getTimestamp()}-pre-restore.db`;
    const preRestorePath = path.join(config.backupDir, preRestoreBackup);

    // Stop any running processes that might be using the database
    console.log('   Stopping database processes...');
    try {
      execSync('pm2 stop filemoon-uploader', { cwd: '/opt/filemoon-uploader' });
    } catch (error) {
      console.log('   Note: Could not stop filemoon-uploader (may not be running)');
    }

    // Copy current database as pre-restore backup
    if (fs.existsSync(dbPath)) {
      fs.copyFileSync(dbPath, preRestorePath);
      console.log(`   ✅ Created pre-restore backup: ${preRestoreBackup}`);
    }

    // Restore from backup
    fs.copyFileSync(backupPath, dbPath);
    console.log(`   ✅ Database restored from ${filename}`);

    // Restart services
    try {
      execSync('pm2 start filemoon-uploader', { cwd: '/opt/filemoon-uploader' });
      console.log('   ✅ Restarted filemoon-uploader service');
    } catch (error) {
      console.log('   Note: Could not restart filemoon-uploader');
    }

    console.log('✅ Restore completed successfully!');
    return true;
  } catch (error) {
    console.error(`❌ Restore failed: ${error.message}`);
    return false;
  }
}

function showStats() {
  try {
    const db = new Database(config.databasePath);

    const stats = {
      totalVideos: db.prepare('SELECT COUNT(*) as count FROM videos').get().count,
      completedVideos: db.prepare("SELECT COUNT(*) as count FROM videos WHERE status='completed'").get().count,
      moviesWithTmdb: db.prepare("SELECT COUNT(*) as count FROM videos WHERE type='movie' AND tmdb_id IS NOT NULL").get().count,
      tvEpisodesWithTmdb: db.prepare("SELECT COUNT(*) as count FROM videos WHERE type='tv' AND tmdb_id IS NOT NULL").get().count,
      uniqueShows: db.prepare("SELECT COUNT(DISTINCT tmdb_id) as count FROM videos WHERE type='tv' AND tmdb_id IS NOT NULL").get().count,
      dbSize: fs.statSync(config.databasePath).size
    };

    console.log('\n📊 Database Statistics:');
    console.log('─'.repeat(50));
    console.log(`Total Videos:           ${stats.totalVideos.toLocaleString()}`);
    console.log(`Completed Videos:       ${stats.completedVideos.toLocaleString()}`);
    console.log(`Movies with TMDB:       ${stats.moviesWithTmdb.toLocaleString()}`);
    console.log(`TV Episodes with TMDB:  ${stats.tvEpisodesWithTmdb.toLocaleString()}`);
    console.log(`Unique TV Shows:        ${stats.uniqueShows.toLocaleString()}`);
    console.log(`Database Size:          ${(stats.dbSize / 1024 / 1024).toFixed(2)} MB`);
    console.log('─'.repeat(50));

    db.close();
  } catch (error) {
    console.error(`❌ Could not get database stats: ${error.message}`);
  }
}

// Main execution
const command = process.argv[2];

switch (command) {
  case 'backup':
    createBackup();
    cleanupOldBackups();
    break;

  case 'list':
    listBackups();
    break;

  case 'restore':
    const filename = process.argv[3];
    if (!filename) {
      console.error('❌ Please specify a backup filename to restore');
      console.log('Usage: node backup-database.js restore <filename>');
      process.exit(1);
    }
    restoreBackup(filename);
    break;

  case 'stats':
    showStats();
    break;

  case 'cleanup':
    cleanupOldBackups();
    break;

  default:
    console.log('🗄️  Database Backup Tool');
    console.log('');
    console.log('Usage: node backup-database.js <command>');
    console.log('');
    console.log('Commands:');
    console.log('  backup    - Create a new backup and cleanup old ones');
    console.log('  list      - List available backups');
    console.log('  restore   - Restore from a backup file');
    console.log('  stats     - Show database statistics');
    console.log('  cleanup   - Clean up old backups');
    console.log('');
    console.log('Examples:');
    console.log('  node backup-database.js backup');
    console.log('  node backup-database.js list');
    console.log('  node backup-database.js restore videos-2025-10-18T15-30-00-manual.db');
    console.log('  node backup-database.js stats');
}