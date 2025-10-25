#!/usr/bin/env node
/**
 * Enrich Recovered Videos with TMDB Data
 * Fetches TMDB IDs and corrects season/episode information for recovered videos
 */

import Database from 'better-sqlite3';
import axios from 'axios';

const DB_PATH = './server/database/videos.db';
const TMDB_API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

console.log('🎬 TMDB Metadata Enrichment Tool');
console.log('━'.repeat(50));

const db = new Database(DB_PATH);

// Get all videos without TMDB ID
const videos = db.prepare(`
  SELECT id, title, type, season, episode
  FROM videos
  WHERE tmdb_id IS NULL OR tmdb_id = 0
  ORDER BY type, title
`).all();

console.log(`📊 Found ${videos.length} videos to enrich\n`);

let processed = 0;
let enriched = 0;
let failed = 0;
let skipped = 0;

// Cache for show names to avoid duplicate API calls
const showCache = new Map();

async function searchTMDB(title, type, year = null) {
  try {
    const searchType = type === 'tv' ? 'tv' : 'movie';
    const params = {
      api_key: TMDB_API_KEY,
      query: title,
      language: 'en-US'
    };

    if (year) {
      params.year = year;
    }

    const response = await axios.get(`${TMDB_BASE_URL}/search/${searchType}`, { params });

    if (response.data.results && response.data.results.length > 0) {
      return response.data.results[0];
    }
    return null;
  } catch (error) {
    console.error(`   ❌ API Error: ${error.message}`);
    return null;
  }
}

function cleanTitle(title) {
  // Remove quality indicators, year, file extensions
  return title
    .replace(/\s*\d{4}\s*/g, '') // Remove year
    .replace(/\s*\(?\d{4}\)?\s*/g, '') // Remove year in parentheses
    .replace(/\s*S\d{2}E\d{2}.*/gi, '') // Remove season/episode and everything after
    .replace(/\s*1080p.*/gi, '')
    .replace(/\s*720p.*/gi, '')
    .replace(/\s*2160p.*/gi, '')
    .replace(/\s*BluRay.*/gi, '')
    .replace(/\s*WEB-DL.*/gi, '')
    .replace(/\s*WEBRip.*/gi, '')
    .replace(/\s*x265.*/gi, '')
    .replace(/\s*x264.*/gi, '')
    .replace(/\s*HEVC.*/gi, '')
    .replace(/\s*\[.+?\]/g, '') // Remove anything in brackets
    .replace(/\./g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractYear(title) {
  const yearMatch = title.match(/\b(19\d{2}|20\d{2})\b/);
  return yearMatch ? parseInt(yearMatch[1]) : null;
}

async function enrichVideo(video) {
  processed++;

  const cleanedTitle = cleanTitle(video.title);
  const year = extractYear(video.title);

  console.log(`[${processed}/${videos.length}] ${cleanedTitle} (${video.type})`);

  // Check cache for TV shows
  const cacheKey = `${cleanedTitle}_${video.type}`;
  let tmdbData;

  if (showCache.has(cacheKey)) {
    tmdbData = showCache.get(cacheKey);
    console.log(`   📦 Using cached data`);
  } else {
    tmdbData = await searchTMDB(cleanedTitle, video.type, year);

    if (tmdbData) {
      showCache.set(cacheKey, tmdbData);
      console.log(`   ✅ Found: ${tmdbData.name || tmdbData.title} (ID: ${tmdbData.id})`);
    } else {
      console.log(`   ⚠️  No TMDB match found`);
      failed++;
      return;
    }
  }

  // Update database
  try {
    db.prepare(`
      UPDATE videos
      SET tmdb_id = ?,
          title = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      tmdbData.id,
      tmdbData.name || tmdbData.title,
      video.id
    );

    enriched++;
  } catch (error) {
    console.error(`   ❌ DB Error: ${error.message}`);
    failed++;
  }

  // Rate limiting
  await new Promise(resolve => setTimeout(resolve, 250));
}

// Process videos in batches
async function processVideos() {
  for (const video of videos) {
    await enrichVideo(video);

    // Progress update every 50 videos
    if (processed % 50 === 0) {
      console.log(`\n📊 Progress: ${processed}/${videos.length} (${Math.round(processed/videos.length*100)}%)\n`);
    }
  }

  db.close();

  console.log('\n' + '━'.repeat(50));
  console.log('📊 Enrichment Summary:');
  console.log(`   ✅ Successfully enriched: ${enriched}`);
  console.log(`   ❌ Failed to find TMDB match: ${failed}`);
  console.log(`   ⏭️  Skipped: ${skipped}`);
  console.log(`   📈 Cache hits: ${showCache.size} unique shows/movies`);
  console.log('━'.repeat(50));
}

processVideos().catch(error => {
  console.error('Fatal error:', error);
  db.close();
  process.exit(1);
});
