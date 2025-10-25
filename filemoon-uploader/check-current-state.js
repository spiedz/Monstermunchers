import { getAllVideos } from './src/database.js';

const videos = getAllVideos();

console.log('📊 TOTAL VIDEOS:', videos.length);

const byStatus = {};
videos.forEach(v => {
  byStatus[v.status] = (byStatus[v.status] || 0) + 1;
});

console.log('\n📈 BY STATUS:');
Object.entries(byStatus).forEach(([status, count]) => {
  console.log(`  ${status}: ${count}`);
});

const active = videos.filter(v => ['queued', 'downloading', 'uploading'].includes(v.status));

if (active.length > 0) {
  console.log('\n🔄 ACTIVE VIDEOS:');
  active.forEach(v => {
    const progress = v.download_progress || v.upload_progress || 0;
    console.log(`  #${v.id} | ${v.status.toUpperCase()} | ${progress.toFixed(1)}% | ${v.title}`);
    if (v.torrent_hash) {
      console.log(`       Hash: ${v.torrent_hash.substring(0, 16)}...`);
    }
  });
}

const failed = videos.filter(v => v.status === 'failed');
if (failed.length > 0) {
  console.log('\n❌ FAILED VIDEOS:');
  failed.slice(-5).forEach(v => {
    console.log(`  #${v.id} | ${v.title}`);
  });
}

