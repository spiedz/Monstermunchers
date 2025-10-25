import { getAllVideos } from './src/database.js';

const videos = getAllVideos();
const byStatus = videos.reduce((acc, v) => {
  acc[v.status] = (acc[v.status] || 0) + 1;
  return acc;
}, {});

console.log('📊 Database Stats:');
console.log('Total videos:', videos.length);
console.log('By status:', byStatus);
console.log();

const failed = videos.filter(v => v.status === 'failed');
console.log(`❌ Failed videos (${failed.length}):`);
failed.forEach(v => {
  console.log(`  ID ${v.id}: ${v.title}`);
});

