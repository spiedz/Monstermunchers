import dotenv from 'dotenv';

dotenv.config();

const SEEKSTREAMING_API_URL = process.env.SEEKSTREAMING_API_URL || 'https://seekstreaming.com/api/v1';
const SEEKSTREAMING_API_KEY = process.env.SEEKSTREAMING_API_KEY;

async function fetchAllVideos() {
  console.log('📡 Fetching ALL videos from SeekStreaming API...\n');
  
  let allVideos = [];
  let page = 1;
  const perPage = 100;
  
  try {
    while (true) {
      console.log(`📄 Fetching page ${page}...`);
      
      const url = new URL(`${SEEKSTREAMING_API_URL}/video/manage`);
      url.searchParams.set('perPage', perPage.toString());
      url.searchParams.set('page', page.toString());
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
      
      if (videos.length === 0) {
        console.log(`   No more videos on page ${page}, stopping.`);
        break;
      }
      
      allVideos = allVideos.concat(videos);
      console.log(`   Found ${videos.length} videos on page ${page} (total: ${allVideos.length})`);
      
      if (videos.length < perPage) {
        console.log(`   Last page reached (${videos.length} < ${perPage})`);
        break;
      }
      
      page++;
      
      // * Rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    console.log(`\n✅ Total videos found: ${allVideos.length}`);
    
    // * Show sample of different types
    console.log('\n🎬 Sample videos by type:');
    
    const movies = allVideos.filter(v => !v.title?.match(/S\d+E\d+/i));
    const tvShows = allVideos.filter(v => v.title?.match(/S\d+E\d+/i));
    
    console.log(`\n📺 TV Shows: ${tvShows.length}`);
    tvShows.slice(0, 5).forEach((video, i) => {
      console.log(`   ${i + 1}. ${video.title} (ID: ${video.id})`);
    });
    
    console.log(`\n🎬 Movies: ${movies.length}`);
    movies.slice(0, 10).forEach((video, i) => {
      console.log(`   ${i + 1}. ${video.title} (ID: ${video.id})`);
    });
    
    return allVideos;
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    return [];
  }
}

fetchAllVideos();
