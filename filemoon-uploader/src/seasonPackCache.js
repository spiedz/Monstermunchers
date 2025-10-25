/**
 * Season Pack Cache Manager
 * Tracks downloaded season pack folders on VPS for efficient episode extraction
 */

import Database from 'better-sqlite3';
import fs from 'fs/promises';
import path from 'path';

export const SEASON_PACK_DIR = './server/season-packs';
const CACHE_DB_PATH = './server/database/season-pack-cache.db';

// * Ensure season pack directory exists
await fs.mkdir(SEASON_PACK_DIR, { recursive: true });

// * Initialize cache database
const cacheDb = new Database(CACHE_DB_PATH);

// * Create season pack tracking table
cacheDb.exec(`
  CREATE TABLE IF NOT EXISTS season_pack_folders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    torrent_hash TEXT UNIQUE NOT NULL,
    folder_name TEXT NOT NULL,
    folder_path TEXT NOT NULL,
    title TEXT,
    season INTEGER,
    total_size_bytes INTEGER,
    episode_count INTEGER DEFAULT 0,
    episodes_completed INTEGER DEFAULT 0,
    downloaded_at TEXT DEFAULT (datetime('now')),
    last_accessed TEXT DEFAULT (datetime('now'))
  );
  
  CREATE INDEX IF NOT EXISTS idx_torrent_hash ON season_pack_folders(torrent_hash);
  CREATE INDEX IF NOT EXISTS idx_folder_name ON season_pack_folders(folder_name);
`);

/**
 * Check if a season pack folder is already downloaded
 */
export function hasSeasonPackFolder(torrentHash) {
  const folder = cacheDb.prepare('SELECT * FROM season_pack_folders WHERE torrent_hash = ?').get(torrentHash);
  
  if (folder) {
    // Update last accessed
    cacheDb.prepare('UPDATE season_pack_folders SET last_accessed = datetime(\'now\') WHERE id = ?').run(folder.id);
  }
  
  return folder || null;
}

/**
 * Register a downloaded season pack folder
 */
