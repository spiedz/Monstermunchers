/**
 * * Quick Status Check
 * * Simple database check without complex dependencies
 */

import Database from 'better-sqlite3';

const db = new Database('./server/database/videos.db');

console.log('🔍 Checking System Status...\n');

// * Get active episodes
const active = db.prepare(`
  SELECT title, season, episode, status, download_progress, started_at, error_message
  FROM videos 
  WHERE status IN ('downloading', 'uploading', 'processing')
  ORDER BY updated_at DESC
`).all();

console.log(`📊 Active Episodes: ${active.length}`);
active.forEach(ep => {
  console.log(`   ${ep.title} S${ep.season}E${ep.episode} - ${ep.status} (${ep.download_progress || 0}%)`);
  if (ep.error_message) {
    console.log(`      Error: ${ep.error_message}`);
  }
});

// * Get recent errors
const errors = db.prepare(`
  SELECT title, season, episode, error_message, updated_at
  FROM videos 
  WHERE error_message IS NOT NULL 
    AND updated_at > datetime('now', '-1 hour')
  ORDER BY updated_at DESC
  LIMIT 5
`).all();

console.log(`\n🚨 Recent Errors: ${errors.length}`);
errors.forEach(ep => {
  console.log(`   ${ep.title} S${ep.season}E${ep.episode}: ${ep.error_message}`);
});

// * Get status counts
const counts = db.prepare(`
  SELECT status, COUNT(*) as count
  FROM videos 
  GROUP BY status
  ORDER BY status
`).all();

console.log('\n📈 Status Counts:');
counts.forEach(row => {
  console.log(`   ${row.status}: ${row.count}`);
});

db.close();


