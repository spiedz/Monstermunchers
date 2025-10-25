import { getAllVideos, updateVideoStatus } from './src/database.js';

console.log('🔄 Retrying timed-out videos that are complete on seedbox...\n');

const videos = getAllVideos();
const timedOut = videos.filter(v => 
  v.status === 'failed' && 
  v.torrent_hash &&
  (v.title.includes('Lion King') || v.title.includes('Avengers') || v.title.includes('Infinity War'))
);

console.log(`Found ${timedOut.length} timed-out videos to retry:\n`);

for (const video of timedOut) {
  console.log(`🔄 Resetting: ${video.title} (ID: ${video.id})`);
  console.log(`   Hash: ${video.torrent_hash.substring(0, 16)}...`);
  
  // * Reset to downloading status so it will be picked up again
  updateVideoStatus(video.id, 'downloading', {
    download_progress: 0,
    upload_progress: 0
  });
}

console.log(`\n✅ Done! These videos will resume from the seedbox.`);
console.log(`   The system will check if they're 100% complete and transfer them.`);

