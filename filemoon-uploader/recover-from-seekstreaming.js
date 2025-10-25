import axios from 'axios';
import { getAllVideos, addVideo } from './src/database.js';
import { SEEKSTREAMING, TMDB } from './src/config.js';

const API_KEY = SEEKSTREAMING.API_KEY;
const API_BASE_URL = SEEKSTREAMING.API_URL;
const TMDB_API_KEY = TMDB.API_KEY;

console.log('🔄 Auto-Recovery Script for Orphaned Videos\n');
console.log('════════════════════════════════════════════\n');

if (!API_KEY) {
  console.error('❌ Error: SEEKSTREAMING_API_KEY not found in config');
  process.exit(1);
}

if (!TMDB_API_KEY) {
  console.error('❌ Error: TMDB_API_KEY not found in config');
  process.exit(1);
}

// * Helper function to clean movie titles from filenames
function extractMovieTitle(filename) {
  // Remove file extension
  let title = filename.replace(/\.(mp4|mkv|avi|mov)$/i, '');
  
  // Remove common release tags
  title = title.replace(/\b(1080p|720p|2160p|4K|BluRay|WEBRip|WEB-DL|HDTV|x264|x265|HEVC|AAC|DDP|5\.1|10bit|YTS|MX|YIFY|RARBG|GalaxyRG|hallowed)\b/gi, '');
  
  // Remove brackets and their contents
  title = title.replace(/\[.*?\]/g, '');
  title = title.replace(/\(.*?\)/g, '');
  
  // Extract year if present
  const yearMatch = title.match(/\b(19|20)\d{2}\b/);
  const year = yearMatch ? yearMatch[0] : null;
  
  // Remove year from title
  if (year) {
    title = title.replace(year, '');
  }
  
  // Replace dots, dashes, and underscores with spaces
  title = title.replace(/[._-]+/g, ' ');
  
  // Remove extra spaces
  title = title.trim().replace(/\s+/g, ' ');
  
  return { title, year };
}

// * Helper function to search TMDB
async function searchTMDB(title, year) {
  try {
    const searchUrl = `https://api.themoviedb.org/3/search/movie`;
    const params = {
      api_key: TMDB_API_KEY,
      query: title,
      include_adult: false
    };
    
    if (year) {
      params.year = year;
    }
    
    const response = await axios.get(searchUrl, { params });
    
    if (response.data && response.data.results && response.data.results.length > 0) {
      const movie = response.data.results[0];
      return {
        tmdb_id: movie.id,
        title: movie.title,
        year: movie.release_date ? movie.release_date.substring(0, 4) : null,
        poster_path: movie.poster_path,
        backdrop_path: movie.backdrop_path,
        overview: movie.overview,
        vote_average: movie.vote_average
      };
    }
    
    return null;
  } catch (error) {
    console.error(`   ❌ TMDB search error: ${error.message}`);
    return null;
  }
}

try {
  // * Get all videos from database
  const dbVideos = getAllVideos();
  const dbFileIds = new Set(dbVideos.map(v => v.filemoon_id).filter(Boolean));
  
  // * Get list of videos from SeekStreaming
  console.log('📡 Fetching video list from SeekStreaming...\n');
  const response = await axios.get(`${API_BASE_URL}/video/manage`, {
    headers: {
      'api-token': API_KEY
    },
    params: {
      perPage: 100,
      sort: 'created_at',
      order: 'desc'
    }
  });
  
  if (!response.data || !response.data.data || !Array.isArray(response.data.data)) {
    console.error('❌ Unexpected API response format');
    process.exit(1);
  }
  
  const seekVideos = response.data.data;
  const missingVideos = seekVideos.filter(video => !dbFileIds.has(video.id));
  
  console.log(`📊 Found ${missingVideos.length} orphaned videos to recover\n`);
  console.log('════════════════════════════════════════════\n');
  
  if (missingVideos.length === 0) {
    console.log('✅ All videos are synced!');
    process.exit(0);
  }
  
  let recovered = 0;
  let failed = 0;
  let skipped = 0;
  
  for (let i = 0; i < missingVideos.length; i++) {
    const video = missingVideos[i];
    const videoName = video.name || 'Untitled';
    
    console.log(`\n[${i + 1}/${missingVideos.length}] Processing: ${videoName}`);
    
    // * Extract title and year
    const { title, year } = extractMovieTitle(videoName);
    console.log(`   📝 Extracted: "${title}"${year ? ` (${year})` : ''}`);
    
    if (!title || title.length < 3) {
      console.log('   ⏭️  Skipped: Title too short or invalid');
      skipped++;
      continue;
    }
    
    // * Search TMDB
    console.log('   🔍 Searching TMDB...');
    const tmdbData = await searchTMDB(title, year);
    
    if (!tmdbData) {
      console.log('   ❌ Not found on TMDB');
      failed++;
      await new Promise(resolve => setTimeout(resolve, 250)); // * Rate limiting
      continue;
    }
    
    console.log(`   ✅ Found: "${tmdbData.title}" (${tmdbData.year || 'N/A'})`);
    console.log(`   🆔 TMDB ID: ${tmdbData.tmdb_id}`);
    
    // * Add to database as completed
    try {
      const newVideo = {
        title: tmdbData.title,
        tmdb_id: tmdbData.tmdb_id,
        status: 'completed',
        priority: 0,
        filemoon_id: video.id,
        filemoon_embed_url: `https://monstermunchers.embedseek.xyz/#${video.id}`,
        poster_path: tmdbData.poster_path,
        backdrop_path: tmdbData.backdrop_path,
        overview: tmdbData.overview,
        vote_average: tmdbData.vote_average,
        release_date: tmdbData.year ? `${tmdbData.year}-01-01` : null
      };
      
      addVideo(newVideo);
      console.log('   💾 Added to database!');
      recovered++;
    } catch (error) {
      console.log(`   ❌ Database error: ${error.message}`);
      failed++;
    }
    
    // * Rate limiting for TMDB API
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  
  console.log('\n════════════════════════════════════════════');
  console.log('📊 RECOVERY SUMMARY');
  console.log('════════════════════════════════════════════\n');
  console.log(`✅ Recovered: ${recovered} videos`);
  console.log(`❌ Failed: ${failed} videos`);
  console.log(`⏭️  Skipped: ${skipped} videos`);
  console.log(`\n🎉 Recovery complete! ${recovered}/${missingVideos.length} videos restored.`);
  
  if (failed > 0) {
    console.log('\n💡 Failed videos couldn\'t be matched on TMDB.');
    console.log('   You can manually add them via the web dashboard.');
  }
  
} catch (error) {
  console.error('❌ Fatal error:', error.message);
  if (error.response) {
    console.error('   Status:', error.response.status);
    console.error('   Data:', JSON.stringify(error.response.data, null, 2));
  }
  process.exit(1);
}






