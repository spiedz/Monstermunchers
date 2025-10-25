/**
 * Show Selected Torrents for Season 2 Episodes
 */

import { getAllVideos } from './src/database.js';

function showTorrents() {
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
  
  console.log(`\n📺 Stranger Things Season 2 - Selected Torrents\n`);
  console.log('=' .repeat(100));
  
  downloading.forEach((v, i) => {
    console.log(`\n${i + 1}. Episode S${v.season?.toString().padStart(2, '0')}E${v.episode?.toString().padStart(2, '0')}`);
    console.log('   ' + '-'.repeat(95));
    
    // Parse metadata if available
    let metadata = {};
    try {
      metadata = v.metadata ? JSON.parse(v.metadata) : {};
    } catch (e) {
      // metadata not parseable
    }
    
    // Show torrent details
    console.log(`   📝 Title: ${v.original_filename || metadata.torrentTitle || 'Unknown'}`);
    console.log(`   🔑 Hash: ${v.torrent_hash}`);
    console.log(`   📊 Progress: ${(v.download_progress || 0).toFixed(1)}%`);
    console.log(`   ⏱️  Status: ${v.status}`);
    
    if (metadata.quality) {
      console.log(`   🎬 Quality: ${metadata.quality}`);
    }
    if (metadata.resolution) {
      console.log(`   📺 Resolution: ${metadata.resolution}`);
    }
    if (metadata.size) {
      const sizeGB = metadata.size / 1024 / 1024 / 1024;
      console.log(`   💾 Size: ${sizeGB.toFixed(2)} GB`);
    }
    if (metadata.seeders !== undefined) {
      console.log(`   🌱 Seeders: ${metadata.seeders}`);
    }
    
    // Show timing
    if (v.created_at) {
      console.log(`   ⏰ Started: ${new Date(v.created_at).toLocaleString()}`);
    }
    if (v.eta) {
      console.log(`   ⏳ ETA: ${v.eta}`);
    }
    
    // Show any error/status messages
    if (v.error_message) {
      console.log(`   ⚠️  Message: ${v.error_message}`);
    }
  });
  
  console.log('\n' + '='.repeat(100));
  console.log(`\n✅ Found ${downloading.length} episode(s) downloading\n`);
}

showTorrents();






