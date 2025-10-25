/**
 * * Missing Seasons Finder
 * * Checks TMDB for each show to find seasons that exist but aren't in your database
 * * Generates JSON for bulk adding missing seasons
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';
import axios from 'axios';
import { writeFileSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const TMDB_API_KEY = process.env.TMDB_API_KEY;
const db = new Database('./server/database/videos.db');

if (!TMDB_API_KEY) {
  console.error('❌ TMDB_API_KEY not found in .env');
  process.exit(1);
}

console.log(chalk.cyan('🔍 Finding Missing Seasons from TMDB...\n'));

/**
 * Get TV show details from TMDB
 */
async function getTMDBShowDetails(tmdbId) {
  try {
    const response = await axios.get(
      `https://api.themoviedb.org/3/tv/${tmdbId}`,
      {
        params: { api_key: TMDB_API_KEY },
        timeout: 10000
      }
    );
    return response.data;
  } catch (error) {
    console.error(chalk.red(`   ❌ TMDB API error for ID ${tmdbId}: ${error.message}`));
    return null;
  }
}

/**
 * Get all unique TV shows from database
 */
const shows = db.prepare(`
  SELECT DISTINCT title, tmdb_id
  FROM videos 
  WHERE type IN ('tv', 'series')
    AND tmdb_id IS NOT NULL
  ORDER BY title
`).all();

console.log(chalk.green(`✅ Found ${shows.length} unique TV shows in database\n`));

/**
 * Get seasons already in database for each show
 */
function getSeasonsInDatabase(tmdbId) {
  const seasons = db.prepare(`
    SELECT DISTINCT season
    FROM videos 
    WHERE tmdb_id = ?
      AND type IN ('tv', 'series')
      AND season IS NOT NULL
    ORDER BY season
  `).all(tmdbId);
  
  return seasons.map(s => s.season);
}

/**
 * Main analysis
 */
async function analyzeMissingSeasons() {
  const missingSeasons = [];
  let processedCount = 0;
  
  for (const show of shows) {
    processedCount++;
    console.log(chalk.cyan(`[${processedCount}/${shows.length}] 🔍 ${show.title} (TMDB: ${show.tmdb_id})`));
    
    // Get existing seasons from database
    const existingSeasons = getSeasonsInDatabase(show.tmdb_id);
    console.log(chalk.gray(`   Database: ${existingSeasons.map(s => `S${s.toString().padStart(2, '0')}`).join(', ') || 'None'}`));
    
    // Get total seasons from TMDB
    const tmdbData = await getTMDBShowDetails(show.tmdb_id);
    
    if (!tmdbData) {
      console.log(chalk.red(`   ❌ Could not fetch TMDB data, skipping\n`));
      continue;
    }
    
    const totalSeasons = tmdbData.number_of_seasons || 0;
    console.log(chalk.yellow(`   TMDB: ${totalSeasons} total seasons`));
    
    // Find missing seasons
    const missing = [];
    for (let season = 1; season <= totalSeasons; season++) {
      if (!existingSeasons.includes(season)) {
        missing.push(season);
      }
    }
    
    if (missing.length > 0) {
      console.log(chalk.green(`   ✅ Missing: ${missing.map(s => `S${s.toString().padStart(2, '0')}`).join(', ')}`));
      
      // Add to results
      for (const season of missing) {
        missingSeasons.push({
          title: show.title,
          tmdb_id: show.tmdb_id,
          season: season,
          priority: 5
        });
      }
    } else {
      console.log(chalk.gray(`   ✅ Complete - all seasons in database`));
    }
    
    console.log('');
    
    // * Rate limiting: Wait 250ms between requests to avoid TMDB rate limits
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  
  return missingSeasons;
}

/**
 * Run analysis
 */
analyzeMissingSeasons()
  .then(missingSeasons => {
    console.log(chalk.cyan('\n' + '='.repeat(60)));
    console.log(chalk.yellow('\n📊 Analysis Complete!\n'));
    
    if (missingSeasons.length === 0) {
      console.log(chalk.green('✅ No missing seasons found! Your library is complete for all shows in database.'));
      console.log(chalk.cyan('\n💡 Tip: Use the Web UI to add NEW shows not yet in your database.\n'));
    } else {
      console.log(chalk.green(`✅ Found ${missingSeasons.length} missing seasons across ${new Set(missingSeasons.map(s => s.title)).size} shows\n`));
      
      // Group by show for display
      const byShow = {};
      for (const season of missingSeasons) {
        if (!byShow[season.title]) {
          byShow[season.title] = [];
        }
        byShow[season.title].push(season.season);
      }
      
      console.log(chalk.yellow('📋 Missing Seasons by Show:\n'));
      for (const [title, seasons] of Object.entries(byShow)) {
        const seasonList = seasons.map(s => `S${s.toString().padStart(2, '0')}`).join(', ');
        console.log(chalk.cyan(`   📺 ${title}: ${seasonList}`));
      }
      
      // Save JSON
      const filename = 'missing-seasons-from-tmdb.json';
      writeFileSync(filename, JSON.stringify(missingSeasons, null, 2));
      console.log(chalk.green(`\n✅ Saved: ${filename}`));
      console.log(chalk.yellow('\n💡 Use this JSON in the Web UI to bulk add all missing seasons!\n'));
    }
    
    db.close();
    process.exit(0);
  })
  .catch(error => {
    console.error(chalk.red('❌ Error:'), error.message);
    db.close();
    process.exit(1);
  });






