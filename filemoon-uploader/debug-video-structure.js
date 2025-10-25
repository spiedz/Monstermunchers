import dotenv from 'dotenv';

dotenv.config();

const SEEKSTREAMING_API_URL = process.env.SEEKSTREAMING_API_URL || 'https://seekstreaming.com/api/v1';
const SEEKSTREAMING_API_KEY = process.env.SEEKSTREAMING_API_KEY;

async function debugVideoStructure() {
  console.log('🔍 Debugging video structure from SeekStreaming API...\n');
  
  try {
    const url = new URL(`${SEEKSTREAMING_API_URL}/video/manage`);
    url.searchParams.set('perPage', '5');
    url.searchParams.set('page', '1');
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
    
    console.log(`📊 Found ${videos.length} videos\n`);
    
    if (videos.length > 0) {
      console.log('🔍 First video structure:');
      console.log(JSON.stringify(videos[0], null, 2));
      
      console.log('\n📋 Available fields:');
      Object.keys(videos[0]).forEach(key => {
        console.log(`  ${key}: ${typeof videos[0][key]}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

debugVideoStructure();




