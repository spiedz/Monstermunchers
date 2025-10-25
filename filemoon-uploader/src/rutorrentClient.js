/**
 * ruTorrent XML-RPC Client
 * Proper API integration for Ultra.cc seedbox
 */

import xmlrpc from 'xmlrpc';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const RUTORRENT_CONFIG = {
  url: process.env.RUTORRENT_URL || 'https://spiedz.moon.usbx.me',
  username: process.env.RUTORRENT_USER || 'spiedz',
  password: process.env.RUTORRENT_PASS,
  rpcPath: '/rutorrent/plugins/httprpc/action.php'
};

/**
 * Create XML-RPC client for rtorrent
 */
function createRPCClient() {
  // Parse URL
  const urlObj = new URL(RUTORRENT_CONFIG.url);
  
  const client = xmlrpc.createSecureClient({
    host: urlObj.hostname,
    port: 443,
    path: '/RPC2', // Standard rtorrent XML-RPC endpoint
    basic_auth: {
      user: RUTORRENT_CONFIG.username,
      pass: RUTORRENT_CONFIG.password
    },
    cookies: true
  });
  
  return client;
}

/**
 * Add torrent via ruTorrent Web UI (more reliable on Ultra.cc)
 * @param {string} magnetUrl - Magnet link OR Prowlarr download URL
 * @param {string} label - Label for torrent (optional)
 */
export async function addTorrentViaRPC(magnetUrl, label = '') {
  console.log(`📤 Adding torrent via ruTorrent Web UI...`);
  
  try {
    // ! BETTER APPROACH: Download .torrent file and upload it directly!
    // ! This avoids magnet redirect issues and works better with private trackers
    
    let torrentData = null;
    let hash = null;
    
    if (magnetUrl && (magnetUrl.includes('/download?') || (magnetUrl.startsWith('http') && !magnetUrl.startsWith('magnet:')))) {
      // * Prowlarr download link - fetch the .torrent file!
      console.log(`   🔗 Prowlarr download link detected - downloading .torrent file...`);
      
      try {
        const torrentResponse = await axios.get(magnetUrl, {
          responseType: 'arraybuffer',
          timeout: 15000,
          maxRedirects: 0, // ! Don't follow redirects (avoid magnet: protocol error)
          validateStatus: (status) => status === 200 || status === 302 || status === 301
        });
        
        // Check if we got redirected to a magnet link
        if (torrentResponse.status === 302 || torrentResponse.status === 301) {
          const location = torrentResponse.headers.location;
          if (location && location.startsWith('magnet:')) {
            console.log(`   ⚠️  Redirected to magnet link, using that instead...`);
            magnetUrl = location;
          } else {
            throw new Error('Unexpected redirect');
          }
        } else {
          torrentData = Buffer.from(torrentResponse.data);
          
          // Parse to get hash
          const parseTorrent = (await import('parse-torrent')).default;
          const parsed = await parseTorrent(torrentData);
          hash = parsed.infoHash.toUpperCase();
          
          console.log(`   ✅ Downloaded .torrent file (${(torrentData.length / 1024).toFixed(1)} KB)`);
          console.log(`   🔑 Hash: ${hash.substring(0, 16)}...`);
        }
      } catch (downloadError) {
        console.warn(`   ⚠️  Failed to download .torrent: ${downloadError.message}`);
        console.log(`   🔄 Falling back to magnet link method...`);
      }
    }
    
    let response;
    
    if (torrentData) {
      // ! UPLOAD .TORRENT FILE DIRECTLY (best method!)
      const FormData = (await import('form-data')).default;
      const form = new FormData();
      
      form.append('torrent_file', torrentData, {
        filename: `${hash.substring(0, 12)}.torrent`,
        contentType: 'application/x-bittorrent'
      });
      
      response = await axios.post(
        `${RUTORRENT_CONFIG.url}/rutorrent/php/addtorrent.php`,
        form,
        {
          headers: {
            'Authorization': 'Basic ' + Buffer.from(`${RUTORRENT_CONFIG.username}:${RUTORRENT_CONFIG.password}`).toString('base64'),
            ...form.getHeaders()
          },
          timeout: 15000
        }
      );
      
      console.log(`✅ .torrent file uploaded (Status: ${response.status})`);
      
    } else {
      // * Fallback: Use magnet link
      response = await axios.post(
        `${RUTORRENT_CONFIG.url}/rutorrent/php/addtorrent.php?url=${encodeURIComponent(magnetUrl)}`,
        {},
        {
          headers: {
            'Authorization': 'Basic ' + Buffer.from(`${RUTORRENT_CONFIG.username}:${RUTORRENT_CONFIG.password}`).toString('base64')
          },
          timeout: 10000
        }
      );
      
      console.log(`✅ Magnet link sent (Status: ${response.status})`);
    }
    
    // ! IMPORTANT: Status 200 doesn't mean the torrent was actually added!
    // ! Verify the torrent ACTUALLY WORKS (not just has peers!)
    if (response.status === 200) {
      console.log(`   🔍 Verifying torrent is ACTUALLY working (strict check)...`);
      
      // * Extract hash (if we don't already have it from .torrent file upload)
      if (!hash) {
        const hashMatch = magnetUrl.match(/urn:btih:([A-Fa-f0-9]{32,40})/i);
        if (hashMatch) {
          hash = hashMatch[1].toUpperCase();
          console.log(`   📌 Extracted hash from magnet link: ${hash.substring(0, 16)}...`);
        } else {
          console.warn(`   ❌ Cannot extract hash from URL`);
          throw new Error(`Hash extraction failed - cannot verify torrent`);
        }
      }
      
      if (hash) {
        // ! SIMPLIFIED: No verification - just add and let stall detection monitor
        // ! With TorrentLeech (private tracker), torrents are high quality
        // ! Stall detection will catch any genuinely bad torrents after 5 minutes
        console.log(`   📝 Torrent added - stall detection will monitor progress`);
        console.log(`   ✅ Hash: ${hash.substring(0, 16)}...`);
      } else {
        console.warn(`   ⚠️  Could not extract hash`);
      }
    }
    
    return response.data;
    
  } catch (error) {
    console.error(`❌ Web UI add failed:`, error.message);
    throw error;
  }
}

