/**
 * Episode Validation Service
 * Prevents episodes from being created before season packs are fully downloaded
 * and validates file paths before upload attempts
 */

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

/**
 * Validate that a file path exists and is accessible
 * @param {string} filePath - Path to validate
 * @returns {Object} - Validation result
 */
export function validateFilePath(filePath) {
  if (!filePath || filePath === 'undefined' || filePath === 'UNDEFINED' || filePath === '') {
    return {
      valid: false,
      error: 'File path is undefined or empty',
      reason: 'episode_created_before_season_pack'
    };
  }

  try {
    const stats = fs.statSync(filePath);
    if (!stats.isFile()) {
      return {
        valid: false,
        error: 'Path exists but is not a file',
        reason: 'path_not_file'
      };
    }
    
    if (stats.size === 0) {
      return {
        valid: false,
        error: 'File exists but is empty',
        reason: 'empty_file'
      };
    }

    return {
      valid: true,
      size: stats.size,
      reason: 'valid_file'
    };
  } catch (error) {
    return {
      valid: false,
      error: `File not accessible: ${error.message}`,
      reason: 'file_not_found'
    };
  }
}

/**
 * Check if a season pack is fully downloaded before creating episodes
 * @param {string} torrentHash - Season pack torrent hash
 * @returns {boolean} - True if season pack is complete
 */
export function isSeasonPackComplete(torrentHash) {
  try {
    const seasonPack = db.prepare(`
      SELECT status, download_progress 
      FROM videos 
      WHERE torrent_hash = ? AND type = 'season_pack'
    `).get(torrentHash);

    if (!seasonPack) {
      console.log(chalk.yellow(`⚠️  Season pack not found for hash: ${torrentHash}`));
      return false;
    }

    const isComplete = seasonPack.status === 'completed' || 
                      (seasonPack.status === 'downloading' && seasonPack.download_progress >= 1.0);
    
    if (!isComplete) {
      console.log(chalk.red(`❌ Season pack not complete: ${seasonPack.status} (${(seasonPack.download_progress * 100).toFixed(1)}%)`));
    }

    return isComplete;
  } catch (error) {
    console.error(chalk.red(`❌ Error checking season pack completion: ${error.message}`));
    return false;
  }
}

/**
 * Validate episode creation - prevents creation before season pack completion
 * @param {Object} episodeData - Episode data to validate
 * @returns {Object} - Validation result
 */
export function validateEpisodeCreation(episodeData) {
  const { torrent_hash, type, season, episode } = episodeData;

  // * Only validate TV episodes
  if (type !== 'tv' && type !== 'series') {
    return { valid: true, reason: 'not_tv_episode' };
  }

  // * Check if season pack is complete
  if (!isSeasonPackComplete(torrent_hash)) {
    return {
      valid: false,
      error: 'Cannot create episode - season pack not fully downloaded',
      reason: 'season_pack_incomplete'
    };
  }

  // * Check if episode file actually exists in season pack directory
  const seasonPackDir = findSeasonPackDirectory(torrent_hash);
  if (!seasonPackDir) {
    return {
      valid: false,
      error: 'Season pack directory not found',
      reason: 'season_pack_directory_missing'
    };
  }

  return { valid: true, reason: 'episode_creation_allowed' };
}

/**
 * Find season pack directory for a given torrent hash
 * @param {string} torrentHash - Torrent hash to find
 * @returns {string|null} - Directory path or null
 */
function findSeasonPackDirectory(torrentHash) {
  try {
    const seasonPackVideo = db.prepare(`
      SELECT title, season 
      FROM videos 
      WHERE torrent_hash = ? AND type = 'season_pack'
    `).get(torrentHash);

    if (!seasonPackVideo) {
      return null;
    }

    const seasonPacksDir = './server/season-packs';
    if (!fs.existsSync(seasonPacksDir)) {
      return null;
    }

    // * Look for directories that might contain the season pack
    const dirs = fs.readdirSync(seasonPacksDir);
    for (const dir of dirs) {
      const fullPath = path.join(seasonPacksDir, dir);
      if (fs.statSync(fullPath).isDirectory()) {
        // * Check if directory name contains show name
        if (seasonPackVideo.title.toLowerCase().includes('season') && 
            dir.toLowerCase().includes(seasonPackVideo.title.toLowerCase().split(' ')[0])) {
          return fullPath;
        }
      }
    }

    return null;
  } catch (error) {
    console.error(chalk.red(`❌ Error finding season pack directory: ${error.message}`));
    return null;
  }
}

