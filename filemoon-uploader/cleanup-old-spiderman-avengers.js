import { getAllVideos, deleteVideo } from './src/database.js';

console.log('🧹 Removing old Spider-Man and Avengers videos...\n');

const videos = getAllVideos();

console.log(`Found ${videos.length} total videos\n`);

const toRemove = videos.filter(v => 
  (v.title && (v.title.includes('Spider-Man') || v.title.includes('Avengers'))) &&
  (v.status === 'downloading' || v.status === 'failed')
);

console.log(`Found ${toRemove.length} old videos to remove:\n`);

for (const video of toRemove) {
  console.log(`🗑️  Removing: ${video.title} (ID: ${video.id}, Status: ${video.status})`);
  deleteVideo(video.id);
}

const remaining = getAllVideos();
console.log(`\n✅ Done! ${remaining.length} videos remaining`);

