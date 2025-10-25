/**
 * Lookup Torrent Details from ruTorrent
 */

import { getAllVideos } from './src/database.js';
import { getTorrentInfo } from './src/rutorrentClient.js';

async function lookupTorrents() {
  const allVideos = getAllVideos();
  
  // Get Stranger Things Season 2 downloading episodes
  const downloading = allVideos.filter(v => 
    v.title?.toLowerCase().includes('stranger things') && 
    v.season === 2 &&
    v.status === 'downloading'
  ).sort((a, b) => a.episode - b.episode);
  
  if (downloading.length === 0) {
    console.log('❌ No Stranger Things Season 2 episodes currently downloading');
    return;
  }
  
  console.log(`\n📺 Stranger Things Season 2 - Torrent Details from ruTorrent\n`);
  console.log('=' .repeat(100));
  
  for (const v of downloading) {
    console.log(`\n📺 Episode S${v.season?.toString().padStart(2, '0')}E${v.episode?.toString().padStart(2, '0')}`);
    console.log('   ' + '-'.repeat(95));
    
    try {
      const torrentInfo = await getTorrentInfo(v.torrent_hash);
      
      if (torrentInfo) {
        console.log(`   📝 Title: ${torrentInfo.name}`);
        console.log(`   🔑 Hash: ${v.torrent_hash}`);
        console.log(`   📊 Progress: ${torrentInfo.progress.toFixed(1)}%`);
        console.log(`   💾 Size: ${(torrentInfo.size / 1024 / 1024 / 1024).toFixed(2)} GB`);
        console.log(`   ⬇️  Downloaded: ${(torrentInfo.downloaded / 1024 / 1024 / 1024).toFixed(2)} GB`);
        console.log(`   🌱 Seeders: ${torrentInfo.seeders || 0} connected`);
        console.log(`   📥 Download Rate: ${(torrentInfo.downloadRate / 1024 / 1024).toFixed(2)} MB/s`);
        console.log(`   ⏱️  ETA: ${torrentInfo.eta}`);
        console.log(`   📂 Path: ${torrentInfo.basePath?.substring(0, 80)}...`);
      } else {
        console.log(`   ❌ Torrent not found in ruTorrent`);
        console.log(`   🔑 Hash: ${v.torrent_hash}`);
      }
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
      console.log(`   🔑 Hash: ${v.torrent_hash}`);
    }
  }
  
  console.log('\n' + '='.repeat(100));
  console.log(`\n✅ Looked up ${downloading.length} torrent(s)\n`);
}

lookupTorrents();






