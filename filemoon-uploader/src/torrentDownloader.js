/**
 * Torrent Downloader Module
 * Handles downloading torrents using WebTorrent
 */

import WebTorrent from 'webtorrent';
import { existsSync, mkdirSync } from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { updateVideoStatus, getVideo, addLog } from './database.js';
import { DOWNLOAD, TORRENT } from './config.js';

dotenv.config();

const DOWNLOAD_PATH = DOWNLOAD.PATH;
const MAX_CONCURRENT = DOWNLOAD.MAX_CONCURRENT;

// * Ensure download directory exists
if (!existsSync(DOWNLOAD_PATH)) {
  mkdirSync(DOWNLOAD_PATH, { recursive: true });
}

// * WebTorrent client (initialized lazily)
let client = null;

/**
 * Get or create WebTorrent client
 */
function getClient() {
  if (!client) {
    console.log('🔧 Initializing WebTorrent client...');
    client = new WebTorrent({
      maxConns: TORRENT.MAX_CONNECTIONS,
      downloadLimit: -1, // * No download limit by default
      uploadLimit: TORRENT.UPLOAD_LIMIT,
      dht: true, // * Enable DHT for more peers
      tracker: true, // * Enable trackers
      lsd: true, // * Local service discovery
    });
    
    // * Handle errors gracefully
    client.on('error', (err) => {
      console.error('⚠️  WebTorrent error:', err.message);
    });
    
    console.log('✅ WebTorrent client ready (optimized for speed)');
  }
  return client;
}

/**
 * Pause active download
 */
export function pauseTorrent(videoId) {
  const torrent = activeDownloads.get(videoId);
  
  if (torrent) {
    console.log(`⏸️  Pausing download for video ${videoId}`);
    torrent.pause();
    addLog(videoId, 'PAUSED', 'Download paused');
    return true;
  }
  
  return false;
}

/**
 * Resume paused download
 */
export function resumeTorrent(videoId) {
  const torrent = activeDownloads.get(videoId);
  
  if (torrent) {
    console.log(`▶️  Resuming download for video ${videoId}`);
    torrent.resume();
    addLog(videoId, 'RESUMED', 'Download resumed');
    return true;
  }
  
  return false;
}

// * Track active downloads
const activeDownloads = new Map();

// * Track completed videos to prevent status spam
const completedDownloads = new Set();

/**
 * Download a torrent
 * @param {number} videoId - Database video ID
 * @param {string} magnetUri - Magnet link
 * @returns {Promise<string>} - Path to downloaded file
 */
