const axios = require('axios');

async function checkAPI() {
  try {
    console.log('📊 Fetching from API: http://localhost:3000/api/videos\n');
    
    const response = await axios.get('http://localhost:3000/api/videos');
    const videos = response.data;
    
    console.log(`Total videos returned: ${videos.length}\n`);
    
    // Group by status
    const byStatus = videos.reduce((acc, v) => {
      acc[v.status] = (acc[v.status] || 0) + 1;
      return acc;
    }, {});
    
    console.log('By status:', byStatus);
    console.log();
    
    // Show downloading videos
    const downloading = videos.filter(v => v.status === 'downloading');
    console.log(`\n⬇️ Downloading videos (${downloading.length}):`);
    downloading.forEach(v => {
      console.log(`  ID ${v.id}: ${v.title}`);
      console.log(`    Status: ${v.status}`);
      console.log(`    Progress: ${v.download_progress || 0}%`);
    });
    
    // Show uploading videos
    const uploading = videos.filter(v => v.status === 'uploading');
    console.log(`\n⬆️ Uploading videos (${uploading.length}):`);
    uploading.forEach(v => {
      console.log(`  ID ${v.id}: ${v.title}`);
      console.log(`    Status: ${v.status}`);
      console.log(`    Progress: ${v.upload_progress || 0}%`);
    });
    
    // Show queued (first 10)
    const queued = videos.filter(v => v.status === 'queued');
    console.log(`\n⏳ Queued videos (showing first 10 of ${queued.length}):`);
    queued.slice(0, 10).forEach(v => {
      console.log(`  ID ${v.id}: ${v.title}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

checkAPI();

