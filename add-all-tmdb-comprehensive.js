import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';
import dotenv from 'dotenv';
import chalk from 'chalk';

dotenv.config();

const db = new Database(DATABASE.PATH);

console.log(chalk.cyan('🔍 Adding TMDB IDs to ALL movies using TMDB API...\n'));

// Check current status
const totalMovies = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = ?').get('movie');
const moviesWithTMDB = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = ? AND tmdb_id IS NOT NULL').get('movie');

console.log(chalk.blue('📊 Current Status:'));
console.log(`  Total movies: ${totalMovies.count}`);
console.log(`  Movies with TMDB ID: ${moviesWithTMDB.count}`);
console.log(`  Movies without TMDB ID: ${totalMovies.count - moviesWithTMDB.count}\n`);

// Get movies without TMDB IDs
const moviesWithoutTMDB = db.prepare(`
  SELECT id, title, file_path 
  FROM videos 
  WHERE type = 'movie' AND tmdb_id IS NULL 
  ORDER BY title
`).all();

console.log(chalk.yellow(`🎬 Processing ${moviesWithoutTMDB.length} movies without TMDB IDs...\n`));

// TMDB API configuration
const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

if (!TMDB_API_KEY) {
  console.error(chalk.red('❌ TMDB_API_KEY not found in environment variables'));
  console.log(chalk.yellow('Please set TMDB_API_KEY in your .env file'));
  process.exit(1);
}

// Function to search TMDB for a movie
async function searchTMDBMovie(title) {
  try {
    // Clean the title for better search results
    const cleanTitle = title
      .replace(/[^\w\s]/g, ' ') // Replace special chars with spaces
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim();
    
    const searchUrl = `${TMDB_BASE_URL}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(cleanTitle)}&page=1`;
    
    const response = await fetch(searchUrl);
    if (!response.ok) {
      throw new Error(`TMDB API error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.log(chalk.red(`   ❌ TMDB search failed for "${title}": ${error.message}`));
    return [];
  }
}

// Function to find best match from TMDB results
function findBestMatch(title, tmdbResults) {
  if (!tmdbResults || tmdbResults.length === 0) {
    return null;
  }
  
  const cleanTitle = title.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
  
  // Try exact match first
  for (const result of tmdbResults) {
    const resultTitle = result.title.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (resultTitle === cleanTitle) {
      return result;
    }
  }
  
  // Try partial match (contains)
  for (const result of tmdbResults) {
    const resultTitle = result.title.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (resultTitle.includes(cleanTitle) || cleanTitle.includes(resultTitle)) {
      return result;
    }
  }
  
  // Return first result if no good match found
  return tmdbResults[0];
}

let updated = 0;
let notFound = 0;
let errors = 0;
let skipped = 0;

console.log(chalk.blue('🔄 Processing movies with TMDB API...\n'));

// Process movies in batches to avoid rate limiting
const batchSize = 10;
const delay = 1000; // 1 second delay between batches

for (let i = 0; i < moviesWithoutTMDB.length; i += batchSize) {
  const batch = moviesWithoutTMDB.slice(i, i + batchSize);
  const progress = `[${i + 1}-${Math.min(i + batchSize, moviesWithoutTMDB.length)}/${moviesWithoutTMDB.length}]`;
  
  console.log(chalk.blue(`\n📦 Processing batch ${progress}...`));
  
  for (const movie of batch) {
    try {
      // Skip if title is too short or contains TV show indicators
      if (movie.title.length < 2 || 
          movie.title.toLowerCase().includes('season') ||
          movie.title.toLowerCase().includes('episode') ||
          movie.title.toLowerCase().includes('s0') ||
          movie.title.toLowerCase().includes('e0')) {
        console.log(chalk.gray(`   ⏭️  Skipped: "${movie.title}" (likely TV show)`));
        skipped++;
        continue;
      }
      
      console.log(chalk.white(`   🔍 Searching: "${movie.title}"`));
      
      // Search TMDB
      const tmdbResults = await searchTMDBMovie(movie.title);
      
      if (tmdbResults.length === 0) {
        console.log(chalk.red(`   ❌ No results: "${movie.title}"`));
        notFound++;
        continue;
      }
      
      // Find best match
      const bestMatch = findBestMatch(movie.title, tmdbResults);
      
      if (!bestMatch) {
        console.log(chalk.red(`   ❌ No good match: "${movie.title}"`));
        notFound++;
        continue;
      }
      
      // Update database
      const updateStmt = db.prepare('UPDATE videos SET tmdb_id = ? WHERE id = ?');
      const result = updateStmt.run(bestMatch.id, movie.id);
      
      if (result.changes > 0) {
        console.log(chalk.green(`   ✅ Updated: "${movie.title}" -> TMDB ID: ${bestMatch.id} (${bestMatch.title})`));
        updated++;
      } else {
        console.log(chalk.yellow(`   ⚠️  No changes: "${movie.title}"`));
      }
      
    } catch (error) {
      console.log(chalk.red(`   ❌ Error: "${movie.title}": ${error.message}`));
      errors++;
    }
    
    // Small delay between individual requests
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  
  // Delay between batches
  if (i + batchSize < moviesWithoutTMDB.length) {
    console.log(chalk.blue(`   ⏳ Waiting ${delay}ms before next batch...`));
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  
  // Show progress every batch
  console.log(chalk.blue(`   📊 Batch complete - Updated: ${updated}, Not found: ${notFound}, Errors: ${errors}`));
}

console.log(chalk.blue('\n📊 Final Results:'));
console.log(chalk.green(`   ✅ Total updated: ${updated}`));
console.log(chalk.red(`   ❌ Not found: ${notFound}`));
console.log(chalk.yellow(`   ⚠️  Errors: ${errors}`));
console.log(chalk.gray(`   ⏭️  Skipped: ${skipped}`));

// Check final status
const finalWithTMDB = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = ? AND tmdb_id IS NOT NULL').get('movie');
const finalWithoutTMDB = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = ? AND tmdb_id IS NULL').get('movie');

console.log(chalk.blue('\n📊 Final Database Status:'));
console.log(`   Total movies: ${totalMovies.count}`);
console.log(chalk.green(`   Movies with TMDB ID: ${finalWithTMDB.count}`));
console.log(chalk.red(`   Movies without TMDB ID: ${finalWithoutTMDB.count}`));
console.log(chalk.cyan(`   Coverage: ${((finalWithTMDB.count / totalMovies.count) * 100).toFixed(1)}%`));

db.close();

console.log(chalk.green('\n✅ TMDB ID assignment complete!'));



