import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const API_URL = process.env.API_URL || 'http://localhost:3001';
const API_KEY = process.env.API_KEY || 'sk-upload-2024-secure-key-change-in-production';

console.log('📺 Checking all embed URLs for streaming website...\n');

(async () => {
  try {
    const response = await axios.get(`${API_URL}/api/videos`, {
      headers: {
        'x-api-key': API_KEY
      }
    });

    const videos = response.data;
    const completed = videos.filter(v => v.status === 'completed');
    
    console.log(`✅ Found ${completed.length} completed videos\n`);
    console.log('='.repeat(80));
    
    let withEmbed = 0;
    let withoutEmbed = 0;
    
    for (const video of completed) {
      const hasEmbed = video.embed_url && video.embed_url.trim() !== '';
      
      if (hasEmbed) {
        withEmbed++;
        console.log(`\n✅ ${video.title}`);
        console.log(`   ID: ${video.id}`);
        console.log(`   Embed URL: ${video.embed_url}`);
        console.log(`   Provider: ${video.video_provider || 'SeekStreaming'}`);
      } else {
        withoutEmbed++;
        console.log(`\n⏳ ${video.title}`);
        console.log(`   ID: ${video.id}`);
        console.log(`   Status: Waiting for embed URL (still transcoding)`);
      }
    }
    
    console.log('\n' + '='.repeat(80));
    console.log(`\n📊 Summary:`);
    console.log(`   ✅ With Embed URL: ${withEmbed}`);
    console.log(`   ⏳ Without Embed URL: ${withoutEmbed}`);
    console.log(`   📺 Total Completed: ${completed.length}`);
    
    if (withEmbed > 0) {
      console.log(`\n🎬 ${withEmbed} movies are ready to be added to your streaming website!`);
    }
    
    if (withoutEmbed > 0) {
      console.log(`\n⏰ ${withoutEmbed} movies are still transcoding on SeekStreaming.`);
      console.log(`   They will get embed URLs once transcoding completes.`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
  }
})();

