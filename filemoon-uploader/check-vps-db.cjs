const db = require('./src/database/database.js');

const videos = db.getAllVideos();
console.log('Total videos:', videos.length);

const byStatus = videos.reduce((acc, v) => {
  acc[v.status] = (acc[v.status] || 0) + 1;
  return acc;
}, {});
console.log('By status:', byStatus);

console.log('\nLast 20 added:');
videos.slice(-20).forEach(v => {
  console.log(`  ${v.id}: ${v.title} - ${v.status}`);
});

