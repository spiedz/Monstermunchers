import { readFileSync } from 'fs';

const db = JSON.parse(readFileSync('./server/database/videos.json', 'utf8'));
const jp = db.videos.find(v => v.title.toLowerCase().includes('jurassic'));

if (!jp) {
  console.log('❌ Jurassic Park not found!');
  process.exit(1);
}

console.log('\n🦖 JURASSIC PARK STATUS\n');
console.log('Title:', jp.title);
console.log('Status:', jp.status);
console.log('Progress:', (jp.download_progress * 100) + '%');
console.log('File Size:', (jp.file_size / 1024 / 1024 / 1024).toFixed(2), 'GB');
console.log('\n📺 SeekStreaming Info:');
console.log('ID:', jp.filemoon_id || 'N/A');
console.log('Embed URL:', jp.filemoon_embed_url || 'N/A');
console.log('Stream URL:', jp.filemoon_stream_url || 'N/A');
console.log('\n✅ Completed at:', jp.completed_at);
console.log();


