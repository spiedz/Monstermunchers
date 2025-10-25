const fs = require('fs');
const data = JSON.parse(fs.readFileSync('temp-videos.json', 'utf8'));

console.log('Total videos:', data.videos.length);

const statuses = {};
data.videos.forEach(v => {
  statuses[v.status] = (statuses[v.status] || 0) + 1;
});

console.log('\n📊 By status:', statuses);

console.log('\n📋 All videos:');
data.videos.forEach(v => {
  console.log(`  ${v.id}: ${v.title} - ${v.status}`);
});

