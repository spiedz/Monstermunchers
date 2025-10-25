import { getAllVideos, deleteVideo } from './src/database.js';

console.log('🧹 Cleaning up failed videos...\n');

const failedVideos = getAllVideos({ status: 'failed' });

console.log(`Found ${failedVideos.length} failed videos:\n`);

failedVideos.forEach((video, index) => {
  console.log(`${index + 1}. ID ${video.id}: ${video.title}`);
  console.log(`   Error: ${video.error_message}`);
  console.log(`   Deleting...`);
  
  try {
    deleteVideo(video.id);
    console.log(`   ✅ Deleted\n`);
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}\n`);
  }
});

console.log(`\n✅ Cleanup complete! Deleted ${failedVideos.length} failed videos.`);

