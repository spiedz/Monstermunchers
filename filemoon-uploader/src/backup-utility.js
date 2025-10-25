/**
 * Backup Utility - Comprehensive backup system
 * Prevents data loss with pre-operation backups and atomic writes
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, copyFileSync, readdirSync, statSync, unlinkSync } from 'fs';
import { dirname, join } from 'path';

const BACKUP_DIR = './server/database/backups';
const MAX_BACKUPS = 50; // * Keep last 50 backups

/**
 * Ensure backup directory exists
 */
function ensureBackupDir() {
  if (!existsSync(BACKUP_DIR)) {
    mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

/**
 * Create a timestamped backup of a file
 * @param {string} filePath - Path to file to backup
 * @param {string} reason - Reason for backup (e.g., 'pre-delete', 'pre-restart')
 * @returns {string|null} - Backup file path or null if failed
 */
export function createBackup(filePath, reason = 'manual') {
  ensureBackupDir();
  
  if (!existsSync(filePath)) {
    console.warn(`⚠️  Cannot backup ${filePath}: File does not exist`);
    return null;
  }
  
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `videos-${timestamp}-${reason}.json`;
    const backupPath = join(BACKUP_DIR, filename);
    
    copyFileSync(filePath, backupPath);
    console.log(`💾 Backup created: ${filename}`);
    
    // * Cleanup old backups
    cleanupOldBackups();
    
    return backupPath;
  } catch (error) {
    console.error(`❌ Backup failed:`, error.message);
    return null;
  }
}

/**
 * Atomic write - Write to temp file first, then rename
 * @param {string} filePath - Destination file path
 * @param {string} data - Data to write
 */
export function atomicWrite(filePath, data) {
  const tempPath = `${filePath}.tmp`;
  const backupPath = `${filePath}.backup`;
  
  try {
    // * 1. Write to temp file
    writeFileSync(tempPath, data, 'utf8');
    
    // * 2. Backup existing file if it exists
    if (existsSync(filePath)) {
      copyFileSync(filePath, backupPath);
    }
    
    // * 3. Atomic rename (this is the atomic operation)
    renameSync(tempPath, filePath);
    
    // * 4. Remove backup (successful write)
    if (existsSync(backupPath)) {
      try {
        require('fs').unlinkSync(backupPath);
      } catch (e) {
        // * Ignore cleanup errors
      }
    }
    
    return true;
  } catch (error) {
    console.error(`❌ Atomic write failed:`, error.message);
    
    // * Attempt rollback if backup exists
    if (existsSync(backupPath)) {
      try {
        copyFileSync(backupPath, filePath);
        console.log('✅ Rolled back to backup after failed write');
      } catch (rollbackError) {
        console.error('❌ Rollback failed:', rollbackError.message);
      }
    }
    
    return false;
  }
}

/**
 * Cleanup old backups, keeping only MAX_BACKUPS most recent
 */
export function cleanupOldBackups() {
  try {
    const files = readdirSync(BACKUP_DIR);
    const backupFiles = files
      .filter(f => f.startsWith('videos-') && f.endsWith('.json'))
      .map(f => ({
        name: f,
        path: join(BACKUP_DIR, f),
        time: statSync(join(BACKUP_DIR, f)).mtime.getTime()
      }))
      .sort((a, b) => b.time - a.time); // * Sort by newest first
    
    // * Delete excess backups
    if (backupFiles.length > MAX_BACKUPS) {
      const toDelete = backupFiles.slice(MAX_BACKUPS);
      toDelete.forEach(file => {
        try {
          unlinkSync(file.path);
          console.log(`🗑️  Deleted old backup: ${file.name}`);
        } catch (e) {
          // * Ignore deletion errors
        }
      });
    }
  } catch (error) {
    console.warn('⚠️  Backup cleanup failed:', error.message);
  }
}

/**
 * List all available backups
 * @returns {Array} - Array of backup info objects
 */
export function listBackups() {
  ensureBackupDir();
  
  try {
    const files = readdirSync(BACKUP_DIR);
    return files
      .filter(f => f.startsWith('videos-') && f.endsWith('.json'))
      .map(f => {
        const stats = statSync(join(BACKUP_DIR, f));
        return {
          name: f,
          path: join(BACKUP_DIR, f),
          size: stats.size,
          created: stats.mtime,
          reason: f.includes('-pre-') ? f.split('-pre-')[1].replace('.json', '') : 'manual'
        };
      })
      .sort((a, b) => b.created.getTime() - a.created.getTime());
  } catch (error) {
    console.error('❌ Failed to list backups:', error.message);
    return [];
  }
}

/**
 * Restore from a backup file
 * @param {string} backupPath - Path to backup file
 * @param {string} targetPath - Path to restore to
 * @returns {boolean} - Success status
 */
export function restoreBackup(backupPath, targetPath) {
  try {
    if (!existsSync(backupPath)) {
      console.error(`❌ Backup not found: ${backupPath}`);
      return false;
    }
    
    // * Create safety backup of current state
    if (existsSync(targetPath)) {
      const safetyBackup = `${targetPath}.pre-restore`;
      copyFileSync(targetPath, safetyBackup);
      console.log(`💾 Safety backup created: ${safetyBackup}`);
    }
    
    // * Restore
    copyFileSync(backupPath, targetPath);
    console.log(`✅ Restored from backup: ${backupPath}`);
    
    return true;
  } catch (error) {
    console.error(`❌ Restore failed:`, error.message);
    return false;
  }
}
