import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const SEEKSTREAMING_API_KEY = process.env.SEEKSTREAMING_API_TOKEN;
const API_BASE_URL = 'https://seekstreaming.com/api/v1';

console.log('\n🔍 Fetching videos from SeekStreaming...\n');

async function listVideos() {
  try {
    const response = await axios.get(`${API_BASE_URL}/video/manage`, {
      headers: {
        'api-token': SEEKSTREAMING_API_KEY
      },
      params: {
        perPage: 50,
        sort: 'created_at',
        order: 'desc'
      },
      timeout: 10000
    });
    
    console.log('Status:', response.status);
    console.log('Total videos:', response.data.total || response.data.data?.length || 'unknown');
    
    if (response.data.data && response.data.data.length > 0) {
      console.log('\n📋 Videos:\n');
      response.data.data.forEach((v, i) => {
        console.log(`${i + 1}. ${v.name || 'Untitled'}`);
        console.log(`   Code: ${v.code || 'N/A'}`);
        console.log(`   Status: ${v.status || 'N/A'}`);
        console.log('');
      });
    } else {
      console.log('\n❌ No videos found');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
  }
}

listVideos();

