import { addTorrentViaRPC, listTorrents, getTorrentProgress } from './src/rutorrentClient.js';

// Test torrent (Rick and Morty - small file)
const testMagnet = 'magnet:?xt=urn:btih:52255C75A5E71A4BEE683D20EA4464945EF87B77&dn=Rick%20and%20Morty%20S08E06%201080p%20WEB%20H264-SuccessfulCrab&tr=udp%3A%2F%2Ftracker.opentrackr.org%3A1337';
const testHash = '52255C75A5E71A4BEE683D20EA4464945EF87B77';

console.log('🧪 Testing ruTorrent XML-RPC...\n');

async function test() {
  try {
    // Test adding torrent
    console.log('1. Testing addTorrent...');
    await addTorrentViaRPC(testMagnet, 'test');
    console.log('✅ Add torrent successful!\n');
    
    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Test getting progress
    console.log('2. Testing getTorrentProgress...');
    const progress = await getTorrentProgress(testHash);
    if (progress) {
      console.log('✅ Progress check successful!');
      console.log(`   Name: ${progress.name}`);
      console.log(`   Progress: ${progress.percentage}%`);
      console.log(`   Speed: ${progress.downloadSpeed} MB/s`);
      console.log(`   Complete: ${progress.isComplete}`);
    } else {
      console.log('⚠️  Torrent not found yet (may need more time)');
    }
    
    console.log('\n✅ XML-RPC tests complete!');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.error('Full error:', error);
    process.exit(1);
  }
}

test();



