import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const SEEKSTREAMING_API_URL = 'https://seekstreaming.com/api/v1';
const API_KEY = process.env.SEEKSTREAMING_API_KEY;

console.log('📺 Checking SeekStreaming API for all uploaded videos...\n');

(async () => {
  try {
    if (!API_KEY) {
      throw new Error('SEEKSTREAMING_API_KEY not configured in .env');
    }

    // * Get all videos from SeekStreaming
    const response = await axios.get(`${SEEKSTREAMING_API_URL}/video/manage`, {
      headers: {
        'api-token': API_KEY
      },
      params: {
        perPage: 100  // Get up to 100 videos
      }
    });

    const videos = response.data.data || [];
    
    console.log(`✅ Found ${videos.length} videos on SeekStreaming\n`);
    console.log('='.repeat(80));
    
    if (videos.length === 0) {
      console.log('\n⚠️  No videos found on SeekStreaming yet.');
      console.log('   Videos may still be uploading or processing.');
      return;
    }
    
    for (const video of videos) {
      const embedUrl = `https://seekstreaming.com/f/${video.id}`;
      const isReady = video.status === 'active' || video.status === 'ready';
      
      console.log(`\n${isReady ? '✅' : '⏳'} ${video.name}`);
      console.log(`   SeekStreaming ID: ${video.id}`);
      console.log(`   Status: ${video.status}`);
      console.log(`   Embed URL: ${embedUrl}`);
      
      if (video.duration) {
        const minutes = Math.floor(video.duration / 60);
        const seconds = video.duration % 60;
        console.log(`   Duration: ${minutes}m ${seconds}s`);
      }
      
      if (video.resolution) {
        console.log(`   Resolution: ${video.resolution}`);
      }
      
      if (video.size) {
        const sizeGB = (video.size / 1024 / 1024 / 1024).toFixed(2);
        console.log(`   Size: ${sizeGB} GB`);
      }
      
      console.log(`   Plays: ${video.play || 0}`);
      console.log(`   Downloads: ${video.download || 0}`);
    }
    
    console.log('\n' + '='.repeat(80));
    
    const activeVideos = videos.filter(v => v.status === 'active' || v.status === 'ready');
    const processingVideos = videos.filter(v => v.status !== 'active' && v.status !== 'ready');
    
    console.log(`\n📊 Summary:`);
    console.log(`   ✅ Active/Ready: ${activeVideos.length}`);
    console.log(`   ⏳ Processing: ${processingVideos.length}`);
    console.log(`   📺 Total: ${videos.length}`);
    
    if (activeVideos.length > 0) {
      console.log(`\n🎬 ${activeVideos.length} videos are ready with embed URLs!`);
      console.log(`\nEmbed URL format: https://seekstreaming.com/f/{VIDEO_ID}`);
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', JSON.stringify(error.response.data, null, 2));
    }
  }
})();

