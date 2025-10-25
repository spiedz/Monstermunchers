import { getVideo } from './src/database.js';

const v14 = getVideo(14);
const v15 = getVideo(15);

console.log('\n=== Video 14 (Inception) ===');
console.log('Title:', v14?.title);
console.log('Status:', v14?.status);
console.log('Hash:', v14?.torrent_hash);
console.log('File:', v14?.file_path);
console.log('SeekStreaming ID:', v14?.filemoon_id);

console.log('\n=== Video 15 (Wolf of Wall Street) ===');
console.log('Title:', v15?.title);
console.log('Status:', v15?.status);
console.log('Hash:', v15?.torrent_hash);
console.log('File:', v15?.file_path);
console.log('SeekStreaming ID:', v15?.filemoon_id);

if (v14?.torrent_hash === v15?.torrent_hash) {
  console.log('\n🚨 CRITICAL: Both videos have the SAME torrent hash!');
  console.log('   This is the race condition bug!');
} else {
  console.log('\n✅ Videos have different hashes');
}

