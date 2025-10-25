/**
 * qBittorrent API Client
 * Modern BitTorrent client with RESTful API
 */

import axios from 'axios';
import FormData from 'form-data';
import parseTorrent from 'parse-torrent';
import { QBITTORRENT } from './config.js';

// Configuration
const QBITTORRENT_CONFIG = {
  url: QBITTORRENT.URL,
  username: QBITTORRENT.USERNAME,
  password: QBITTORRENT.PASSWORD,
  downloadPath: QBITTORRENT.DOWNLOAD_PATH
};

let authCookie = null;

/**
 * Login to qBittorrent and get auth cookie
 */
async function login() {
  try {
    const response = await axios.post(
      `${QBITTORRENT_CONFIG.url}/api/v2/auth/login`,
      new URLSearchParams({
        username: QBITTORRENT_CONFIG.username,
        password: QBITTORRENT_CONFIG.password
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    
    // Get cookie from response
    const cookies = response.headers['set-cookie'];
    if (cookies && cookies.length > 0) {
      authCookie = cookies[0].split(';')[0];
      console.log('✅ qBittorrent authentication successful');
      return true;
    }
    
    throw new Error('No auth cookie received');
  } catch (error) {
    console.error('❌ qBittorrent login failed:', error.message);
    throw error;
  }
}

/**
 * Ensure we have a valid auth cookie
 */
async function ensureAuthenticated() {
  if (!authCookie) {
    await login();
  }
}

/**
 * Add a torrent via magnet link or torrent file URL
 */
export async function addTorrentViaRPC(magnetOrUrl, label = 'filemoon-movies') {
  try {
    await ensureAuthenticated();
    
    console.log('📤 Adding torrent to qBittorrent...');
    
    // qBittorrent only accepts magnet links (simpler and more reliable)
    // Convert any download links to magnet links
    let magnetLink = magnetOrUrl;
    let infoHash = null;
    
    // If not already a magnet link, it must be converted
    if (!magnetLink.startsWith('magnet:')) {
      console.log('   ⚠️  Not a magnet link, extracting hash...');
      // Try to extract hash from URL or content
      const hashMatch = magnetLink.match(/btih[:=]([A-Fa-f0-9]{32,40})/i) ||
                        magnetLink.match(/([A-Fa-f0-9]{40})/);
      
      if (hashMatch) {
        infoHash = hashMatch[1].toUpperCase();
        magnetLink = `magnet:?xt=urn:btih:${infoHash}`;
        console.log(`   🔗 Built magnet from hash: ${infoHash.substring(0, 16)}...`);
      } else {
        throw new Error('Could not extract hash from URL - not a valid magnet or download link');
      }
    } else {
      // Extract hash from magnet link
      const hashMatch = magnetLink.match(/urn:btih:([A-Fa-f0-9]{32,40})/i);
      if (hashMatch) {
        infoHash = hashMatch[1].toUpperCase();
      }
    }
    
    // Add magnet link to qBittorrent
    const form = new FormData();
    form.append('urls', magnetLink);
    form.append('category', label);
    form.append('savepath', QBITTORRENT_CONFIG.downloadPath);
    
    const response = await axios.post(
      `${QBITTORRENT_CONFIG.url}/api/v2/torrents/add`,
      form,
      {
        headers: {
          ...form.getHeaders(),
          'Cookie': authCookie
        },
        timeout: 30000
      }
    );
    
    console.log('✅ Magnet link added to qBittorrent');
    console.log(`   📝 Hash: ${infoHash?.substring(0, 16)}...`);
    return { success: true, infoHash };
    
  } catch (error) {
    console.error(`❌ qBittorrent add failed:`, error.message);
    throw error;
  }
}

/**
 * Get torrent info by hash
 */
export async function getTorrentInfo(infoHash) {
  try {
    await ensureAuthenticated();
    
    const hash = infoHash.toLowerCase();
    
    // Get torrent properties
    const response = await axios.get(
      `${QBITTORRENT_CONFIG.url}/api/v2/torrents/info`,
      {
        params: { hashes: hash },
        headers: { 'Cookie': authCookie },
        timeout: 10000
      }
    );
    
    if (!response.data || response.data.length === 0) {
      throw new Error('Torrent not found');
    }
    
    const torrent = response.data[0];
    
    // Map qBittorrent response to our format (compatible with ruTorrent code)
    const completePath = `${torrent.save_path}/${torrent.name}`.replace('//', '/');
    
    // * qBittorrent uses 'downloaded' not 'completed'
    const completedBytes = torrent.downloaded || (torrent.size * torrent.progress);
    
    return {
      hash: torrent.hash.toUpperCase(),
      name: torrent.name,
      sizeBytes: torrent.size,
      completedBytes: completedBytes,  // * Fixed: qBittorrent uses 'downloaded' field
      downloadRate: torrent.dlspeed,
      uploadRate: torrent.upspeed,
      progress: torrent.progress,
      state: torrent.state,
      seeders: torrent.num_seeds,
      peers: torrent.num_leechs,
      seedersInSwarm: torrent.num_complete,
      peersInSwarm: torrent.num_incomplete,
      isComplete: torrent.progress >= 1.0,
      savePath: torrent.save_path,
      basePath: completePath,  // Add basePath for compatibility with ruTorrent code
      category: torrent.category,
      // * Additional qBittorrent-specific fields for debugging
      size: torrent.size,
      downloaded: torrent.downloaded
    };
  } catch (error) {
    console.error(`❌ Failed to get torrent info: ${error.message}`);
    throw error;
  }
}

/**
 * List all torrents
 */
export async function listTorrents() {
  try {
    await ensureAuthenticated();
    
    const response = await axios.get(
      `${QBITTORRENT_CONFIG.url}/api/v2/torrents/info`,
      {
        headers: { 'Cookie': authCookie },
        timeout: 10000
      }
    );
    
    return response.data.map(t => ({
      hash: t.hash.toUpperCase(),
      name: t.name,
      state: t.state,
      progress: t.progress,
      size: t.size,
      savePath: t.save_path,
      basePath: `${t.save_path}/${t.name}`.replace('//', '/')
    }));
  } catch (error) {
    console.error(`❌ Failed to list torrents: ${error.message}`);
    throw error;
  }
}

/**
 * Resume a paused torrent
 */
export async function resumeTorrent(infoHash) {
  try {
    await ensureAuthenticated();
    
    const hash = infoHash.toLowerCase();
    
    await axios.post(
      `${QBITTORRENT_CONFIG.url}/api/v2/torrents/resume`,
      new URLSearchParams({ hashes: hash }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cookie': authCookie
        },
        timeout: 10000
      }
    );
    
    console.log(`▶️  Torrent resumed: ${hash.substring(0, 12)}...`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to resume torrent: ${error.message}`);
    throw error;
  }
}

/**
 * Remove a torrent
 */
export async function removeTorrent(infoHash, deleteFiles = false) {
  try {
    await ensureAuthenticated();
    
    const hash = infoHash.toLowerCase();
    
    const response = await axios.post(
      `${QBITTORRENT_CONFIG.url}/api/v2/torrents/delete`,
      new URLSearchParams({
        hashes: hash,
        deleteFiles: deleteFiles ? 'true' : 'false'
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Cookie': authCookie
        },
        timeout: 10000
      }
    );
    
    console.log(`✅ Torrent removed: ${hash.substring(0, 12)}...`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to remove torrent: ${error.message}`);
    throw error;
  }
}

/**
 * Test qBittorrent connection
 */
export async function testQBittorrentConnection() {
  try {
    console.log('🔍 Testing qBittorrent connection...');
    console.log(`   URL: ${QBITTORRENT_CONFIG.url}`);
    
    await login();
    
    // Get version info
    const versionResponse = await axios.get(
      `${QBITTORRENT_CONFIG.url}/api/v2/app/version`,
      {
        headers: { 'Cookie': authCookie },
        timeout: 5000
      }
    );
    
    console.log(`   ✅ qBittorrent version: ${versionResponse.data}`);
    
    // Get torrent count
    const torrents = await listTorrents();
    console.log(`   ✅ Active torrents: ${torrents.length}`);
    
    return {
      success: true,
      version: versionResponse.data,
      torrentCount: torrents.length
    };
  } catch (error) {
    console.error('❌ qBittorrent connection test failed:', error.message);
    throw error;
  }
}

export default {
  addTorrentViaRPC,
  getTorrentInfo,
  listTorrents,
  resumeTorrent,
  removeTorrent,
  testQBittorrentConnection
};

