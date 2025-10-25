import Database from 'better-sqlite3';

const db = new Database('./server/database/videos.db');

console.log('🔍 Clearing old stuck downloads (406, 482, 489, 490, 491, 492)...\n');

const updateStmt = db.prepare(`
  UPDATE videos 
  SET status = 'queued',
      error_message = NULL,
      torrent_hash = NULL,
      torrent_magnet = NULL,
      download_progress = 0,
      updated_at = datetime('now')
  WHERE id IN (406, 482, 489, 490, 491, 492)
`);

const result = updateStmt.run();
console.log(`✅ Reset ${result.changes} videos to queued (cleared old ruTorrent hashes)`);

db.close();
console.log('\n🚀 System will search for fresh torrents with qBittorrent + TorrentLeech');




