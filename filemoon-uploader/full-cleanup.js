import axios from 'axios';
import dotenv from 'dotenv';
import { getAllVideos, deleteVideo } from './src/database.js';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

dotenv.config();

const SEEKSTREAMING_API_URL = 'https://seekstreaming.com/api/v1';
const API_KEY = process.env.SEEKSTREAMING_API_KEY;

console.log('🧹 FULL CLEANUP - Removing all content...\n');

(async () => {
  try {
    // * 1. Clean SeekStreaming
    console.log('1️⃣  Cleaning SeekStreaming...');
    const response = await axios.get(`${SEEKSTREAMING_API_URL}/video/manage`, {
      headers: {
        'api-token': API_KEY
      },
      params: {
        perPage: 100
      }
    });

    const videos = response.data.data || [];
    console.log(`   Found ${videos.length} videos on SeekStreaming`);

    for (const video of videos) {
      try {
        await axios.delete(`${SEEKSTREAMING_API_URL}/video/manage/${video.file_code}`, {
          headers: {
            'api-token': API_KEY
          }
        });
        console.log(`   ✅ Deleted: ${video.title}`);
      } catch (error) {
        console.error(`   ❌ Failed to delete ${video.title}:`, error.message);
      }
    }

    // * 2. Clean VPS torrents directory
    console.log('\n2️⃣  Cleaning VPS torrents directory...');
    try {
      await execAsync('rm -rf /root/filemoon-uploader/server/torrents/*');
      console.log('   ✅ VPS torrents directory cleaned');
    } catch (error) {
      console.log('   ⚠️  VPS cleanup:', error.message);
    }

    // * 3. Clean Seedbox
    console.log('\n3️⃣  Cleaning Seedbox...');
    console.log('   🌱 Removing all torrents from ruTorrent...');
    
    // * Get all torrents from ruTorrent
    try {
      const ruTorrentResponse = await axios.post(
        'https://spiedz.moon.usbx.me/rutorrent/plugins/httprpc/action.php',
        'mode=list',
        {
          headers: {
            'Authorization': 'Basic ' + Buffer.from(`${process.env.RUTORRENT_USER}:${process.env.RUTORRENT_PASS}`).toString('base64'),
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );

      const torrents = ruTorrentResponse.data?.t || {};
      const hashes = Object.keys(torrents);
      
      console.log(`   Found ${hashes.length} torrents on seedbox`);

      for (const hash of hashes) {
        try {
          // * Remove torrent via Web UI
          await axios.post(
            'https://spiedz.moon.usbx.me/rutorrent/plugins/_task/action.php',
            `mode=remove&hash=${hash}`,
            {
              headers: {
                'Authorization': 'Basic ' + Buffer.from(`${process.env.RUTORRENT_USER}:${process.env.RUTORRENT_PASS}`).toString('base64'),
                'Content-Type': 'application/x-www-form-urlencoded'
              }
            }
          );
          console.log(`   ✅ Removed torrent: ${hash.substring(0, 12)}...`);
        } catch (error) {
          console.log(`   ⚠️  Failed to remove ${hash.substring(0, 12)}...:`, error.message);
        }
      }

      console.log('   ✅ Seedbox cleaned');
    } catch (error) {
      console.log('   ⚠️  Seedbox cleanup:', error.message);
    }

    // * 4. Clean Database
    console.log('\n4️⃣  Cleaning Database...');
    const allVideos = getAllVideos();
    console.log(`   Found ${allVideos.length} videos in database`);

    for (const video of allVideos) {
      deleteVideo(video.id);
    }

    const remaining = getAllVideos();
    console.log(`   ✅ Database cleaned (${remaining.length} remaining)`);

    console.log('\n✅ FULL CLEANUP COMPLETE!');
    console.log(`   SeekStreaming: ${videos.length} videos removed`);
    console.log(`   VPS: Torrents directory cleared`);
    console.log(`   Seedbox: ${hashes?.length || 0} torrents removed`);
    console.log(`   Database: ${allVideos.length} videos removed`);

  } catch (error) {
    console.error('\n❌ Error during cleanup:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
  }
})();

