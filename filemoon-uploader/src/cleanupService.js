/**
 * Cleanup Service
 * Automatically deletes downloaded files after successful upload
 */

import { unlinkSync, existsSync, readdirSync, statSync, rmSync } from 'fs';
import { join, dirname } from 'path';
import { DOWNLOAD } from './config.js';
import { addLog, getAllVideos } from './database.js';

/**
 * Delete a file safely
 */
export function deleteFile(filePath) {
  try {
    if (existsSync(filePath)) {
      unlinkSync(filePath);
      console.log(`🗑️  Deleted file: ${filePath}`);
      return true;
    }
  } catch (error) {
    console.error(`❌ Failed to delete ${filePath}:`, error.message);
    return false;
  }
  return false;
}

/**
 * Delete .torrent file
 */
export function deleteTorrentFile(videoId, torrentHash) {
  const torrentPath = join(DOWNLOAD.PATH, `${torrentHash}.torrent`);
  
  if (deleteFile(torrentPath)) {
    addLog(videoId, 'CLEANUP', 'Deleted .torrent file');
  }
}

/**
 * Delete video file after successful upload
 */
export function deleteVideoFile(videoId, filePath) {
  if (!filePath) return false;
  
  if (deleteFile(filePath)) {
    addLog(videoId, 'CLEANUP', `Deleted video file: ${filePath}`);
    return true;
  }
  
  return false;
}

/**
 * Delete entire torrent directory
 */
export function deleteTorrentDirectory(videoId, torrentHash) {
  const dirPath = join(DOWNLOAD.PATH, torrentHash);
  
  try {
    if (existsSync(dirPath)) {
      rmSync(dirPath, { recursive: true, force: true });
      console.log(`🗑️  Deleted directory: ${dirPath}`);
      addLog(videoId, 'CLEANUP', 'Deleted torrent directory');
      return true;
    }
  } catch (error) {
    console.error(`❌ Failed to delete directory ${dirPath}:`, error.message);
  }
  
  return false;
}

/**
 * Clean up all files for a completed video
 */
export function cleanupCompletedVideo(video) {
  console.log(`🧹 cleanupCompletedVideo called for: ${video.title}`);
  console.log(`   AUTO_DELETE setting: ${DOWNLOAD.AUTO_DELETE}`);
  console.log(`   file_path: ${video.file_path}`);
  console.log(`   torrent_hash: ${video.torrent_hash}`);
  
  if (!DOWNLOAD.AUTO_DELETE) {
    console.log('⏭️  Auto-delete is disabled, skipping cleanup');
    return;
  }
  
  console.log(`🧹 Starting cleanup for: ${video.title}`);
  
  // * Delete video file (individual episode files are deleted immediately, season pack folders are cleaned separately)
  if (video.file_path) {
    const deleted = deleteVideoFile(video.id, video.file_path);
    if (deleted) {
      console.log(`✅ Video file deleted: ${video.file_path}`);
    } else {
      console.log(`⚠️  Failed to delete video file: ${video.file_path}`);
    }
  } else {
    console.log('⚠️  No file_path found, skipping video file deletion');
  }
  
  // * Delete .torrent file
  if (video.torrent_hash) {
    deleteTorrentFile(video.id, video.torrent_hash);
    deleteTorrentDirectory(video.id, video.torrent_hash);
    console.log(`✅ Torrent files deleted for hash: ${video.torrent_hash}`);
  } else {
    console.log('⚠️  No torrent_hash found, skipping torrent file deletion');
  }
  
  // * SEASON PACK CLEANUP: Check if we can clean up the entire season pack folder
  // * This happens when all episodes are either completed or failed (no more processing needed)
  if (video.torrent_hash && video.type === 'tv' && video.season && video.episode) {
    console.log(`📦 Season pack episode completed, checking if folder can be cleaned...`);
    
    setTimeout(() => {
      Promise.all([
        import('./seasonPackCache.js'),
        import('./database.js')
      ]).then(([seasonPackCacheModule, databaseModule]) => {
        const seasonPackCache = seasonPackCacheModule.default;
        const { hasOtherVideosUsingTorrent } = databaseModule;
        
        // * Check if there are any episodes still processing (queued, downloading, uploading)
        const othersStillProcessing = hasOtherVideosUsingTorrent(video.torrent_hash, video.id);
        
        // * ADDITIONAL SAFETY CHECK: Also check if any episodes are in 'downloading' status
        // * This prevents deleting the folder when episodes were just created by Python script
        const { getAllVideos } = databaseModule;
        const allVideos = getAllVideos();
        const episodesFromSameTorrent = allVideos.filter(v => 
          v.torrent_hash === video.torrent_hash && 
          v.id !== video.id && 
          v.type === 'tv' && 
          v.season && 
          v.episode
        );
        
        const episodesStillProcessing = episodesFromSameTorrent.filter(v => 
          v.status === 'downloading' || v.status === 'uploading' || v.status === 'queued'
        );
        
        if (!othersStillProcessing && episodesStillProcessing.length === 0) {
          // * No more episodes processing, safe to delete the entire season pack folder
          console.log(`🗑️  No more episodes processing for season pack, deleting folder...`);
          seasonPackCache.deleteSeasonPackFolder(video.torrent_hash).then(() => {
            console.log(`✅ Season pack folder cleaned up (no more episodes processing)`);
          }).catch(err => {
            console.log(`⚠️  Could not clean season pack folder: ${err.message}`);
          });
        } else {
          console.log(`♻️  Keeping season pack folder - ${episodesStillProcessing.length} episodes still processing`);
        }
      }).catch(err => {
        console.log(`⚠️  Season pack cleanup check failed: ${err.message}`);
      });
    }, 60000); // * Wait 1 minute before checking if folder can be deleted
  }
  
  console.log(`✅ Cleanup complete for: ${video.title}`);
}

