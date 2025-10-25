import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';
import dotenv from 'dotenv';

dotenv.config();

const db = new Database(DATABASE.PATH);

console.log('🎬 Restoring movies from SeekStreaming API...\n');

// * SeekStreaming API configuration
const SEEKSTREAMING_API_URL = process.env.SEEKSTREAMING_API_URL || 'https://seekstreaming.com/api/v1';
const SEEKSTREAMING_API_KEY = process.env.SEEKSTREAMING_API_KEY;

if (!SEEKSTREAMING_API_KEY) {
  console.error('❌ SEEKSTREAMING_API_KEY not found in environment variables');
  process.exit(1);
}

async function fetchAllVideos() {
  console.log('📡 Fetching ALL videos from SeekStreaming API...');
  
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
    
    console.log(`✅ Total videos found: ${allVideos.length}`);
    return allVideos;
    
  } catch (error) {
    console.error('❌ Error fetching from SeekStreaming API:', error.message);
    throw error;
  }
}

function parseVideoTitle(title) {
  console.log(`   🔍 Parsing: "${title}"`);
  
  // * Extract year
  const yearMatch = title.match(/(\d{4})/);
  const year = yearMatch ? parseInt(yearMatch[1]) : null;
  
  // * Extract season/episode for TV shows
  const seasonMatch = title.match(/S(\d+)/i);
  const episodeMatch = title.match(/E(\d+)/i);
  const season = seasonMatch ? parseInt(seasonMatch[1]) : null;
  const episode = episodeMatch ? parseInt(episodeMatch[1]) : null;
  
  // * Determine if it's a TV show or movie
  const isTVShow = season !== null && episode !== null;
  
  // * Extract quality
  const qualityMatch = title.match(/(\d{3,4}p)/i);
  const quality = qualityMatch ? qualityMatch[1] : 'Unknown';
  
  // * Extract source/format
  const sourceMatch = title.match(/(BluRay|WEB-DL|WEBRip|HDTV|DVDRip|BRRip|HDTV|CAM|TS|TC|SCR|R5|DVDSCR|HDCAM|HDTS|HDTC|HDRip|WEBRip|WEB-DL|BluRay|BDRip|BRRip|DVDRip|DVDSCR|HDTV|CAM|TS|TC|SCR|R5|DVDSCR|HDCAM|HDTS|HDTC|HDRip)/i);
  const source = sourceMatch ? sourceMatch[1] : 'Unknown';
  
  // * Extract codec
  const codecMatch = title.match(/(x264|x265|H\.264|H\.265|HEVC|AVC|XviD|DivX)/i);
  const codec = codecMatch ? codecMatch[1] : 'Unknown';
  
  // * Extract group/release info
  const groupMatch = title.match(/\[([^\]]+)\]|\(([^)]+)\)/);
  const group = groupMatch ? (groupMatch[1] || groupMatch[2]) : 'Unknown';
  
  // * Clean the title
  let cleanTitle = title
    .replace(/S\d+E\d+.*$/i, '') // Remove season/episode info
    .replace(/\.(mkv|mp4|avi|mov|m4v)$/i, '') // Remove file extension
    .replace(/\[([^\]]+)\]|\(([^)]+)\)/g, '') // Remove group info
    .replace(/\d{4}/g, '') // Remove year
    .replace(/(\d{3,4}p)/gi, '') // Remove quality
    .replace(/(BluRay|WEB-DL|WEBRip|HDTV|DVDRip|BRRip|HDTV|CAM|TS|TC|SCR|R5|DVDSCR|HDCAM|HDTS|HDTC|HDRip|WEBRip|WEB-DL|BluRay|BDRip|BRRip|DVDRip|DVDSCR|HDTV|CAM|TS|TC|SCR|R5|DVDSCR|HDCAM|HDTS|HDTC|HDRip)/gi, '') // Remove source
    .replace(/(x264|x265|H\.264|H\.265|HEVC|AVC|XviD|DivX)/gi, '') // Remove codec
    .replace(/[._-]/g, ' ') // Replace separators with spaces
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();
  
  // * Handle special cases
  if (cleanTitle.toLowerCase().includes('stranger things')) {
    cleanTitle = 'Stranger Things';
  } else if (cleanTitle.toLowerCase().includes('rick') && cleanTitle.toLowerCase().includes('morty')) {
    cleanTitle = 'Rick and Morty';
  }
  
  const result = {
    originalTitle: title,
    cleanTitle,
    year,
    season,
    episode,
    isTVShow,
    quality,
    source,
    codec,
    group
  };
  
  console.log(`   📊 Parsed: "${cleanTitle}" (${year}) - ${isTVShow ? `S${season}E${episode}` : 'Movie'} - ${quality} ${source}`);
  
  return result;
}

