/**
 * Clean up duplicate uploads and reset database for fresh start
 */

import { getAllVideos, deleteVideo, updateVideoStatus } from './src/database.js';
import axios from 'axios';
import 'dotenv/config';

const API_KEY = process.env.SEEKSTREAMING_API_TOKEN;
const API_BASE_URL = 'https://seekstreaming.com/api/v1';

console.log('🧹 Starting cleanup...\n');

// * Step 1: Get all videos
const videos = getAllVideos();
console.log(`📊 Total videos in database: ${videos.length}`);

const byStatus = {};
videos.forEach(v => {
  byStatus[v.status] = (byStatus[v.status] || 0) + 1;
});

console.log('📈 By status:');
Object.entries(byStatus).forEach(([status, count]) => {
  console.log(`  ${status}: ${count}`);
});

// * Step 2: Remove all non-completed videos
const toRemove = videos.filter(v => v.status !== 'completed');
console.log(`\n🗑️  Removing ${toRemove.length} non-completed videos...`);

toRemove.forEach(v => {
  console.log(`  - #${v.id}: ${v.title} (${v.status})`);
  deleteVideo(v.id);
});

console.log(`✅ Removed ${toRemove.length} videos from database`);

// * Step 3: Check for duplicates on SeekStreaming
console.log('\n📹 Checking SeekStreaming for duplicates...');

try {
  const response = await axios.get(`${API_BASE_URL}/video/manage`, {
    headers: {
      'api-token': API_KEY
    },
    params: {
      perPage: 50,
      sort: 'created_at',
      order: 'desc'
    }
  });

  const seekVideos = response.data.data || [];
  console.log(`Found ${seekVideos.length} videos on SeekStreaming`);

  // * Find duplicates (same filename or title uploaded multiple times)
  const filenameCounts = {};
  seekVideos.forEach(v => {
    const name = v.name || '';
    filenameCounts[name] = (filenameCounts[name] || 0) + 1;
  });

  const duplicates = Object.entries(filenameCounts).filter(([name, count]) => count > 1);

  if (duplicates.length > 0) {
    console.log('\n⚠️  Found duplicate uploads on SeekStreaming:');
    duplicates.forEach(([name, count]) => {
      console.log(`  ${name}: ${count} copies`);
    });

    console.log('\n💡 You may want to manually delete duplicates from SeekStreaming dashboard');
    console.log('   https://seekstreaming.com/dashboard');
  } else {
    console.log('✅ No duplicates found on SeekStreaming');
  }

} catch (error) {
  console.error('❌ Error checking SeekStreaming:', error.message);
}

console.log('\n✅ Cleanup complete!');
console.log('\n📝 Summary:');
console.log(`  - Removed ${toRemove.length} non-completed videos from database`);
console.log(`  - Kept ${videos.filter(v => v.status === 'completed').length} completed videos`);

