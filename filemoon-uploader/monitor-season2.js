/**
 * Monitor Season 2 Downloads
 */

import { getAllVideos } from './src/database.js';

function monitor() {
  const allVideos = getAllVideos();
  
  // Get Stranger Things Season 2 episodes
  const season2 = allVideos.filter(v => 
    v.title?.toLowerCase().includes('stranger things') && 
    v.season === 2
  );
  
  if (season2.length === 0) {
    console.log('❌ No Stranger Things Season 2 episodes found');
    return;
  }
  
  console.log(`\n📺 Stranger Things Season 2 Status (${season2.length} episodes)\n`);
  console.log('=' .repeat(90));
  
  // Group by status
  const byStatus = {
    queued: season2.filter(v => v.status === 'queued'),
    downloading: season2.filter(v => v.status === 'downloading'),
    uploading: season2.filter(v => v.status === 'uploading'),
    completed: season2.filter(v => v.status === 'completed'),
    failed: season2.filter(v => v.status === 'failed')
  };
  
  // Show summary
  console.log(`\n📊 Summary:`);
  console.log(`   ⏳ Queued: ${byStatus.queued.length}`);
  console.log(`   ⬇️  Downloading: ${byStatus.downloading.length}`);
  console.log(`   ⬆️  Uploading: ${byStatus.uploading.length}`);
  console.log(`   ✅ Completed: ${byStatus.completed.length}`);
  console.log(`   ❌ Failed: ${byStatus.failed.length}`);
  
  // Show downloading episodes
  if (byStatus.downloading.length > 0) {
    console.log(`\n⬇️  Currently Downloading:`);
    byStatus.downloading.forEach(v => {
      const progress = v.download_progress || 0;
      const eta = v.eta ? ` (ETA: ${v.eta})` : '';
      console.log(`   S${v.season?.toString().padStart(2, '0')}E${v.episode?.toString().padStart(2, '0')} - ${progress.toFixed(1)}%${eta}`);
      console.log(`      Hash: ${v.torrent_hash?.substring(0, 16)}... | Added: ${new Date(v.created_at).toLocaleTimeString()}`);
    });
  }
  
  // Show queued episodes
  if (byStatus.queued.length > 0) {
    console.log(`\n⏳ Queued (Waiting to Download):`);
    byStatus.queued.slice(0, 10).forEach(v => {
      console.log(`   S${v.season?.toString().padStart(2, '0')}E${v.episode?.toString().padStart(2, '0')} - Priority: ${v.priority || 0}`);
    });
    if (byStatus.queued.length > 10) {
      console.log(`   ... and ${byStatus.queued.length - 10} more`);
    }
  }
  
  // Show completed episodes
  if (byStatus.completed.length > 0) {
    console.log(`\n✅ Completed:`);
    byStatus.completed.slice(0, 5).forEach(v => {
      console.log(`   S${v.season?.toString().padStart(2, '0')}E${v.episode?.toString().padStart(2, '0')} - ${new Date(v.completed_at).toLocaleString()}`);
    });
    if (byStatus.completed.length > 5) {
      console.log(`   ... and ${byStatus.completed.length - 5} more`);
    }
  }
  
  // Show failed episodes
  if (byStatus.failed.length > 0) {
    console.log(`\n❌ Failed:`);
    byStatus.failed.forEach(v => {
      console.log(`   S${v.season?.toString().padStart(2, '0')}E${v.episode?.toString().padStart(2, '0')} - ${v.error_message || 'Unknown error'}`);
    });
  }
  
  console.log('\n' + '='.repeat(90));
  console.log(`\n💡 Tip: Run this script again to see updated progress\n`);
}

monitor();