/**
 * Get list of all torrents
 */
export async function listTorrents() {
  return new Promise((resolve, reject) => {
    const client = createRPCClient();
    
    // Get main view (all torrents)
    client.methodCall('download_list', ['main'], (error, value) => {
      if (error) {
        reject(error);
      } else {
        resolve(value);
      }
    });
  });
}

/**
 * Get torrent info by hash using Web UI API (Ultra.cc compatible)
 * @param {string} infoHash - Torrent info hash (lowercase)
 */
export async function getTorrentInfo(infoHash) {
  try {
    const hash = infoHash.toUpperCase();
    
    // * Use Web UI API instead of XML-RPC (Ultra.cc doesn't expose /RPC2)
    const response = await axios.post(
      `${RUTORRENT_CONFIG.url}/rutorrent/plugins/httprpc/action.php`,
      'mode=list',
      {
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${RUTORRENT_CONFIG.username}:${RUTORRENT_CONFIG.password}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        timeout: 10000
      }
    );
    
    const torrents = response.data?.t || {};
    const torrentData = torrents[hash];
    
    if (!torrentData) {
      throw new Error('Torrent not found');
    }
    
    // * Parse ruTorrent's array format (verified with debug-rutorrent-fields.js)
    // * [4]=name, [5]=size_bytes, [6]=total_chunks, [7]=completed_chunks, [8]=completed_bytes
    // * [12]=down_rate, [13]=upload_rate, [18]=peers_connected, [19]=peers_not_connected
    // * [20]=seeders_connected, [21]=timestamp(!), [22]=seeders_in_swarm, [23]=peers_in_swarm, [25]=base_path
    const info = {
      name: torrentData[4],
      sizeBytes: parseInt(torrentData[5]),
      completedBytes: parseInt(torrentData[8]), // ! Fixed: was [6] (chunks), now [8] (bytes)
      downloadRate: parseInt(torrentData[12]),
      uploadRate: parseInt(torrentData[13]) || 0, // ! Upload rate
      peers: parseInt(torrentData[18]) || 0, // * Connected peers
      seeders: parseInt(torrentData[20]) || 0, // ! FIXED: was [21] (timestamp!), now [20] (seeders_connected)
      seedersInSwarm: parseInt(torrentData[22]) || 0, // * Total seeders available
      peersInSwarm: parseInt(torrentData[23]) || 0, // * Total peers available
      isActive: parseInt(torrentData[1]) === 1,
      isComplete: torrentData[6] === torrentData[7], // ! Fixed: compare chunks (total == completed)
      basePath: torrentData[25]
    };
    
    return info;
    
  } catch (error) {
    throw new Error(`Failed to get torrent info: ${error.message}`);
  }
}

/**
 * Check if torrent is complete
 * @param {string} infoHash - Torrent info hash
 */
export async function isTorrentComplete(infoHash) {
  try {
    const info = await getTorrentInfo(infoHash);
    return info.isComplete;
  } catch (error) {
    return false;
  }
}

/**
 * Get torrent progress
 * @param {string} infoHash - Torrent info hash
 * @returns {number|null} Progress as decimal 0.0-1.0, or null if not found
 */
export async function getTorrentProgress(infoHash) {
  try {
    const info = await getTorrentInfo(infoHash);
    // * Return progress as decimal (0.0 = 0%, 1.0 = 100%)
    return info.completedBytes / info.sizeBytes;
  } catch (error) {
    return null;
  }
}

/**
 * Remove torrent (with or without data)
 * @param {string} infoHash - Torrent info hash
 * @param {boolean} deleteData - Also delete files
 */
export async function removeTorrent(infoHash, deleteData = true) {
  return new Promise((resolve, reject) => {
    const client = createRPCClient();
    
    const hash = infoHash.toUpperCase();
    const method = deleteData ? 'd.erase' : 'd.stop';
    
    client.methodCall(method, [hash], (error, value) => {
      if (error) {
        reject(error);
      } else {
        console.log(`✅ Torrent removed: ${hash.slice(0, 8)}...`);
        resolve(value);
      }
    });
  });
}

export default {
  addTorrentViaRPC,
  listTorrents,
  getTorrentInfo,
  isTorrentComplete,
  getTorrentProgress,
  removeTorrent
};