/**
 * Clean up orphaned episodes (episodes without valid file paths)
 * @returns {number} - Number of episodes cleaned up
 */
export function cleanupOrphanedEpisodes() {
  try {
    console.log(chalk.blue('🧹 Cleaning up orphaned episodes...'));
    
    // * Find episodes with invalid file paths
    const orphanedEpisodes = db.prepare(`
      SELECT id, title, file_path, torrent_hash
      FROM videos 
      WHERE (type = 'tv' OR type = 'series')
      AND (
        file_path IS NULL OR 
        file_path = '' OR 
        file_path = 'undefined' OR 
        file_path = 'UNDEFINED'
      )
      AND status IN ('failed', 'queued')
    `).all();

    let cleanedCount = 0;

    for (const episode of orphanedEpisodes) {
      console.log(chalk.yellow(`🗑️  Cleaning up orphaned episode: ${episode.title}`));
      
      // * Delete the orphaned episode
      db.prepare(`
        DELETE FROM videos 
        WHERE id = ?
      `).run(episode.id);
      
      cleanedCount++;
    }

    if (cleanedCount > 0) {
      console.log(chalk.green(`✅ Cleaned up ${cleanedCount} orphaned episodes`));
    } else {
      console.log(chalk.gray('   No orphaned episodes found'));
    }

    return cleanedCount;
  } catch (error) {
    console.error(chalk.red(`❌ Error cleaning up orphaned episodes: ${error.message}`));
    return 0;
  }
}

/**
 * Monitor and prevent file path issues
 * @returns {Object} - Monitoring results
 */
export function monitorFilePathIssues() {
  try {
    console.log(chalk.blue('🔍 Monitoring file path issues...'));
    
    const issues = [];
    
    // * Check for episodes with undefined file paths
    const undefinedPaths = db.prepare(`
      SELECT COUNT(*) as count
      FROM videos 
      WHERE (type = 'tv' OR type = 'series')
      AND (
        file_path IS NULL OR 
        file_path = '' OR 
        file_path = 'undefined' OR 
        file_path = 'UNDEFINED'
      )
    `).get();

    if (undefinedPaths.count > 0) {
      issues.push({
        type: 'undefined_file_paths',
        count: undefinedPaths.count,
        severity: 'high'
      });
    }

    // * Check for episodes with non-existent file paths
    const videos = db.prepare(`
      SELECT id, title, file_path
      FROM videos 
      WHERE (type = 'tv' OR type = 'series')
      AND file_path IS NOT NULL 
      AND file_path != '' 
      AND file_path != 'undefined' 
      AND file_path != 'UNDEFINED'
      AND status IN ('queued', 'downloading', 'uploading')
    `).all();

    let missingFiles = 0;
    for (const video of videos) {
      if (!fs.existsSync(video.file_path)) {
        missingFiles++;
        issues.push({
          type: 'missing_file',
          video_id: video.id,
          title: video.title,
          file_path: video.file_path,
          severity: 'high'
        });
      }
    }

    if (missingFiles > 0) {
      issues.push({
        type: 'missing_files_summary',
        count: missingFiles,
        severity: 'high'
      });
    }

    // * Report results
    if (issues.length === 0) {
      console.log(chalk.green('✅ No file path issues found'));
    } else {
      console.log(chalk.red(`❌ Found ${issues.length} file path issues:`));
      issues.forEach(issue => {
        if (issue.type === 'undefined_file_paths') {
          console.log(chalk.red(`   ${issue.count} episodes with undefined file paths`));
        } else if (issue.type === 'missing_files_summary') {
          console.log(chalk.red(`   ${issue.count} episodes with missing files`));
        }
      });
    }

    return {
      issues_found: issues.length,
      issues: issues
    };
  } catch (error) {
    console.error(chalk.red(`❌ Error monitoring file path issues: ${error.message}`));
    return { issues_found: 0, issues: [] };
  }
}

export default {
  validateFilePath,
  isSeasonPackComplete,
  validateEpisodeCreation,
  cleanupOrphanedEpisodes,
  monitorFilePathIssues
};




