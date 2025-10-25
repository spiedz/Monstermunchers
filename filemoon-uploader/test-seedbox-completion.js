/**
 * * Test seedbox completion check with qBittorrent
 */

import { checkSeedboxCompletion } from './src/seedboxDownloader.js';

async function testSeedboxCompletion() {
  try {
    console.log('🔍 Testing seedbox completion check...');
    
    // * Test with Rick and Morty S04 torrent hash
    const torrentHash = 'E6031E59FE5D5A92714519D48A252CA42BE584E5';
    const videoId = 2146; // * Real video ID from database
    
    const result = await checkSeedboxCompletion(videoId, torrentHash);
    
    console.log('📊 Result:');
    console.log('  Complete:', result.complete);
    if (result.complete) {
      console.log('  File Name:', result.fileName);
      console.log('  File Size:', result.fileSize);
      console.log('  Directory:', result.directory);
    } else {
      console.log('  Error:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testSeedboxCompletion();
