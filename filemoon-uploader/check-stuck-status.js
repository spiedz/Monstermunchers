import Database from 'better-sqlite3';

const db = new Database('./server/database/videos.db');

const stuck = db.prepare(`
  SELECT id, title, status, download_progress, torrent_hash
  FROM videos 
  WHERE id IN (406, 482, 489, 490, 491, 492)
`).all();

console.log('📋 Status of "stuck" videos:\n');
stuck.forEach(v => {
  console.log(`ID: ${v.id} | ${v.title}`);
  console.log(`   Status: ${v.status} | Progress: ${(v.download_progress * 100).toFixed(1)}%`);
  console.log(`   Hash: ${v.torrent_hash || 'None'}\n`);
});

db.close();




