import { readFileSync } from 'fs';

const DB_PATH = './server/database/videos.json';

try {
  const data = readFileSync(DB_PATH, 'utf8');
  const db = JSON.parse(data);
  
  console.log('📊 Videos in database:\n');
  
  db.videos.forEach(v => {
    console.log(`ID: ${v.id}`);
    console.log(`Title: ${v.title}`);
    console.log(`Hash: ${v.torrent_hash}`);
    console.log(`Hash length: ${v.torrent_hash ? v.torrent_hash.length : 0}`);
    console.log(`Status: ${v.status}`);
    console.log('');
  });
} catch (error) {
  console.error('Error:', error.message);
}

