import { getAllVideos, deleteVideo } from './src/database.js';

console.log('🧹 Removing stuck old videos from before cleanup...\n');

const oldHashes = [
  'FFB32813478A', // Avengers Endgame
  '8148C169C4B8'  // Spider-Man
];

const videos = getAllVideos();

console.log(`Found ${videos.length} total videos\n`);

for (const video of videos) {
  if (video.torrent_hash && oldHashes.some(h => video.torrent_hash.includes(h))) {
    console.log(`🗑️  Removing: ${video.title} (${video.status})`);
    deleteVideo(video.id);
  }
}

const remaining = getAllVideos();
console.log(`\n✅ Done! ${remaining.length} videos remaining`);

