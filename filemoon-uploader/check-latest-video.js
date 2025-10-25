import { readFileSync } from 'fs';

const db = JSON.parse(readFileSync('./server/database/videos.json', 'utf8'));
const latest = db.videos[db.videos.length - 1];

console.log(`\n=== Latest Video (ID: ${latest.id}) ===\n`);
console.log(`Title: ${latest.title}`);
console.log(`Status: ${latest.status}`);
console.log(`Download Progress: ${(latest.download_progress * 100).toFixed(1)}%`);
console.log(`Upload Progress: ${(latest.upload_progress * 100).toFixed(1)}%`);
console.log(`Torrent Hash: ${latest.torrent_hash || 'N/A'}`);
console.log(`File Path: ${latest.file_path || 'N/A'}`);
console.log(`Started At: ${latest.started_at || 'N/A'}`);
console.log(`\n`);


