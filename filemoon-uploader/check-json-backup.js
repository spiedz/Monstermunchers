import fs from 'fs';

console.log('📊 Checking JSON backup...\n');

const data = JSON.parse(fs.readFileSync('./server/database/backups/videos-2025-10-15T17-00-01-089Z.json', 'utf8'));
const videos = data.videos || data;

console.log(`Videos in backup: ${videos.length}`);

console.log('\nSample videos:');
videos.slice(0, 10).forEach(v => {
  const episode = v.episode ? `E${v.episode}` : '';
  console.log(`${v.title} S${v.season}${episode} - ${v.status}`);
});

// Count by status
const statusCounts = videos.reduce((acc, v) => {
  acc[v.status] = (acc[v.status] || 0) + 1;
  return acc;
}, {});

console.log('\nStatus breakdown:');
Object.entries(statusCounts).forEach(([status, count]) => {
  console.log(`  ${status}: ${count}`);
});

console.log(`\nTotal videos: ${videos.length}`);
