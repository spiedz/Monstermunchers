/**
 * * Check Rick and Morty S04 torrents from qBittorrent
 */

import { listTorrents } from './src/qbittorrentClient.js';

async function checkRickTorrents() {
  try {
    const torrents = await listTorrents();
    const rickTorrents = torrents.filter(t => 
      t.name.toLowerCase().includes('rick') && 
      t.name.toLowerCase().includes('s04')
    );
    
    console.log('🔍 Rick and Morty S04 torrents:');
    rickTorrents.forEach(t => {
      console.log('Name:', t.name);
      console.log('Save Path:', t.savePath);
      console.log('Base Path:', t.basePath);
      console.log('Progress:', t.progress);
      console.log('State:', t.state);
      console.log('---');
    });
    
    if (rickTorrents.length === 0) {
      console.log('❌ No Rick and Morty S04 torrents found');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkRickTorrents();