export function downloadTorrent(videoId, magnetUri) {
  return new Promise((resolve, reject) => {
    console.log(`🧲 Starting download for video ${videoId}`);
    
    // * Check if already downloading
    if (activeDownloads.has(videoId)) {
      return reject(new Error('Already downloading this video'));
    }
    
    // * Check concurrent limit
    if (activeDownloads.size >= MAX_CONCURRENT) {
      return reject(new Error('Maximum concurrent downloads reached'));
    }
    
    // * Update status to downloading
    updateVideoStatus(videoId, 'downloading', {
      started_at: new Date().toISOString()
    });
    
    // * Get WebTorrent client
    const wtClient = getClient();
    
    // * Add torrent
    const torrent = wtClient.add(magnetUri, {
      path: DOWNLOAD_PATH
    });
    
    activeDownloads.set(videoId, torrent);
    
    // * Handle torrent events
    torrent.on('metadata', () => {
      console.log(`📦 Metadata received for video ${videoId}: ${torrent.name}`);
      addLog(videoId, 'METADATA', `Torrent name: ${torrent.name}, Files: ${torrent.files.length}`);
    });
    
    torrent.on('download', () => {
      // * CRITICAL: Stop all status updates if this video has completed
      if (completedDownloads.has(videoId) || !activeDownloads.has(videoId)) {
        return;
      }
      
      const progress = (torrent.progress * 100).toFixed(2);
      const downloadSpeed = (torrent.downloadSpeed / 1024 / 1024).toFixed(2);
      const timeRemaining = torrent.timeRemaining;
      
      // * Update progress every 1% for smoother frontend display
      if (Math.floor(torrent.progress * 100) !== Math.floor((torrent.progress - 0.01) * 100)) {
        console.log(`⬇️  Video ${videoId}: ${progress}% (${downloadSpeed} MB/s)`);
        updateVideoStatus(videoId, 'downloading', {
          download_progress: torrent.progress
        });
      }
    });
    
    torrent.on('done', () => {
      // * CRITICAL: Mark as completed FIRST to block all future status updates
      if (completedDownloads.has(videoId)) {
        return; // * Already processed, prevent duplicate execution
      }
      completedDownloads.add(videoId);
      
      console.log(`✅ Download complete for video ${videoId}`);
      
      // * Get the largest file (usually the video)
      const file = torrent.files.reduce((largest, f) => 
        f.length > largest.length ? f : largest
      );
      
      const filePath = path.join(DOWNLOAD_PATH, file.path);
      const fileSize = file.length;
      
      // * Remove from active downloads IMMEDIATELY (after marking completed)
      activeDownloads.delete(videoId);
      
      // * Remove ALL event listeners to prevent any further status updates
      torrent.removeAllListeners();
      
      // * Destroy torrent immediately to stop all activity
      torrent.destroy();
      
      updateVideoStatus(videoId, 'uploading', {
        download_progress: 1.0,
        file_path: filePath,
        file_size: fileSize
      });
      
      addLog(videoId, 'DOWNLOADED', `File ready for upload: ${file.name} (${(fileSize / 1024 / 1024 / 1024).toFixed(2)} GB)`);
      
      // * Clear from completed set after a delay to allow cleanup
      setTimeout(() => completedDownloads.delete(videoId), 60000); // * 1 minute
      
      resolve(filePath);
    });
    
    torrent.on('error', (err) => {
      console.error(`❌ Download error for video ${videoId}:`, err.message);
      
      // * Mark as completed to prevent further status updates
      completedDownloads.add(videoId);
      
      updateVideoStatus(videoId, 'failed', {
        error_message: `Download failed: ${err.message}`
      });
      
      addLog(videoId, 'ERROR', err.message);
      
      activeDownloads.delete(videoId);
      torrent.destroy();
      
      // * Clear from completed set after a delay
      setTimeout(() => completedDownloads.delete(videoId), 60000);
      
      reject(err);
    });
  });
}

/**
 * Cancel a download
 */
export function cancelDownload(videoId) {
  const torrent = activeDownloads.get(videoId);
  
  if (torrent) {
    console.log(`🛑 Canceling download for video ${videoId}`);
    torrent.destroy();
    activeDownloads.delete(videoId);
    
    updateVideoStatus(videoId, 'failed', {
      error_message: 'Download canceled by user'
    });
    
    return true;
  }
  
  return false;
}

/**
 * Get download status
 */
export function getDownloadStatus(videoId) {
  const torrent = activeDownloads.get(videoId);
  
  if (!torrent) {
    return null;
  }
  
  return {
    name: torrent.name,
    progress: torrent.progress,
    downloadSpeed: torrent.downloadSpeed,
    uploadSpeed: torrent.uploadSpeed,
    numPeers: torrent.numPeers,
    timeRemaining: torrent.timeRemaining,
    downloaded: torrent.downloaded,
    uploaded: torrent.uploaded,
    totalSize: torrent.length
  };
}

/**
 * Get all active downloads
 */
export function getActiveDownloads() {
  const downloads = [];
  
  activeDownloads.forEach((torrent, videoId) => {
    downloads.push({
      videoId,
      ...getDownloadStatus(videoId)
    });
  });
  
  return downloads;
}

/**
 * Cleanup old downloads
 */
export function cleanupDownloads() {
  console.log('🧹 Cleaning up old downloads...');
  // TODO: Implement cleanup logic
}

/**
 * Shutdown WebTorrent client gracefully
 */
export function shutdown() {
  if (client) {
    console.log('🛑 Shutting down WebTorrent client...');
    client.destroy();
    client = null;
  }
}

export default {
  downloadTorrent,
  cancelDownload,
  getDownloadStatus,
  getActiveDownloads,
  cleanupDownloads
};

