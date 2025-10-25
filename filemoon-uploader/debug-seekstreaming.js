import dotenv from 'dotenv';

dotenv.config();

const SEEKSTREAMING_API_URL = process.env.SEEKSTREAMING_API_URL || 'https://seekstreaming.com/api/v1';
const SEEKSTREAMING_API_KEY = process.env.SEEKSTREAMING_API_KEY;

async function debugSeekStreaming() {
  console.log('🔍 Debugging SeekStreaming API...\n');
  
  try {
    const url = new URL(`${SEEKSTREAMING_API_URL}/video/manage`);
    url.searchParams.set('perPage', '100');
    url.searchParams.set('sort', 'created_at');
    url.searchParams.set('order', 'desc');
    
    const response = await fetch(url.toString(), {
      headers: {
        'api-token': SEEKSTREAMING_API_KEY,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const videos = data.data || data.videos || data || [];
    
    console.log(`📊 Found ${videos.length} videos on SeekStreaming\n`);
    
    console.log('🎬 Sample SeekStreaming videos:');
    videos.slice(0, 10).forEach((video, i) => {
      console.log(`   ${i + 1}. Title: ${video.title || video.name || 'N/A'}`);
      console.log(`      ID: ${video.id}`);
      console.log(`      Filename: ${video.filename || video.file_name || 'N/A'}`);
      console.log(`      Created: ${video.created_at || 'N/A'}`);
      console.log(`      Size: ${video.size ? (video.size / 1024 / 1024 / 1024).toFixed(2) + ' GB' : 'N/A'}`);
      console.log('');
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

debugSeekStreaming();




