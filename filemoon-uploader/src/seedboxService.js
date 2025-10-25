/**
 * Seedbox Service (Ultra.cc)
 * Handles SFTP file transfers and ruTorrent integration
 */

import SFTPClientPkg from 'ssh2-sftp-client';
const SFTPClient = SFTPClientPkg;
import axios from 'axios';
import { existsSync, createReadStream, createWriteStream } from 'fs';
import { basename, join } from 'path';
import dotenv from 'dotenv';

dotenv.config();

const SEEDBOX_CONFIG = {
  host: process.env.SEEDBOX_HOST || 'moon.usbx.me',
  port: parseInt(process.env.SEEDBOX_PORT || '22'),
  username: process.env.SEEDBOX_USER || 'spiedz',
  password: process.env.SEEDBOX_PASS,
  home: process.env.SEEDBOX_HOME || '/home15/spiedz',
  downloads: process.env.SEEDBOX_DOWNLOADS || '/home15/spiedz/downloads',
  watch: process.env.SEEDBOX_WATCH || '/home15/spiedz/watch',
  enabled: process.env.SEEDBOX_ENABLED === 'true'
};

const RUTORRENT_CONFIG = {
  url: process.env.RUTORRENT_URL || 'https://spiedz.moon.usbx.me',
  username: process.env.RUTORRENT_USER || 'spiedz',
  password: process.env.RUTORRENT_PASS
};

/**
 * Create SFTP connection
 */
async function createSFTPConnection() {
  const sftp = new SFTPClient();
  
  try {
    await sftp.connect({
      host: SEEDBOX_CONFIG.host,
      port: SEEDBOX_CONFIG.port,
      username: SEEDBOX_CONFIG.username,
      password: SEEDBOX_CONFIG.password,
      readyTimeout: 20000
    });
    
    return sftp;
  } catch (error) {
    console.error('❌ SFTP connection failed:', error.message);
    throw error;
  }
}

/**
 * Test seedbox connection
 */
