/**
 * * Get video ID for Rick and Morty S04
 */

import Database from 'better-sqlite3';

const db = new Database('./server/database/videos.db');

const video = db.prepare('SELECT id, title FROM videos WHERE torrent_hash = ?').get('E6031E59FE5D5A92714519D48A252CA42BE584E5');

if (video) {
  console.log('Video ID:', video.id);
  console.log('Title:', video.title);
} else {
  console.log('No video found with that torrent hash');
}

db.close();



