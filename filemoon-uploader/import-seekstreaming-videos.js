/**
 * Import orphaned SeekStreaming videos into database as completed
 * Recovers videos that were lost during database corruption
 */

import axios from 'axios';
import { getAllVideos, addVideo } from './src/database.js';
import { SEEKSTREAMING } from './src/config.js';

const API_KEY = SEEKSTREAMING.API_KEY;
const API_BASE_URL = SEEKSTREAMING.API_URL;

console.log('═══════════════════════════════════════════════════════════');
console.log('📥 IMPORTING ORPHANED VIDEOS FROM SEEKSTREAMING');
console.log('═══════════════════════════════════════════════════════════\n');

if (!API_KEY) {
  console.error('❌ Error: SEEKSTREAMING_API_KEY not found in config');
  process.exit(1);
}

try {
  // * Step 1: Get all videos from database
  console.log('📊 Step 1: Loading current database...');
  const dbVideos = getAllVideos();
  const dbFileIds = new Set(dbVideos.map(v => v.filemoon_id).filter(Boolean));
  console.log(`✅ Database has ${dbVideos.length} videos`);
  console.log(`   Tracked SeekStreaming IDs: ${dbFileIds.size}\n`);
  
  // * Step 2: Fetch all videos from SeekStreaming
  console.log('📡 Step 2: Fetching videos from SeekStreaming...');
  const response = await axios.get(`${API_BASE_URL}/video/manage`, {
    headers: {
      'api-token': API_KEY
    },
    params: {
      perPage: 100,
      sort: 'created_at',
      order: 'desc'
    }
  });
  
  if (!response.data || !response.data.data || !Array.isArray(response.data.data)) {
    console.error('❌ Unexpected API response format');
    process.exit(1);
  }
  
  const seekVideos = response.data.data;
  console.log(`✅ SeekStreaming has ${seekVideos.length} videos\n`);
  
  // * Step 3: Find videos NOT in database
  const missingVideos = seekVideos.filter(video => !dbFileIds.has(video.id));
  
  console.log(`🔍 Found ${missingVideos.length} videos to import\n`);
  
  if (missingVideos.length === 0) {
    console.log('✅ All SeekStreaming videos are already in database!');
    process.exit(0);
  }
  
  // * Step 4: Import missing videos
  console.log('📥 Step 3: Importing videos...\n');
  let importedCount = 0;
  let errorCount = 0;
  
  for (const video of missingVideos) {
    try {
      const videoData = {
        title: video.name || 'Unknown Title',
        tmdb_id: null, // * We don't have TMDB ID from SeekStreaming
        type: 'movie',
        status: 'completed',
        download_progress: 100,
        upload_progress: 100,
        file_size: video.size || null,
        filemoon_id: video.id,
        filemoon_embed_url: `https://monstermunchers.embedseek.xyz/#${video.id}`,
        filemoon_stream_url: `https://seekstreaming.com/f/${video.id}`,
        priority: 0
      };
      
      const newId = addVideo(videoData);
      
      console.log(`✅ Imported: ${video.name || 'Untitled'}`);
      console.log(`   Database ID: ${newId}`);
      console.log(`   SeekStreaming ID: ${video.id}`);
      console.log(`   Size: ${video.size ? (video.size / 1024 / 1024 / 1024).toFixed(2) + ' GB' : 'Unknown'}`);
      console.log();
      
      importedCount++;
    } catch (error) {
      console.error(`❌ Failed to import: ${video.name}`);
      console.error(`   Error: ${error.message}\n`);
      errorCount++;
    }
  }
  
  // * Step 5: Summary
  console.log('═══════════════════════════════════════════════════════════');
  console.log('✅ IMPORT COMPLETE!');
  console.log('═══════════════════════════════════════════════════════════\n');
  console.log(`📊 Summary:`);
  console.log(`   Videos imported: ${importedCount}`);
  console.log(`   Errors: ${errorCount}`);
  console.log();
  
  // * Show updated stats
  const { getStats } = await import('./src/database.js');
  const stats = getStats();
  console.log(`📊 Updated Database Stats:`);
  console.log(`   Total: ${stats.total}`);
  console.log(`   Completed: ${stats.completed}`);
  console.log(`   Queued: ${stats.queued}`);
  console.log(`   Downloading: ${stats.downloading}`);
  console.log(`   Failed: ${stats.failed}`);
  console.log();
  console.log('🎉 All recovered videos are now available in your streaming app!');
  
} catch (error) {
  console.error('❌ Import failed:', error.message);
  if (error.response) {
    console.error('   Status:', error.response.status);
    console.error('   Data:', JSON.stringify(error.response.data, null, 2));
  }
  process.exit(1);
}






