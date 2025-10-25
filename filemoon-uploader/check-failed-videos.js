import { getAllVideos } from './src/database.js';

console.log('📋 Checking all failed videos...\n');

const videos = getAllVideos();
const failed = videos.filter(v => v.status === 'failed');

console.log(`Found ${failed.length} failed videos:\n`);

for (const video of failed) {
  console.log(`ID: ${video.id}`);
  console.log(`Title: ${video.title}`);
  console.log(`Status: ${video.status}`);
  console.log(`Hash: ${video.torrent_hash || 'N/A'}`);
  console.log(`Error: ${video.error_message || 'N/A'}`);
  console.log('---');
}

console.log(`\n📊 Summary:`);
console.log(`Total Videos: ${videos.length}`);
console.log(`Failed: ${failed.length}`);
console.log(`Completed: ${videos.filter(v => v.status === 'completed').length}`);
console.log(`Downloading: ${videos.filter(v => v.status === 'downloading').length}`);
console.log(`Queued: ${videos.filter(v => v.status === 'queued').length}`);

