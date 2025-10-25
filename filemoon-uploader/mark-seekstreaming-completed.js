/**
 * Mark all videos uploaded to SeekStreaming as completed
 */

import { getAllVideos, updateVideo } from './src/database.js';

console.log('🔄 Marking SeekStreaming videos as completed...\n');

const videos = getAllVideos();
let updatedCount = 0;

videos.forEach(video => {
  // * If video has a SeekStreaming ID, mark as completed
  if (video.filemoon_id && video.status !== 'completed') {
    console.log(`✅ Marking as completed: ${video.title} (ID: ${video.id})`);
    console.log(`   SeekStreaming ID: ${video.filemoon_id}`);
    
    updateVideo(video.id, {
      status: 'completed',
      upload_progress: 100
    });
    
    updatedCount++;
  }
});

console.log(`\n✅ Updated ${updatedCount} videos to completed status`);
console.log(`\n📊 Final Stats:`);

const { getStats } = await import('./src/database.js');
const stats = getStats();
console.log(`   Total: ${stats.total}`);
console.log(`   Completed: ${stats.completed}`);
console.log(`   Queued: ${stats.queued}`);
console.log(`   Downloading: ${stats.downloading}`);
console.log(`   Failed: ${stats.failed}`);