function createVideoRecord(seekVideo, parsed) {
  const filemoonId = seekVideo.id;
  const filemoonEmbedUrl = `https://monstermunchers.embedseek.xyz/#${filemoonId}`;
  const filemoonStreamUrl = `https://seekstreaming.com/f/${filemoonId}`;
  const embedUrl = `https://seekstreaming.com/v/${filemoonId}`;
  
  return {
    title: parsed.cleanTitle,
    tmdb_id: null, // Will be filled later if needed
    type: parsed.isTVShow ? 'tv' : 'movie',
    season: parsed.season,
    episode: parsed.episode,
    year: parsed.year,
    torrent_magnet: null,
    torrent_hash: null,
    status: 'completed',
    download_progress: 1.0,
    upload_progress: 1.0,
    file_path: null, // Not available from SeekStreaming
    file_size: seekVideo.size || 0,
    filemoon_id: filemoonId,
    filemoon_embed_url: filemoonEmbedUrl,
    filemoon_stream_url: filemoonStreamUrl,
    seedbox_status: null,
    error_message: null,
    priority: 5,
    added_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    updated_at: new Date().toISOString().replace('T', ' ').substring(0, 19),
    started_at: seekVideo.createdAt || new Date().toISOString(),
    retry_count: 0,
    completed_at: seekVideo.updatedAt || new Date().toISOString(),
    file_code: filemoonId,
    embed_url: embedUrl
  };
}

async function restoreMovies() {
  try {
    // * Get all videos from SeekStreaming
    const seekVideos = await fetchAllVideos();
    
    if (seekVideos.length === 0) {
      console.log('❌ No videos found on SeekStreaming API');
      return;
    }
    
    console.log('\n🔍 Parsing video titles...');
    
    const movies = [];
    const tvShows = [];
    
    for (const seekVideo of seekVideos) {
      const parsed = parseVideoTitle(seekVideo.name);
      
      if (parsed.isTVShow) {
        tvShows.push({ seekVideo, parsed });
      } else {
        movies.push({ seekVideo, parsed });
      }
    }
    
    console.log(`\n📊 Parsing Results:`);
    console.log(`   🎬 Movies: ${movies.length}`);
    console.log(`   📺 TV Shows: ${tvShows.length}`);
    
    // * Create video records
    console.log('\n💾 Creating database records...');
    
    const insertStmt = db.prepare(`
      INSERT INTO videos (
        title, tmdb_id, type, season, episode, torrent_magnet, torrent_hash,
        status, download_progress, upload_progress, file_path, file_size,
        filemoon_id, filemoon_embed_url, filemoon_stream_url, seedbox_status,
        error_message, priority, added_at, updated_at, started_at, retry_count,
        completed_at, file_code, embed_url
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
      )
    `);
    
    let moviesAdded = 0;
    let tvShowsAdded = 0;
    
    // * Add movies
    console.log('\n🎬 Adding movies to database...');
    for (const { seekVideo, parsed } of movies) {
      try {
        const record = createVideoRecord(seekVideo, parsed);
        insertStmt.run(
          record.title, record.tmdb_id, record.type, record.season, record.episode,
          record.torrent_magnet, record.torrent_hash, record.status,
          record.download_progress, record.upload_progress, record.file_path,
          record.file_size, record.filemoon_id, record.filemoon_embed_url,
          record.filemoon_stream_url, record.seedbox_status, record.error_message,
          record.priority, record.added_at, record.updated_at, record.started_at,
          record.retry_count, record.completed_at, record.file_code, record.embed_url
        );
        moviesAdded++;
        
        if (moviesAdded % 100 === 0) {
          console.log(`   ✅ Added ${moviesAdded} movies...`);
        }
      } catch (error) {
        console.log(`   ❌ Failed to add movie "${parsed.cleanTitle}": ${error.message}`);
      }
    }
    
    // * Add TV shows
    console.log('\n📺 Adding TV shows to database...');
    for (const { seekVideo, parsed } of tvShows) {
      try {
        const record = createVideoRecord(seekVideo, parsed);
        insertStmt.run(
          record.title, record.tmdb_id, record.type, record.season, record.episode,
          record.torrent_magnet, record.torrent_hash, record.status,
          record.download_progress, record.upload_progress, record.file_path,
          record.file_size, record.filemoon_id, record.filemoon_embed_url,
          record.filemoon_stream_url, record.seedbox_status, record.error_message,
          record.priority, record.added_at, record.updated_at, record.started_at,
          record.retry_count, record.completed_at, record.file_code, record.embed_url
        );
        tvShowsAdded++;
        
        if (tvShowsAdded % 50 === 0) {
          console.log(`   ✅ Added ${tvShowsAdded} TV episodes...`);
        }
      } catch (error) {
        console.log(`   ❌ Failed to add TV show "${parsed.cleanTitle}": ${error.message}`);
      }
    }
    
    console.log(`\n✅ Successfully added:`);
    console.log(`   🎬 Movies: ${moviesAdded}`);
    console.log(`   📺 TV Episodes: ${tvShowsAdded}`);
    console.log(`   📊 Total: ${moviesAdded + tvShowsAdded}`);
    
    // * Show final statistics
    const finalStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN type = 'movie' THEN 1 ELSE 0 END) as movies,
        SUM(CASE WHEN type = 'tv' THEN 1 ELSE 0 END) as tv_shows,
        SUM(CASE WHEN filemoon_embed_url IS NOT NULL THEN 1 ELSE 0 END) as with_embeds
      FROM videos
    `).get();
    
    console.log('\n📊 Final Database Statistics:');
    console.log(`   Total videos: ${finalStats.total}`);
    console.log(`   Movies: ${finalStats.movies}`);
    console.log(`   TV Shows: ${finalStats.tv_shows}`);
    console.log(`   With embed URLs: ${finalStats.with_embeds}`);
    console.log(`   Recovery rate: ${((finalStats.with_embeds / finalStats.total) * 100).toFixed(1)}%`);
    
  } catch (error) {
    console.error('❌ Error during restoration:', error.message);
  } finally {
    db.close();
  }
}

restoreMovies();
