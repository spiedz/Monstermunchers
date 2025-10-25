import axios from 'axios';
import 'dotenv/config';

const API_KEY = process.env.SEEKSTREAMING_API_TOKEN;
const API_BASE_URL = 'https://seekstreaming.com/api/v1';

try {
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

  console.log('📹 VIDEOS ON SEEKSTREAMING:', response.data.data?.length || 0);
  
  if (response.data.data && response.data.data.length > 0) {
    console.log('\n📝 Recent uploads:');
    response.data.data.forEach((v, i) => {
      console.log(`  ${i + 1}. ${v.name} (ID: ${v.id})`);
      console.log(`     Status: ${v.status || 'N/A'}`);
    });
  } else {
    console.log('\n⚠️  No videos found on SeekStreaming!');
  }
} catch (error) {
  console.error('❌ Error:', error.response?.data || error.message);
}
