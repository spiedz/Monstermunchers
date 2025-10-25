import { readFileSync } from 'fs';

const db = JSON.parse(readFileSync('./server/database/videos.json', 'utf8'));

console.log(`\n=== Total Videos: ${db.videos.length} ===\n`);

db.videos.forEach(v => {
  console.log(`ID ${v.id}: ${v.title} (${v.status}) - Progress: ${(v.download_progress * 100).toFixed(0)}%`);
});

console.log('\n');


