/**
 * Unified Torrent Client
 * Wrapper that uses either qBittorrent or ruTorrent based on configuration
 */

import { QBITTORRENT } from './config.js';

let client = null;

/**
 * Get the active torrent client (qBittorrent or ruTorrent)
 */
async function getClient() {
  if (client) return client;
  
  if (QBITTORRENT.ENABLED) {
    console.log('🔧 Using qBittorrent client');
    client = await import('./qbittorrentClient.js');
  } else {
    console.log('🔧 Using ruTorrent client (legacy)');
    client = await import('./rutorrentClient.js');
  }
  
  return client;
}

/**
 * Add a torrent via magnet link or torrent file URL
 */
export async function addTorrentViaRPC(magnetOrUrl, label = 'filemoon-movies') {
  const torrentClient = await getClient();
  return torrentClient.addTorrentViaRPC(magnetOrUrl, label);
}

/**
 * Get torrent info by hash
 */
export async function getTorrentInfo(infoHash) {
  const torrentClient = await getClient();
  return torrentClient.getTorrentInfo(infoHash);
}

/**
 * List all torrents
 */
export async function listTorrents() {
  const torrentClient = await getClient();
  return torrentClient.listTorrents();
}

/**
 * Remove a torrent
 */
export async function removeTorrent(infoHash, deleteFiles = false) {
  const torrentClient = await getClient();
  return torrentClient.removeTorrent(infoHash, deleteFiles);
}

/**
 * Get torrent progress (compatibility wrapper)
 */
export async function getTorrentProgress(infoHash) {
  const info = await getTorrentInfo(infoHash);
  return {
    progress: info.progress || (info.completedBytes / info.sizeBytes),
    downloadRate: info.downloadRate,
    uploadRate: info.uploadRate,
    seeders: info.seeders,
    peers: info.peers,
    state: info.state,
    name: info.name
  };
}

/**
 * Check if torrent is complete
 */
export async function isTorrentComplete(infoHash) {
  const info = await getTorrentInfo(infoHash);
  return info.isComplete || info.progress >= 1.0;
}

/**
 * Test torrent client connection
 */
export async function testConnection() {
  const torrentClient = await getClient();
  
  if (QBITTORRENT.ENABLED) {
    return torrentClient.testQBittorrentConnection();
  } else {
    return torrentClient.testRuTorrentConnection();
  }
}

export default {
  addTorrentViaRPC,
  getTorrentInfo,
  listTorrents,
  removeTorrent,
  getTorrentProgress,
  isTorrentComplete,
  testConnection
};




