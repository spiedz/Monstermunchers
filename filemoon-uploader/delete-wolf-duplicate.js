import axios from 'axios';
import 'dotenv/config';

const API_KEY = process.env.SEEKSTREAMING_API_TOKEN;
const API_BASE_URL = 'https://seekstreaming.com/api/v1';

console.log('🗑️  Deleting duplicate "wolf of wall street" from SeekStreaming...\n');

try {
  // * Get all videos
  const response = await axios.get(`${API_BASE_URL}/video/manage`, {
    headers: {
      'api-token': API_KEY
    },
    params: {
      perPage: 20,
      sort: 'created_at',
      order: 'desc'
    }
  });

  const videos = response.data.data || [];
  
  // * Find "wolf of wall street" (ID: nkco from logs)
  const wolfVideo = videos.find(v => v.id === 'nkco' || v.name.toLowerCase().includes('wolf'));
  
  if (wolfVideo) {
    console.log(`Found: ${wolfVideo.name} (ID: ${wolfVideo.id})`);
    console.log(`Deleting...`);
    
    await axios.delete(`${API_BASE_URL}/video/manage/${wolfVideo.id}`, {
      headers: {
        'api-token': API_KEY
      }
    });
    
    console.log(`✅ Deleted duplicate!`);
  } else {
    console.log('⚠️  Video not found (may have been already deleted)');
  }

} catch (error) {
  console.error('❌ Error:', error.response?.data || error.message);
}

