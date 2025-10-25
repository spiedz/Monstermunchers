// Cleanup SeekStreaming duplicates - keep only the newest upload of each video
const axios = require('axios');

const API_KEY = '65a98599584477089deab199';
const API_URL = 'https://seekstreaming.com/api/v1';

async function cleanupDuplicates() {
  try {
    console.log('📡 Fetching videos from SeekStreaming...\n');
    
    const response = await axios.get(`${API_URL}/video/manage`, {
      headers: { 'api-token': API_KEY },
      params: { perPage: 100, sort: 'created_at', order: 'desc' }
    });
    
    const videos = response.data.data || [];
    console.log(`✅ Found ${videos.length} videos\n`);
    
    // Group by name
    const videosByName = {};
    videos.forEach(v => {
      const name = v.name || v.title || 'Unknown';
      if (!videosByName[name]) {
        videosByName[name] = [];
      }
      videosByName[name].push(v);
    });
    
    // Find duplicates
    let totalDuplicates = 0;
    const toDelete = [];
    
    Object.entries(videosByName).forEach(([name, vids]) => {
      if (vids.length > 1) {
        console.log(`\n📹 ${name}`);
        console.log(`   Found ${vids.length} copies - keeping newest (${vids[0].id})`);
        
        // Keep the first (newest), delete the rest
        const duplicates = vids.slice(1);
        duplicates.forEach(v => {
          console.log(`   🗑️  Will delete: ${v.id}`);
          toDelete.push({ id: v.id, name });
        });
        
        totalDuplicates += duplicates.length;
      }
    });
    
    console.log(`\n\n📊 SUMMARY:`);
    console.log(`   Total duplicates to delete: ${totalDuplicates}`);
    console.log(`   Unique videos to keep: ${Object.keys(videosByName).length}`);
    
    if (toDelete.length === 0) {
      console.log('\n✅ No duplicates found!');
      return;
    }
    
    console.log(`\n⏳ Starting deletion...`);
    
    let deleted = 0;
    let failed = 0;
    
    for (const video of toDelete) {
      try {
        await axios.delete(`${API_URL}/video/${video.id}`, {
          headers: { 'api-token': API_KEY }
        });
        deleted++;
        process.stdout.write(`\r   Progress: ${deleted + failed}/${toDelete.length} (✅ ${deleted} deleted, ❌ ${failed} failed)`);
        
        // Rate limit: 1 request per 100ms
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        failed++;
        console.log(`\n   ❌ Failed to delete ${video.id}: ${error.response?.data?.message || error.message}`);
      }
    }
    
    console.log(`\n\n✅ CLEANUP COMPLETE!`);
    console.log(`   Deleted: ${deleted}`);
    console.log(`   Failed: ${failed}`);
    console.log(`   Remaining videos: ${videos.length - deleted}`);
    
  } catch (error) {
    console.error('❌ Error:', error.response?.data || error.message);
  }
}

cleanupDuplicates();



