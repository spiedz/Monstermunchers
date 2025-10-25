/**
 * * Missing Shows Finder
 * * Discovers popular TV shows from TMDB that aren't in your database
 * * Generates JSON for bulk adding new shows (Season 1)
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

console.log(chalk.cyan('🔍 Finding Missing Popular Shows from TMDB...\n'));

/**
 * Get existing TMDB IDs from database
 */
const existingShows = db.prepare(`
  SELECT DISTINCT tmdb_id, title
  FROM videos 
  WHERE type IN ('tv', 'series')
    AND tmdb_id IS NOT NULL
`).all();

const existingTMDBIds = new Set(existingShows.map(s => s.tmdb_id));

console.log(chalk.green(`✅ Your library has ${existingTMDBIds.size} unique TV shows\n`));

/**
 * Fetch popular/trending shows from TMDB
 */
async function fetchTMDBShows(endpoint, params = {}) {
  try {
    const response = await axios.get(
      `https://api.themoviedb.org/3/${endpoint}`,
      {
        params: { api_key: TMDB_API_KEY, ...params },
        timeout: 10000
      }
    );
    return response.data.results || [];
  } catch (error) {
    console.error(chalk.red(`❌ TMDB API error: ${error.message}`));
    return [];
  }
}

/**
 * Main discovery
 */
async function discoverMissingShows() {
  const allShows = new Map(); // Use Map to deduplicate by TMDB ID
  
  console.log(chalk.yellow('📡 Fetching from TMDB...\n'));
  
  // * Fetch from multiple sources for comprehensive discovery
  const sources = [
    { name: 'Popular', endpoint: 'tv/popular', pages: 5 },
    { name: 'Top Rated', endpoint: 'tv/top_rated', pages: 3 },
    { name: 'Trending (Today)', endpoint: 'trending/tv/day', pages: 3 },
    { name: 'Trending (Week)', endpoint: 'trending/tv/week', pages: 3 },
    { name: 'On The Air', endpoint: 'tv/on_the_air', pages: 2 }
  ];
  
  for (const source of sources) {
    console.log(chalk.cyan(`📊 Fetching ${source.name}...`));
    
    for (let page = 1; page <= source.pages; page++) {
      try {
        const shows = await fetchTMDBShows(source.endpoint, { page });
        
        if (!shows || shows.length === 0) {
          console.log(chalk.gray(`   ⚠️  No shows returned for page ${page}`));
          continue;
        }
        
        let newCount = 0;
        for (const show of shows) {
          if (!existingTMDBIds.has(show.id)) {
            // * New show not in database!
            allShows.set(show.id, {
              title: show.name,
              tmdb_id: show.id,
              season: 1, // Start with Season 1
              priority: 5,
              _info: {
                first_air_date: show.first_air_date,
                vote_average: show.vote_average,
                popularity: show.popularity,
                overview: show.overview?.substring(0, 100) + '...'
              }
            });
            newCount++;
          }
        }
        
        console.log(chalk.gray(`   Page ${page}: Found ${newCount} new shows (${shows.length} total)`));
        
        // * Rate limiting
        await new Promise(resolve => setTimeout(resolve, 250));
        
      } catch (error) {
        console.log(chalk.red(`   ❌ Error fetching ${source.name} page ${page}: ${error.message}`));
      }
    }
    
    console.log('');
  }
  
  return Array.from(allShows.values());
}

/**
 * Run discovery
 */
discoverMissingShows()
  .then(missingShows => {
    console.log(chalk.cyan('\n' + '='.repeat(60)));
    console.log(chalk.yellow('\n📊 Discovery Complete!\n'));
    
    if (missingShows.length === 0) {
      console.log(chalk.green('✅ No new shows found! You have all popular TMDB shows.'));
    } else {
      console.log(chalk.green(`✅ Found ${missingShows.length} NEW shows not in your database\n`));
      
      // * Sort by popularity
      missingShows.sort((a, b) => (b._info.popularity || 0) - (a._info.popularity || 0));
      
      // * Display top 20
      console.log(chalk.yellow('📋 Top 20 Most Popular Missing Shows:\n'));
      const top20 = missingShows.slice(0, 20);
      
      for (let i = 0; i < top20.length; i++) {
        const show = top20[i];
        const rating = show._info.vote_average ? `⭐ ${show._info.vote_average.toFixed(1)}` : '';
        const year = show._info.first_air_date ? `(${show._info.first_air_date.split('-')[0]})` : '';
        
        console.log(chalk.cyan(`${(i + 1).toString().padStart(2, ' ')}. ${show.title} ${year} ${rating}`));
        console.log(chalk.gray(`    ${show._info.overview || 'No description'}`));
      }
      
      // * Remove _info before saving (clean JSON)
      const cleanJson = missingShows.map(({ _info, ...rest }) => rest);
      
      // * Save full list
      const filenameAll = 'new-shows-to-add.json';
      writeFileSync(filenameAll, JSON.stringify(cleanJson, null, 2));
      console.log(chalk.green(`\n✅ Saved: ${filenameAll} (${cleanJson.length} shows)`));
      
      // * Save top 50 popular
      const top50 = cleanJson.slice(0, 50);
      const filenameTop50 = 'new-shows-top50.json';
      writeFileSync(filenameTop50, JSON.stringify(top50, null, 2));
      console.log(chalk.green(`✅ Saved: ${filenameTop50} (${top50.length} most popular shows)`));
      
      console.log(chalk.yellow('\n💡 Use these JSON files in the Web UI to bulk add new shows!\n'));
    }
    
    db.close();
    process.exit(0);
  })
  .catch(error => {
    console.error(chalk.red('❌ Error:'), error.message);
    db.close();
    process.exit(1);
  });

