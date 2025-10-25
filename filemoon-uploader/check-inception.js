import { readFileSync } from 'fs';

const db = JSON.parse(readFileSync('./server/database/videos.json', 'utf8'));
const v = db.videos.find(x => x.title === 'Inception');

if (!v) {
  console.log('Inception not found in database!');
  process.exit(1);
}

console.log('\n=== INCEPTION STATUS ===\n');
console.log('Status:', v.status);
console.log('Download Progress:', (v.download_progress * 100).toFixed(1) + '%');
console.log('Upload Progress:', (v.upload_progress * 100).toFixed(1) + '%');
console.log('File Size:', v.file_size ? (v.file_size / 1024 / 1024 / 1024).toFixed(2) + ' GB' : 'N/A');
console.log('File Path:', v.file_path || 'N/A');
console.log('SeekStreaming ID:', v.filemoon_id || 'N/A');
console.log('Embed URL:', v.filemoon_embed_url || 'N/A');
console.log('Stream URL:', v.filemoon_stream_url || 'N/A');
console.log('Completed At:', v.completed_at || 'N/A');
console.log('\n');


