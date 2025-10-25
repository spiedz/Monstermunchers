import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';
import dotenv from 'dotenv';

dotenv.config();

const db = new Database(DATABASE.PATH);

console.log('🔄 Recovering embed URLs from SeekStreaming API...\n');

// * SeekStreaming API configuration
const SEEKSTREAMING_API_URL = process.env.SEEKSTREAMING_API_URL || 'https://seekstreaming.com/api/v1';
const SEEKSTREAMING_API_KEY = process.env.SEEKSTREAMING_API_KEY;

if (!SEEKSTREAMING_API_KEY) {
  console.error('❌ SEEKSTREAMING_API_KEY not found in environment variables');
  process.exit(1);
}

async function fetchSeekStreamingVideos() {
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

function normalizeTitle(title) {
  return title
    .toLowerCase()
    .replace(/[^\w\s]/g, '') // Remove special characters
    .replace(/\s+/g, ' ')    // Normalize spaces
    .trim();
}

function findMatchingVideo(seekVideo, dbVideos) {
  const seekTitle = seekVideo.name || seekVideo.title || '';
  const seekFile = seekVideo.filename || seekVideo.file_name || '';
  
  // * Extract season/episode from SeekStreaming title
  const seekSeasonMatch = seekTitle.match(/S(\d+)/i);
  const seekEpisodeMatch = seekTitle.match(/E(\d+)/i);
  const seekSeason = seekSeasonMatch ? parseInt(seekSeasonMatch[1]) : null;
  const seekEpisode = seekEpisodeMatch ? parseInt(seekEpisodeMatch[1]) : null;
  
  // * Extract show/movie name from SeekStreaming title
  let seekShowName = seekTitle
    .replace(/S\d+E\d+.*$/i, '') // Remove season/episode info
    .replace(/\.(mkv|mp4|avi|mov)$/i, '') // Remove file extension
    .replace(/[._-]/g, ' ') // Replace separators with spaces
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();
  
  // * For movies, try to extract year and clean title
  const yearMatch = seekShowName.match(/(\d{4})/);
  const seekYear = yearMatch ? parseInt(yearMatch[1]) : null;
  if (seekYear) {
    seekShowName = seekShowName.replace(/\d{4}/, '').trim();
  }
  
  console.log(`   🔍 Matching: "${seekTitle}" -> Title: "${seekShowName}", S${seekSeason}E${seekEpisode}, Year: ${seekYear}`);
  
  // * Try exact season/episode + show name match
  for (const dbVideo of dbVideos) {
    if (dbVideo.season === seekSeason && dbVideo.episode === seekEpisode) {
      const dbTitle = normalizeTitle(dbVideo.title);
      const seekShowNormalized = normalizeTitle(seekShowName);
      
      if (dbTitle === seekShowNormalized || 
          dbTitle.includes(seekShowNormalized) || 
          seekShowNormalized.includes(dbTitle)) {
        console.log(`   ✅ Exact match: ${dbVideo.title} S${dbVideo.season}E${dbVideo.episode}`);
        return { match: dbVideo, confidence: 1.0, reason: 'exact_season_episode' };
      }
    }
  }
  
  // * Try fuzzy season/episode + show name match
  for (const dbVideo of dbVideos) {
    if (dbVideo.season === seekSeason && dbVideo.episode === seekEpisode) {
      const dbTitle = normalizeTitle(dbVideo.title);
      const seekShowNormalized = normalizeTitle(seekShowName);
      const similarity = calculateSimilarity(seekShowNormalized, dbTitle);
      
      if (similarity > 0.7) {
        console.log(`   ✅ Fuzzy match: ${dbVideo.title} S${dbVideo.season}E${dbVideo.episode} (${(similarity * 100).toFixed(0)}%)`);
        return { match: dbVideo, confidence: similarity, reason: 'fuzzy_season_episode' };
      }
    }
  }
  
  // * Try filename matching
  for (const dbVideo of dbVideos) {
    if (dbVideo.file_path && seekFile) {
      const dbFilename = dbVideo.file_path.split('/').pop().toLowerCase();
      const seekFilename = seekFile.toLowerCase();
      
      if (dbFilename === seekFilename || 
          dbFilename.includes(seekFilename) || 
          seekFilename.includes(dbFilename)) {
        console.log(`   ✅ Filename match: ${dbVideo.title}`);
        return { match: dbVideo, confidence: 0.9, reason: 'filename' };
      }
    }
  }
  
  // * Try movie matching (no season/episode)
  if (!seekSeason && !seekEpisode) {
    for (const dbVideo of dbVideos) {
      if (!dbVideo.season && !dbVideo.episode) { // Movies don't have season/episode
        const dbTitle = normalizeTitle(dbVideo.title);
        const seekTitleNormalized = normalizeTitle(seekShowName);
        const similarity = calculateSimilarity(seekTitleNormalized, dbTitle);
        
        if (similarity > 0.8) {
          console.log(`   ✅ Movie match: ${dbVideo.title} (${(similarity * 100).toFixed(0)}%)`);
          return { match: dbVideo, confidence: similarity, reason: 'movie_title' };
        }
      }
    }
  }
  
  // * Try general title matching as fallback
  const seekTitleNormalized = normalizeTitle(seekTitle);
  for (const dbVideo of dbVideos) {
    const dbTitle = normalizeTitle(dbVideo.title);
    const similarity = calculateSimilarity(seekTitleNormalized, dbTitle);
    
    if (similarity > 0.8) {
      console.log(`   ✅ General match: ${dbVideo.title} (${(similarity * 100).toFixed(0)}%)`);
      return { match: dbVideo, confidence: similarity, reason: 'general_title' };
    }
  }
  
  console.log(`   ❌ No match found`);
  return null;
}

function calculateSimilarity(str1, str2) {
  const longer = str1.length > str2.length ? str1 : str2;
  const shorter = str1.length > str2.length ? str2 : str1;
  
  if (longer.length === 0) return 1.0;
  
  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

function levenshteinDistance(str1, str2) {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[str2.length][str1.length];
}

async function recoverEmbeds() {
  try {
    // * Get all videos from SeekStreaming
    const seekVideos = await fetchSeekStreamingVideos();
    
    if (seekVideos.length === 0) {
      console.log('❌ No videos found on SeekStreaming API');
      return;
    }
    
    // * Get all videos from database (including movies)
    const dbVideos = db.prepare(`
      SELECT id, title, season, episode, file_path, status
      FROM videos 
      WHERE status IN ('completed', 'failed', 'uploading')
      ORDER BY id
    `).all();
    
    console.log(`📊 Database has ${dbVideos.length} videos to match`);
    
    // * Find matches
    const matches = [];
    const unmatchedSeek = [];
    const unmatchedDb = [...dbVideos];
    
    console.log('\n🔍 Matching videos...');
    
    for (const seekVideo of seekVideos) {
      const match = findMatchingVideo(seekVideo, dbVideos);
      
      if (match) {
        matches.push({
          seekVideo,
          dbVideo: match.match,
          confidence: match.confidence,
          reason: match.reason
        });
        
        // * Remove from unmatched DB videos
        const index = unmatchedDb.findIndex(v => v.id === match.match.id);
        if (index !== -1) {
          unmatchedDb.splice(index, 1);
        }
      } else {
        unmatchedSeek.push(seekVideo);
      }
    }
    
    console.log(`\n📈 Matching Results:`);
    console.log(`   ✅ Matched: ${matches.length}`);
    console.log(`   ❌ Unmatched SeekStreaming: ${unmatchedSeek.length}`);
    console.log(`   ❌ Unmatched Database: ${unmatchedDb.length}`);
    
    // * Show some matches
    console.log('\n🎯 Sample Matches:');
    matches.slice(0, 5).forEach((match, i) => {
      console.log(`   ${i + 1}. ${match.dbVideo.title} (${match.confidence.toFixed(2)} - ${match.reason})`);
    });
    
    // * Update database with recovered embed URLs
    console.log('\n💾 Updating database with recovered embed URLs...');
    
    const updateStmt = db.prepare(`
      UPDATE videos 
      SET filemoon_id = ?,
          filemoon_embed_url = ?,
          filemoon_stream_url = ?,
          file_code = ?,
          embed_url = ?,
          status = 'completed',
          updated_at = datetime('now')
      WHERE id = ?
    `);
    
    let updated = 0;
    
    for (const match of matches) {
      const seekVideo = match.seekVideo;
      const dbVideo = match.dbVideo;
      
      // * Extract embed information from SeekStreaming video
      const filemoonId = seekVideo.id || seekVideo.file_id || seekVideo.code;
      
      // * Construct embed URLs from the ID (SeekStreaming doesn't provide them directly)
      const embedUrl = `https://seekstreaming.com/v/${filemoonId}`;
      const streamUrl = `https://seekstreaming.com/f/${filemoonId}`;
      
      if (filemoonId) {
        const filemoonEmbedUrl = `https://monstermunchers.embedseek.xyz/#${filemoonId}`;
        const filemoonStreamUrl = streamUrl;
        const embedUrlFinal = embedUrl;
        
        try {
          updateStmt.run(
            filemoonId,
            filemoonEmbedUrl,
            filemoonStreamUrl,
            filemoonId,
            embedUrlFinal,
            dbVideo.id
          );
          
          console.log(`   ✅ Updated: ${dbVideo.title} S${dbVideo.season}E${dbVideo.episode} -> ${filemoonId}`);
          updated++;
        } catch (updateError) {
          console.log(`   ❌ Failed to update ${dbVideo.title}: ${updateError.message}`);
        }
      } else {
        console.log(`   ⚠️  Missing data for ${dbVideo.title}: filemoonId=${filemoonId}, embedUrl=${embedUrl}`);
      }
    }
    
    console.log(`✅ Updated ${updated} videos with recovered embed URLs`);
    
    // * Show final statistics
    const finalStats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN filemoon_embed_url IS NOT NULL THEN 1 ELSE 0 END) as with_embeds,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
      FROM videos
    `).get();
    
    console.log('\n📊 Final Database Statistics:');
    console.log(`   Total videos: ${finalStats.total}`);
    console.log(`   With embed URLs: ${finalStats.with_embeds}`);
    console.log(`   Completed: ${finalStats.completed}`);
    console.log(`   Recovery rate: ${((finalStats.with_embeds / finalStats.total) * 100).toFixed(1)}%`);
    
  } catch (error) {
    console.error('❌ Error during recovery:', error.message);
  } finally {
    db.close();
  }
}

recoverEmbeds();