export async function testSeedboxConnection() {
  console.log('🧪 Testing seedbox connection...');
  console.log(`   Host: ${SEEDBOX_CONFIG.host}`);
  console.log(`   User: ${SEEDBOX_CONFIG.username}`);
  
  const sftp = await createSFTPConnection();
  
  try {
    // Test directory access
    const home = await sftp.realPath('.');
    const homeExists = await sftp.exists(SEEDBOX_CONFIG.home);
    const downloadsExists = await sftp.exists(SEEDBOX_CONFIG.downloads);
    const watchExists = await sftp.exists(SEEDBOX_CONFIG.watch);
    
    console.log(`   Actual home: ${home}`);
    console.log(`   Home directory (${SEEDBOX_CONFIG.home}): ${homeExists ? '✅' : '❌'}`);
    console.log(`   Downloads directory (${SEEDBOX_CONFIG.downloads}): ${downloadsExists ? '✅' : '❌'}`);
    console.log(`   Watch directory (${SEEDBOX_CONFIG.watch}): ${watchExists ? '✅' : '❌'}`);
    
    // List files
    if (downloadsExists) {
      const files = await sftp.list(SEEDBOX_CONFIG.downloads);
      console.log(`   Files in downloads: ${files.length}`);
    }
    
    console.log('✅ Seedbox connection successful!');
    
    return {
      success: true,
      home,
      homeExists,
      downloadsExists,
      watchExists
    };
  } catch (error) {
    console.error('❌ Seedbox test failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  } finally {
    await sftp.end();
  }
}

/**
 * List files in seedbox downloads directory
 */
export async function listSeedboxFiles(directory = null) {
  const sftp = await createSFTPConnection();
  
  try {
    const targetDir = directory || SEEDBOX_CONFIG.downloads;
    const files = await sftp.list(targetDir);
    
    // Filter for video files only
    const videoFiles = files.filter(file => {
      const ext = file.name.toLowerCase();
      return ext.endsWith('.mkv') || 
             ext.endsWith('.mp4') || 
             ext.endsWith('.avi') || 
             ext.endsWith('.mov') ||
             ext.endsWith('.webm');
    });
    
    return videoFiles.map(file => ({
      name: file.name,
      size: file.size,
      path: join(targetDir, file.name),
      modified: file.modifyTime
    }));
  } finally {
    await sftp.end();
  }
}

/**
 * Download file from seedbox to local VPS
 * @param {string} remotePath - Full path on seedbox
 * @param {string} localPath - Full path on VPS
 * @param {function} onProgress - Progress callback (bytesTransferred, totalBytes, percentage)
 */
export async function downloadFromSeedbox(remotePath, localPath, onProgress) {
  console.log(`📥 Downloading from seedbox:`);
  console.log(`   Remote: ${remotePath}`);
  console.log(`   Local: ${localPath}`);
  
  const sftp = await createSFTPConnection();
  
  try {
    // Get file size
    const stat = await sftp.stat(remotePath);
    const totalBytes = stat.size;
    let bytesTransferred = 0;
    
    console.log(`   Size: ${(totalBytes / 1024 / 1024 / 1024).toFixed(2)} GB`);
    
    // Download with progress tracking
    await sftp.fastGet(remotePath, localPath, {
      step: (transferred, chunk, total) => {
        bytesTransferred = transferred;
        const percentage = (transferred / total * 100).toFixed(2);
        
        if (onProgress) {
          onProgress(transferred, total, percentage);
        }
        
        // Log every 10%
        if (Math.floor(percentage) % 10 === 0 && Math.floor(percentage) > 0) {
          const speedMBps = (transferred / 1024 / 1024 / ((Date.now() - startTime) / 1000)).toFixed(2);
          console.log(`   Progress: ${percentage}% (${speedMBps} MB/s)`);
        }
      }
    });
    
    const startTime = Date.now();
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    const avgSpeed = (totalBytes / 1024 / 1024 / duration).toFixed(2);
    
    console.log(`✅ Download complete!`);
    console.log(`   Time: ${duration}s`);
    console.log(`   Avg Speed: ${avgSpeed} MB/s`);
    
    return {
      success: true,
      path: localPath,
      size: totalBytes,
      duration,
      avgSpeed
    };
  } catch (error) {
    console.error(`❌ Download failed:`, error.message);
    throw error;
  } finally {
    await sftp.end();
  }
}

/**
 * Delete file from seedbox
 */
export async function deleteSeedboxFile(remotePath) {
  console.log(`🗑️  Deleting from seedbox: ${remotePath}`);
  
  const sftp = await createSFTPConnection();
  
  try {
    const exists = await sftp.exists(remotePath);
    
    if (exists) {
      await sftp.delete(remotePath);
      console.log(`✅ Deleted: ${basename(remotePath)}`);
      return true;
    } else {
      console.log(`⚠️  File not found: ${basename(remotePath)}`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Delete failed:`, error.message);
    return false;
  } finally {
    await sftp.end();
  }
}

/**
 * Add torrent to ruTorrent via magnet link or .torrent file
 */
export async function addTorrentToRuTorrent(magnetUrl, label = 'filemoon') {
  if (!RUTORRENT_CONFIG.password) {
    throw new Error('ruTorrent password not configured');
  }
  
  console.log(`📤 Adding torrent to seedbox...`);
  console.log(`   Label: ${label}`);
  
  try {
    const auth = Buffer.from(`${RUTORRENT_CONFIG.username}:${RUTORRENT_CONFIG.password}`).toString('base64');
    
    // Add via ruTorrent RPC
    const response = await axios.post(
      `${RUTORRENT_CONFIG.url}/php/addtorrent.php`,
      new URLSearchParams({
        url: magnetUrl,
        label: label,
        dir_edit: SEEDBOX_CONFIG.downloads
      }),
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        timeout: 10000
      }
    );
    
    console.log(`✅ Torrent added to seedbox`);
    
    return {
      success: true,
      response: response.data
    };
  } catch (error) {
    console.error(`❌ Failed to add torrent:`, error.message);
    throw error;
  }
}

/**
 * Get list of torrents from ruTorrent
 */
export async function getRuTorrentTorrents() {
  if (!RUTORRENT_CONFIG.password) {
    throw new Error('ruTorrent password not configured');
  }
  
  try {
    const auth = Buffer.from(`${RUTORRENT_CONFIG.username}:${RUTORRENT_CONFIG.password}`).toString('base64');
    
    const response = await axios.post(
      `${RUTORRENT_CONFIG.url}/plugins/httprpc/action.php`,
      'mode=list',
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        timeout: 10000
      }
    );
    
    return response.data;
  } catch (error) {
    console.error(`❌ Failed to get torrents:`, error.message);
    return null;
  }
}

/**
 * Check if torrent is completed
 * @param {string} infoHash - Torrent info hash
 */
export async function isTorrentComplete(infoHash) {
  try {
    const torrents = await getRuTorrentTorrents();
    
    if (!torrents || !torrents.t) {
      return false;
    }
    
    // Check if torrent exists and is complete
    const torrent = torrents.t[infoHash.toUpperCase()];
    
    if (!torrent) {
      return false;
    }
    
    // Check completion percentage (index 4 = downloaded bytes, index 5 = total bytes)
    const downloaded = parseInt(torrent[4]) || 0;
    const total = parseInt(torrent[5]) || 1;
    const percentage = (downloaded / total) * 100;
    
    return percentage >= 100;
  } catch (error) {
    console.error(`❌ Failed to check torrent status:`, error.message);
    return false;
  }
}

/**
 * Wait for torrent to complete on seedbox
 * @param {string} infoHash - Torrent info hash
 * @param {number} maxWaitMinutes - Maximum time to wait
 * @param {function} onProgress - Progress callback
 */
export async function waitForTorrentCompletion(infoHash, maxWaitMinutes = 60, onProgress) {
  console.log(`⏳ Waiting for torrent to complete on seedbox...`);
  console.log(`   Hash: ${infoHash}`);
  console.log(`   Max wait: ${maxWaitMinutes} minutes`);
  
  const startTime = Date.now();
  const maxWaitMs = maxWaitMinutes * 60 * 1000;
  const checkInterval = 30000; // Check every 30 seconds
  
  while (true) {
    const elapsed = Date.now() - startTime;
    
    if (elapsed > maxWaitMs) {
      throw new Error(`Timeout: Torrent did not complete in ${maxWaitMinutes} minutes`);
    }
    
    try {
      const isComplete = await isTorrentComplete(infoHash);
      
      if (isComplete) {
        console.log(`✅ Torrent completed on seedbox!`);
        return true;
      }
      
      // Get progress if possible
      const torrents = await getRuTorrentTorrents();
      if (torrents && torrents.t) {
        const torrent = torrents.t[infoHash.toUpperCase()];
        if (torrent) {
          const downloaded = parseInt(torrent[4]) || 0;
          const total = parseInt(torrent[5]) || 1;
          const percentage = ((downloaded / total) * 100).toFixed(2);
          const speedBps = parseInt(torrent[11]) || 0;
          const speedMBps = (speedBps / 1024 / 1024).toFixed(2);
          
          console.log(`   Seedbox: ${percentage}% complete (${speedMBps} MB/s)`);
          
          if (onProgress) {
            onProgress(downloaded, total, percentage, speedMBps);
          }
        }
      }
    } catch (error) {
      console.error(`⚠️  Status check error:`, error.message);
    }
    
    // Wait before next check
    await new Promise(resolve => setTimeout(resolve, checkInterval));
  }
}

/**
 * Check if seedbox is enabled and configured
 */
export function isSeedboxEnabled() {
  return SEEDBOX_CONFIG.enabled && 
         SEEDBOX_CONFIG.password && 
         RUTORRENT_CONFIG.password;
}

/**
 * Get seedbox configuration (without passwords)
 */
export function getSeedboxConfig() {
  return {
    enabled: SEEDBOX_CONFIG.enabled,
    host: SEEDBOX_CONFIG.host,
    username: SEEDBOX_CONFIG.username,
    home: SEEDBOX_CONFIG.home,
    downloads: SEEDBOX_CONFIG.downloads,
    rutorrentUrl: RUTORRENT_CONFIG.url
  };
}

export default {
  testSeedboxConnection,
  listSeedboxFiles,
  downloadFromSeedbox,
  deleteSeedboxFile,
  addTorrentToRuTorrent,
  getRuTorrentTorrents,
  isTorrentComplete,
  waitForTorrentCompletion,
  isSeedboxEnabled,
  getSeedboxConfig
};

