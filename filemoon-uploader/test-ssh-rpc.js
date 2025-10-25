import { addTorrentViaSSH, listTorrentsViaSSH, checkTorrentCompleteViaSSH, getTorrentPath } from './src/seedboxRPC.js';

// Small test torrent
const testMagnet = 'magnet:?xt=urn:btih:52255C75A5E71A4BEE683D20EA4464945EF87B77&dn=Rick%20and%20Morty%20S08E06&tr=udp://tracker.opentrackr.org:1337';
const testHash = '52255C75A5E71A4BEE683D20EA4464945EF87B77';

console.log('🧪 Testing SSH RPC...\n');

async function test() {
  try {
    // Test adding torrent
    console.log('1. Adding test torrent via SSH...');
    const result = await addTorrentViaSSH(testMagnet);
    console.log('✅ Success!');
    console.log('   Output:', result.output);
    console.log('');
    
    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Check if complete
    console.log('2. Checking if torrent is complete...');
    const isComplete = await checkTorrentCompleteViaSSH(testHash);
    console.log(`   Complete: ${isComplete}`);
    console.log('');
    
    // Get path
    console.log('3. Getting torrent path...');
    const path = await getTorrentPath(testHash);
    console.log(`   Path: ${path}`);
    console.log('');
    
    console.log('✅ All SSH RPC tests passed!');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.error('Stack:', error.stack);
    process.exit(1);
  }
}

test();



