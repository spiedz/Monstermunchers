import Database from 'better-sqlite3';
const db = new Database('/root/filemoon-uploader/server/database/videos.db');

console.log('🔍 Database Schema:');
const schema = db.prepare('PRAGMA table_info(videos)').all();
schema.forEach(s => {
  console.log(`${s.name} - ${s.type}`);
});

db.close();
