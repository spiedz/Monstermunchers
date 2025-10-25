/**
 * * Check Rick and Morty S04 episodes in database
 */

import Database from 'better-sqlite3';

const db = new Database('./server/database/videos.db');

console.log('🔍 Rick and Morty S04 episodes in database:');

const episodes = db.prepare(`
  SELECT id, title, season, episode, status, download_progress, 
         torrent_hash, error_message, started_at, completed_at
  FROM videos 
  WHERE title LIKE '%Rick%Morty%' AND season = 4
  ORDER BY episode
`).all();

episodes.forEach(ep => {
  console.log(`S${ep.season}E${ep.episode.toString().padStart(2, '0')}: ${ep.status} (${ep.download_progress}%)`);
  if (ep.torrent_hash) {
    console.log(`  Hash: ${ep.torrent_hash.substring(0, 12)}...`);
  }
  if (ep.error_message) {
    console.log(`  Error: ${ep.error_message}`);
  }
  console.log('---');
});

console.log(`\\n📊 Total S04 episodes: ${episodes.length}`);
console.log(`📊 Status breakdown:`);

const statusCounts = episodes.reduce((acc, ep) => {
  acc[ep.status] = (acc[ep.status] || 0) + 1;
  return acc;
}, {});

Object.entries(statusCounts).forEach(([status, count]) => {
  console.log(`  ${status}: ${count}`);
});

db.close();




