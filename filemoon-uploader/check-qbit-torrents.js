import { testQBittorrentConnection, listTorrents } from './src/qbittorrentClient.js';

console.log('🔍 Checking qBittorrent torrents...\n');

testQBittorrentConnection()
  .then(async () => {
    const torrents = await listTorrents();
    console.log(`\n📊 Active torrents in qBittorrent: ${torrents.length}\n`);
    
    if (torrents.length > 0) {
      console.log('📋 Torrent list:');
      torrents.forEach((t, i) => {
        console.log(`${i + 1}. ${t.name.substring(0, 50)}...`);
        console.log(`   Hash: ${t.hash.substring(0, 16)}... | State: ${t.state} | Progress: ${(t.progress * 100).toFixed(1)}%`);
      });
    } else {
      console.log('❌ No torrents in qBittorrent yet');
    }
  })
  .catch(error => {
    console.error('❌ Error:', error.message);
  });




