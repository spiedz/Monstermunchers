import axios from 'axios';
import { getAllVideos } from './src/database.js';
import { SEEKSTREAMING } from './src/config.js';

const API_KEY = SEEKSTREAMING.API_KEY;
const API_BASE_URL = SEEKSTREAMING.API_URL;

console.log('🔄 Syncing videos from SeekStreaming...\n');

if (!API_KEY) {
  console.error('❌ Error: SEEKSTREAMING_API_KEY not found in config');
  console.error('   Make sure SEEKSTREAMING_API_KEY is set in .env file');
  process.exit(1);
}

try {
  // * Get all videos from database
  const dbVideos = getAllVideos();
  console.log(`📊 Database has ${dbVideos.length} videos`);
  const dbFileIds = new Set(dbVideos.map(v => v.filemoon_id).filter(Boolean));
  console.log(`   Tracked SeekStreaming IDs: ${dbFileIds.size}`);
  
  // * Get list of videos from SeekStreaming
  console.log('\n📡 Fetching video list from SeekStreaming...');
  const response = await axios.get(`${API_BASE_URL}/video/manage`, {
    headers: {
      'api-token': API_KEY
    },
    params: {
      perPage: 100, // * Get up to 100 videos
      sort: 'created_at',
      order: 'desc'
    }
  });
  
  if (!response.data || !response.data.data || !Array.isArray(response.data.data)) {
    console.error('❌ Unexpected API response format');
    console.error('Response:', JSON.stringify(response.data, null, 2));
    process.exit(1);
  }
  
  const seekVideos = response.data.data;
  console.log(`📊 SeekStreaming has ${seekVideos.length} videos\n`);
  
  // * Find videos on SeekStreaming that are NOT in database
  const missingVideos = seekVideos.filter(video => !dbFileIds.has(video.id));
  
  console.log(`🔍 Found ${missingVideos.length} videos on SeekStreaming NOT in database:\n`);
  
  if (missingVideos.length === 0) {
    console.log('✅ All SeekStreaming videos are synced with your database!');
    process.exit(0);
  }
  
  // * Display missing videos
  missingVideos.forEach((video, index) => {
    console.log(`${index + 1}. ${video.name || 'Untitled'}`);
    console.log(`   ID: ${video.id}`);
    console.log(`   Size: ${video.size ? (video.size / 1024 / 1024 / 1024).toFixed(2) + ' GB' : 'Unknown'}`);
    console.log(`   Created: ${video.created_at || 'Unknown'}`);
    console.log(`   Embed URL: https://monstermunchers.embedseek.xyz/#${video.id}`);
    console.log(`   Stream URL: https://seekstreaming.com/f/${video.id}`);
    console.log();
  });
  
  console.log('═══════════════════════════════════════════════════════════');
  console.log('💡 RECOVERY OPTIONS:');
  console.log('═══════════════════════════════════════════════════════════');
  console.log();
  console.log('These videos are still hosted on SeekStreaming but not tracked');
  console.log('in your database. You lost the queue entries after restart.');
  console.log();
  console.log('To recover, you can:');
  console.log('1. Re-add movies manually via web dashboard (easiest)');
  console.log('2. Create a bulk import script (requires TMDB matching)');
  console.log('3. Ignore them - they\'ll stay on SeekStreaming but won\'t');
  console.log('   appear in your streaming app');
  console.log();
  console.log('💾 The videos are NOT deleted - they\'re safe on SeekStreaming!');
  console.log(`   You have ${missingVideos.length} orphaned videos taking up space.`);
  
} catch (error) {
  console.error('❌ Error:', error.message);
  if (error.response) {
    console.error('   Status:', error.response.status);
    console.error('   Data:', JSON.stringify(error.response.data, null, 2));
  }
  process.exit(1);
}