/**
 * Clean up old failed downloads
 * Removes files from failed downloads older than 24 hours
 */
export function cleanupOldFailures() {
  console.log('🧹 Cleaning up old failed downloads...');
  
  const videos = getAllVideos({ status: 'failed' });
  const cutoffTime = Date.now() - (24 * 60 * 60 * 1000); // * 24 hours ago
  
  let cleaned = 0;
  
  for (const video of videos) {
    const createdAt = new Date(video.created_at).getTime();
    
    if (createdAt < cutoffTime) {
      // * Old failure, clean it up
      if (video.file_path && existsSync(video.file_path)) {
        deleteVideoFile(video.id, video.file_path);
        cleaned++;
      }
      
      if (video.torrent_hash) {
        deleteTorrentFile(video.id, video.torrent_hash);
        deleteTorrentDirectory(video.id, video.torrent_hash);
      }
    }
  }
  
  console.log(`✅ Cleaned up ${cleaned} old failed download(s)`);
}

/**
 * Clean up orphaned files
 * Finds files in download directory that aren't tracked in database
 */
export function cleanupOrphanedFiles() {
  console.log('🧹 Scanning for orphaned files...');
  
  if (!existsSync(DOWNLOAD.PATH)) {
    return;
  }
  
  const allVideos = getAllVideos();
  const trackedPaths = new Set(allVideos.map(v => v.file_path).filter(Boolean));
  
  try {
    const files = readdirSync(DOWNLOAD.PATH);
    let cleaned = 0;
    
    for (const file of files) {
      const filePath = join(DOWNLOAD.PATH, file);
      const stats = statSync(filePath);
      
      // * Only check video files older than 1 hour
      const fileAge = Date.now() - stats.mtimeMs;
      const oneHour = 60 * 60 * 1000;
      
      if (fileAge > oneHour && !trackedPaths.has(filePath)) {
        // * Check if it's a video file or torrent directory
        const isVideo = /\.(mp4|mkv|avi|mov|wmv|flv|webm)$/i.test(file);
        const isTorrentDir = stats.isDirectory();
        
        if (isVideo || isTorrentDir) {
          console.log(`🗑️  Removing orphaned: ${file}`);
          
          if (isTorrentDir) {
            rmSync(filePath, { recursive: true, force: true });
          } else {
            unlinkSync(filePath);
          }
          
          cleaned++;
        }
      }
    }
    
    console.log(`✅ Cleaned up ${cleaned} orphaned file(s)`);
  } catch (error) {
    console.error('❌ Failed to scan for orphaned files:', error.message);
  }
}

/**
 * Run full cleanup cycle
 */
export function runFullCleanup() {
  console.log('🧹 Running full cleanup cycle...');
  
  cleanupOldFailures();
  cleanupOrphanedFiles();
  
  console.log('✅ Full cleanup complete');
}

export default {
  deleteFile,
  deleteTorrentFile,
  deleteVideoFile,
  deleteTorrentDirectory,
  cleanupCompletedVideo,
  cleanupOldFailures,
  cleanupOrphanedFiles,
  runFullCleanup
};