export function registerSeasonPackFolder(data) {
  const { torrentHash, folderName, folderPath, title, season, totalSize, episodeCount } = data;
  
  const existing = hasSeasonPackFolder(torrentHash);
  
  if (existing) {
    console.log(`♻️  Season pack folder already registered: ${folderName}`);
    return existing;
  }
  
  const result = cacheDb.prepare(`
    INSERT INTO season_pack_folders (
      torrent_hash, folder_name, folder_path, title, season, 
      total_size_bytes, episode_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(torrentHash, folderName, folderPath, title, season, totalSize, episodeCount);
  
  console.log(`✅ Registered season pack folder: ${folderName} (ID: ${result.lastInsertRowid})`);
  
  return cacheDb.prepare('SELECT * FROM season_pack_folders WHERE id = ?').get(result.lastInsertRowid);
}

/**
 * Mark an episode as completed from the season pack
 */
export function markEpisodeCompleted(torrentHash) {
  const result = cacheDb.prepare(`
    UPDATE season_pack_folders 
    SET episodes_completed = episodes_completed + 1,
        last_accessed = datetime('now')
    WHERE torrent_hash = ?
  `).run(torrentHash);
  
  return result.changes > 0;
}

/**
 * Check if all episodes from a season pack are completed
 */
export function isSeasonPackComplete(torrentHash) {
  const folder = hasSeasonPackFolder(torrentHash);
  
  if (!folder) return true; // Not tracked = treat as complete
  
  return folder.episodes_completed >= folder.episode_count;
}

/**
 * Delete a season pack folder from disk and cache
 */
export async function deleteSeasonPackFolder(torrentHash) {
  const folder = hasSeasonPackFolder(torrentHash);
  
  if (!folder) {
    console.log(`⚠️  Season pack folder not found in cache: ${torrentHash.substring(0, 12)}...`);
    return false;
  }
  
  try {
    // Delete from disk
    await fs.rm(folder.folder_path, { recursive: true, force: true });
    console.log(`🗑️  Deleted season pack folder: ${folder.folder_name}`);
    
    // Delete from cache
    cacheDb.prepare('DELETE FROM season_pack_folders WHERE id = ?').run(folder.id);
    console.log(`✅ Removed from cache (freed ${(folder.total_size_bytes / 1024 / 1024 / 1024).toFixed(2)} GB)`);
    
    return true;
  } catch (error) {
    console.error(`❌ Failed to delete season pack folder: ${error.message}`);
    return false;
  }
}

/**
 * Get episode file path from local season pack folder
 */
export async function getEpisodeFilePath(torrentHash, season, episode) {
  const folder = hasSeasonPackFolder(torrentHash);
  
  if (!folder) {
    return null;
  }
  
  try {
    // List all files in the folder
    const files = await fs.readdir(folder.folder_path);
    
    // Find the episode file - match S01E01, S1E1, 1x01, with spaces, dashes, or dots after
    const episodePattern = new RegExp(`(?:S0?${season}E0?${episode}|${season}x0?${episode})[\\s\\.\\-]`, 'i');
    const videoExtensions = ['.mkv', '.mp4', '.avi', '.mov'];
    
    const episodeFile = files.find(file => {
      const hasEpisodeNum = episodePattern.test(file);
      const isVideo = videoExtensions.some(ext => file.toLowerCase().endsWith(ext));
      return hasEpisodeNum && isVideo;
    });
    
    if (episodeFile) {
      return path.join(folder.folder_path, episodeFile);
    }
    
    return null;
  } catch (error) {
    console.error(`❌ Failed to find episode file: ${error.message}`);
    return null;
  }
}

/**
 * Get the path to a specific episode file using qBittorrent API
 * This is more reliable than fuzzy matching as it gets the exact folder path from qBittorrent
 */
export async function getEpisodeFilePathFromQBittorrent(torrentHash, season, episode) {
  try {
    // * CRITICAL FIX: First check if we have a local season pack folder cached
    const cachedFolder = hasSeasonPackFolder(torrentHash);

    if (cachedFolder) {
      console.log(`📂 Using local season pack cache: ${cachedFolder.folder_path}`);

      // List all files in the local cached folder
      const files = await fs.readdir(cachedFolder.folder_path);

      // Find the episode file - match S01E01, S1E1, 1x01, with spaces, dashes, or dots after
      const episodePattern = new RegExp(`S0?${season}E0?${episode}[\\s\\.\\-]`, 'i');
      const videoExtensions = ['.mkv', '.mp4', '.avi', '.mov'];

      const episodeFile = files.find(file => {
        const hasEpisodeNum = episodePattern.test(file);
        const isVideo = videoExtensions.some(ext => file.toLowerCase().endsWith(ext));
        return hasEpisodeNum && isVideo;
      });

      if (episodeFile) {
        const fullPath = path.join(cachedFolder.folder_path, episodeFile);
        console.log(`✅ Found episode file in local cache: ${episodeFile}`);
        return fullPath;
      }

      console.log(`❌ No episode file found for S${season}E${episode} in local cache: ${cachedFolder.folder_path}`);
      console.log(`   Available files: ${files.join(', ')}`);
      // Fall through to qBittorrent API as backup
    }

    // Import qBittorrent client dynamically to avoid circular dependencies
    const { getTorrentInfo } = await import('./qbittorrentClient.js');

    // Get torrent info from qBittorrent API
    const torrentInfo = await getTorrentInfo(torrentHash);

    if (!torrentInfo || !torrentInfo.basePath) {
      console.log(`❌ Could not get torrent info for hash: ${torrentHash.substring(0, 12)}...`);
      return null;
    }

    console.log(`📁 qBittorrent reports folder path: ${torrentInfo.basePath}`);

    // * CRITICAL FIX: Check if the qBittorrent path is a remote seedbox path
    // If it's a seedbox path, we need to look in the local season packs directory instead
    const isRemotePath = torrentInfo.basePath.includes('/home/spiedz/downloads/qbittorrent/') ||
                       torrentInfo.basePath.includes('/home15/spiedz/downloads/rtorrent/');

    let searchPath = torrentInfo.basePath;

    if (isRemotePath && cachedFolder) {
      console.log(`⚠️  qBittorrent returned remote path, using local cache instead`);
      searchPath = cachedFolder.folder_path;
    } else if (isRemotePath) {
      console.log(`⚠️  qBittorrent returned remote path but no local cache available`);
      console.log(`   This indicates the season pack folder may have been cleaned up`);
      return null;
    }

    // List all files in the folder path
    const files = await fs.readdir(searchPath);

    // Find the episode file - match S01E01, S1E1, 1x01, with spaces, dashes, or dots after
    const episodePattern = new RegExp(`(?:S0?${season}E0?${episode}|${season}x0?${episode})[\\s\\.\\-]`, 'i');
    const videoExtensions = ['.mkv', '.mp4', '.avi', '.mov'];

    const episodeFile = files.find(file => {
      const hasEpisodeNum = episodePattern.test(file);
      const isVideo = videoExtensions.some(ext => file.toLowerCase().endsWith(ext));
      return hasEpisodeNum && isVideo;
    });

    if (episodeFile) {
      const fullPath = path.join(searchPath, episodeFile);
      console.log(`✅ Found episode file: ${episodeFile} (${isRemotePath ? 'using local cache' : 'using qBittorrent path'})`);
      return fullPath;
    }

    console.log(`❌ No episode file found for S${season}E${episode} in folder: ${searchPath}`);
    console.log(`   Available files: ${files.join(', ')}`);
    return null;

  } catch (error) {
    console.error(`❌ Error getting episode file from qBittorrent API: ${error.message}`);
    return null;
  }
}

/**
 * Cleanup old season pack folders (older than 7 days with all episodes done)
 */
export async function cleanupOldSeasonPacks() {
  const oldFolders = cacheDb.prepare(`
    SELECT * FROM season_pack_folders 
    WHERE last_accessed < datetime('now', '-7 days')
      AND episodes_completed >= episode_count
  `).all();
  
  console.log(`🧹 Found ${oldFolders.length} old season pack folders to cleanup`);
  
  for (const folder of oldFolders) {
    await deleteSeasonPackFolder(folder.torrent_hash);
  }
}

export default {
  hasSeasonPackFolder,
  registerSeasonPackFolder,
  markEpisodeCompleted,
  isSeasonPackComplete,
  deleteSeasonPackFolder,
  getEpisodeFilePath,
  getEpisodeFilePathFromQBittorrent,
  cleanupOldSeasonPacks
};

