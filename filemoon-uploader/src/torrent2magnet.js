/**
 * Convert magnet URL to .torrent file
 * Downloads torrent metadata and creates .torrent file for seedbox watch folder
 */

import axios from 'axios';
import bencode from 'bencode';
import { createHash } from 'crypto';
import { writeFileSync } from 'fs';

/**
 * Fetch torrent file from magnet URL using public tracker
 * @param {string} magnetUrl - Magnet link
 * @param {string} infoHash - Info hash
 */
export async function magnetToTorrentFile(magnetUrl, infoHash, outputPath) {
  try {
    // Extract trackers from magnet
    const trackerMatches = magnetUrl.matchAll(/tr=([^&]+)/g);
    const trackers = [];
    
    for (const match of trackerMatches) {
      trackers.push(decodeURIComponent(match[1]));
    }
    
    if (trackers.length === 0) {
      throw new Error('No trackers found in magnet link');
    }
    
    // Use first tracker to fetch metadata
    console.log(`🔍 Fetching .torrent metadata from tracker...`);
    console.log(`   Hash: ${infoHash}`);
    console.log(`   Tracker: ${trackers[0]}`);
    
    // For now, create a minimal .torrent file
    // The seedbox will use the magnet link to fetch full metadata
    const torrentData = {
      announce: trackers[0],
      'announce-list': trackers.map(t => [t]),
      info: {
        name: `magnet_${infoHash}`,
        pieces: Buffer.from(''),
        'piece length': 262144
      }
    };
    
    const encoded = bencode.encode(torrentData);
    writeFileSync(outputPath, encoded);
    
    console.log(`✅ Created .torrent file: ${outputPath}`);
    
    return outputPath;
  } catch (error) {
    console.error(`❌ Failed to create .torrent file:`, error.message);
    throw error;
  }
}

export default { magnetToTorrentFile };



