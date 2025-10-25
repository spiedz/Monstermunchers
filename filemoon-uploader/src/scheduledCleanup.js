/**
 * Scheduled Cleanup Service
 * Automatically cleans up orphaned torrents and performs maintenance
 */

import cron from 'node-cron';
import { getAllVideos, updateVideo } from './database.js';
import { removeTorrent } from './torrentClient.js';
import Client from 'ssh2-sftp-client';
import dotenv from 'dotenv';
import { createBackup, cleanupOldBackups } from './backup-utility.js';

dotenv.config();

const SEEDBOX_CONFIG = {
  host: process.env.SEEDBOX_HOST || 'moon.usbx.me',
  port: parseInt(process.env.SEEDBOX_PORT || '22'),
  username: process.env.SEEDBOX_USER || 'spiedz',
  password: process.env.SEEDBOX_PASS,
  downloads: process.env.SEEDBOX_DOWNLOADS || '/home/spiedz/downloads/rtorrent'
};

const DB_PATH = process.env.DATABASE_PATH || './server/database/videos.db';
const CLEANUP_INTERVAL = process.env.CLEANUP_INTERVAL || '0 */2 * * *'; // Every 2 hours
const BACKUP_INTERVAL = process.env.BACKUP_INTERVAL || '0 * * * *'; // Every hour

/**
 * Clean up orphaned torrents
 */
async function cleanupOrphanedTorrents() {
  console.log('🧹 Running scheduled orphaned torrent cleanup...');
  
  try {
    const downloadingVideos = getAllVideos({ status: 'downloading' });
    
    if (downloadingVideos.length === 0) {
      console.log('   ✅ No downloading videos to check');
      return { fixed: 0, skipped: 0 };
    }
    
    console.log(`   📊 Checking ${downloadingVideos.length} downloading videos`);
    
    const sftp = new Client();
    await sftp.connect({
      host: SEEDBOX_CONFIG.host,
      port: SEEDBOX_CONFIG.port,
      username: SEEDBOX_CONFIG.username,
      password: SEEDBOX_CONFIG.password
    });
    
    const seedboxFiles = await sftp.list(SEEDBOX_CONFIG.downloads);
    
    let fixed = 0;
    let skipped = 0;
    
    for (const video of downloadingVideos) {
      if (!video.torrent_hash) {
        skipped++;
        continue;
      }
      
      // * Skip very new torrents (< 10 minutes old) - they might still be starting
      // * Torrents need time to connect to peers, fetch metadata, and start downloading
      const updatedAt = new Date(video.updated_at || video.added_at);
      const ageMinutes = (Date.now() - updatedAt.getTime()) / 1000 / 60;
      
      if (ageMinutes < 10) {
        console.log(`   ⏭️  Skipping ${video.title} - too new (${ageMinutes.toFixed(1)}m old)`);
        skipped++;
        continue;
      }
      
      // * Check if files exist using fuzzy matching
      const titleWords = video.title.toLowerCase().split(' ').filter(w => w.length > 3);
      let found = false;
      
      for (const item of seedboxFiles) {
        const itemName = item.name.toLowerCase();
        const matches = titleWords.filter(word => itemName.includes(word));
        
        if (matches.length >= 2) {
          found = true;
          break;
        }
      }
      
      if (!found && video.download_progress < 1.0) {
        // * For 0% progress, require 20+ minutes before cleanup (torrents need time to start)
        // * For partial progress (1-99%), require 10+ minutes of no activity
        const requiredAge = video.download_progress === 0 ? 20 : 10;
        
        if (ageMinutes < requiredAge) {
          console.log(`   ⏳ Waiting for torrent to start: ${video.title} (${ageMinutes.toFixed(1)}m old, need ${requiredAge}m)`);
          skipped++;
          continue;
        }
        
        console.log(`   🔄 Orphaned: ${video.title} (${(video.download_progress * 100).toFixed(1)}%, ${ageMinutes.toFixed(1)}m old)`);
        
        // * Remove from torrent client
        try {
          await removeTorrent(video.torrent_hash, false);
          console.log(`   ✅ Removed torrent: ${video.torrent_hash.slice(0, 8)}...`);
        } catch (error) {
          console.log(`   ⚠️  Could not remove torrent: ${error.message}`);
        }
        
        // * Reset to queued
        updateVideo(video.id, {
          status: 'queued',
          torrent_hash: null,
          download_progress: 0,
          error_message: null
        });
        
        fixed++;
      } else {
        skipped++;
      }
    }
    
    await sftp.end();
    
    console.log(`   ✅ Cleanup complete: ${fixed} fixed, ${skipped} skipped`);
    return { fixed, skipped };
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error.message);
    return { fixed: 0, skipped: 0, error: error.message };
  }
}

/**
 * Perform scheduled backup
 */
async function performScheduledBackup() {
  console.log('💾 Running scheduled database backup...');
  
  try {
    createBackup(DB_PATH, 'scheduled');
    console.log('   ✅ Backup complete');
    
    // * Cleanup old backups (keep last 50)
    const backupDir = './server/database/backups';
    cleanupOldBackups(backupDir, 50);
    console.log('   ✅ Old backups cleaned');
    
  } catch (error) {
    console.error('❌ Backup failed:', error.message);
  }
}

/**
 * Initialize scheduled tasks
 */
export function initScheduledTasks() {
  console.log('📅 Initializing scheduled maintenance tasks...');
  
  // * Orphaned torrent cleanup
  console.log(`   🧹 Orphan cleanup: ${CLEANUP_INTERVAL}`);
  cron.schedule(CLEANUP_INTERVAL, async () => {
    await cleanupOrphanedTorrents();
  });
  
  // * Database backups
  console.log(`   💾 Database backup: ${BACKUP_INTERVAL}`);
  cron.schedule(BACKUP_INTERVAL, async () => {
    await performScheduledBackup();
  });
  
  // * Daily backup cleanup at 3 AM
  console.log(`   🗑️  Backup cleanup: 0 3 * * * (daily at 3 AM)`);
  cron.schedule('0 3 * * *', () => {
    const backupDir = './server/database/backups';
    cleanupOldBackups(backupDir, 50);
    console.log('✅ Daily backup cleanup complete');
  });
  
  console.log('✅ Scheduled tasks initialized');
  
  // * Run cleanup immediately on startup
  setTimeout(async () => {
    console.log('🔄 Running initial cleanup check...');
    await cleanupOrphanedTorrents();
  }, 30000); // Wait 30 seconds after startup
}

export default {
  initScheduledTasks,
  cleanupOrphanedTorrents,
  performScheduledBackup
};

