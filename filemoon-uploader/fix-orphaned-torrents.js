import { getAllVideos, updateVideo } from './src/database.js';
import { removeTorrent } from './src/rutorrentClient.js';
import Client from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

const SEEDBOX_CONFIG = {
  host: process.env.SEEDBOX_HOST || 'moon.usbx.me',
  port: parseInt(process.env.SEEDBOX_PORT || '22'),
  username: process.env.SEEDBOX_USER || 'spiedz',
  password: process.env.SEEDBOX_PASS,
  downloads: process.env.SEEDBOX_DOWNLOADS || '/home/spiedz/downloads/rtorrent'
};

console.log('🔧 Fixing orphaned torrents (100% in ruTorrent but no files on seedbox)...\n');

// * Get all downloading videos
const downloadingVideos = getAllVideos({ status: 'downloading' });
console.log(`📊 Found ${downloadingVideos.length} videos marked as "downloading"\n`);

const sftp = new Client();

async function checkIfFileExists(path) {
  try {
    await sftp.stat(path);
    return true;
  } catch (error) {
    return false;
  }
}

async function main() {
  try {
    // * Connect to seedbox
    await sftp.connect({
      host: SEEDBOX_CONFIG.host,
      port: SEEDBOX_CONFIG.port,
      username: SEEDBOX_CONFIG.username,
      password: SEEDBOX_CONFIG.password
    });
    
    console.log('✅ Connected to seedbox\n');
    
    // * Get list of all files/dirs on seedbox
    const seedboxFiles = await sftp.list(SEEDBOX_CONFIG.downloads);
    const seedboxNames = new Set(seedboxFiles.map(f => f.name));
    
    console.log(`📂 Found ${seedboxFiles.length} items on seedbox\n`);
    console.log('═'.repeat(80));
    
    let fixed = 0;
    let skipped = 0;
    
    for (const video of downloadingVideos) {
      if (!video.torrent_hash) {
        console.log(`⏭️  Skipping ${video.title} (no torrent hash)`);
        skipped++;
        continue;
      }
      
      console.log(`\n🔍 Checking: ${video.title}`);
      console.log(`   Hash: ${video.torrent_hash.slice(0, 12)}...`);
      console.log(`   Progress: ${(video.download_progress * 100).toFixed(1)}%`);
      
      // * Check if this video's files exist on seedbox
      // * We can't know the exact filename, so check if torrent hash exists
      let found = false;
      
      // * Look for any file/directory containing parts of the title
      const titleWords = video.title.toLowerCase().split(' ').filter(w => w.length > 3);
      
      for (const item of seedboxFiles) {
        const itemName = item.name.toLowerCase();
        const matches = titleWords.filter(word => itemName.includes(word));
        
        if (matches.length >= 2) { // * At least 2 words match
          found = true;
          console.log(`   ✅ Found match: ${item.name}`);
          break;
        }
      }
      
      if (!found) {
        console.log(`   ❌ No files found on seedbox!`);
        console.log(`   🔄 Removing orphaned torrent from ruTorrent...`);
        
        try {
          await removeTorrent(video.torrent_hash, false);
          console.log(`   ✅ Removed torrent from ruTorrent`);
        } catch (error) {
          console.log(`   ⚠️  Failed to remove torrent: ${error.message}`);
        }
        
        console.log(`   🔄 Resetting video to "queued" for retry...`);
        updateVideo(video.id, {
          status: 'queued',
          torrent_hash: null,
          download_progress: 0,
          error_message: null
        });
        
        console.log(`   ✅ Reset to queued`);
        fixed++;
      } else {
        console.log(`   ✅ Files exist - leaving as-is`);
        skipped++;
      }
    }
    
    await sftp.end();
    
    console.log('\n' + '═'.repeat(80));
    console.log(`\n✅ Cleanup complete!`);
    console.log(`   Fixed (reset to queued): ${fixed}`);
    console.log(`   Skipped (files exist): ${skipped}`);
    console.log(`\n💡 These videos will automatically re-download on the next queue cycle.`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

main();

