const Database = require('better-sqlite3');
const db = new Database('./server/database/videos.db');

const TMDB_API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579';

console.log('🚀 TMDB Bulk Updater - Processing movies with TMDB API...\n');

// Check current status
const totalMovies = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = ?').get('movie');
const moviesWithTMDB = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = ? AND tmdb_id IS NOT NULL').get('movie');

console.log('📊 Current Status:');
console.log(`  Total movies: ${totalMovies.count}`);
console.log(`  Movies with TMDB ID: ${moviesWithTMDB.count}`);
console.log(`  Movies without TMDB ID: ${totalMovies.count - moviesWithTMDB.count}\n`);

// Get movies without TMDB IDs (first 100 for testing)
const moviesWithoutTMDB = db.prepare(`
  SELECT id, title, file_path, filemoon_id
  FROM videos 
  WHERE type = 'movie' AND tmdb_id IS NULL 
  ORDER BY title
  LIMIT 100
`).all();

console.log(`🎬 Processing ${moviesWithoutTMDB.length} movies without TMDB IDs...\n`);

// Function to search TMDB for a movie
async function searchTMDBMovie(title) {
  try {
    // Clean the title for better search results
    const cleanTitle = title
      .replace(/[^\w\s]/g, ' ') // Replace special chars with spaces
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim();
    
    const searchUrl = `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(cleanTitle)}&page=1&include_adult=false`;
    
    console.log(`   🔍 Searching TMDB for: "${title}"`);
    
    const response = await fetch(searchUrl);
    if (!response.ok) {
      throw new Error(`TMDB API error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.results || [];
  } catch (error) {
    console.log(`   ❌ TMDB search failed for "${title}": ${error.message}`);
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
      return { ...result, matchType: 'exact' };
    }
  }
  
  // Try partial match (contains)
  for (const result of tmdbResults) {
    const resultTitle = result.title.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (resultTitle.includes(cleanTitle) || cleanTitle.includes(resultTitle)) {
      return { ...result, matchType: 'partial' };
    }
  }
  
  // Try fuzzy matching - remove common words and try again
  const commonWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
  const cleanTitleWords = cleanTitle.split(' ').filter(word => !commonWords.includes(word));
  
  for (const result of tmdbResults) {
    const resultTitle = result.title.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
    const resultWords = resultTitle.split(' ').filter(word => !commonWords.includes(word));
    
    // Check if most words match
    const matchingWords = cleanTitleWords.filter(word => 
      resultWords.some(rWord => rWord.includes(word) || word.includes(rWord))
    );
    if (matchingWords.length >= Math.ceil(cleanTitleWords.length * 0.7)) {
      return { ...result, matchType: 'fuzzy' };
    }
  }
  
  // Return first result if no good match found (but mark as low confidence)
  return tmdbResults[0] ? { ...tmdbResults[0], matchType: 'low_confidence' } : null;
}

// Function to remove video from database
async function removeFromDatabase(videoId) {
  try {
    const result = db.prepare('DELETE FROM videos WHERE id = ?').run(videoId);
    if (result.changes > 0) {
      console.log(`   🗑️  Removed from database: ID ${videoId}`);
      return true;
    }
    return false;
  } catch (error) {
    console.log(`   ❌ Database removal failed: ${error.message}`);
    return false;
  }
}

let updated = 0;
let removed = 0;
let errors = 0;
let exactMatches = 0;
let partialMatches = 0;
let fuzzyMatches = 0;
let lowConfidenceMatches = 0;

console.log('🔄 Processing movies with TMDB API...\n');

// Process movies in batches to avoid rate limiting
const batchSize = 5;
const delay = 1000; // 1 second delay between batches

for (let i = 0; i < moviesWithoutTMDB.length; i += batchSize) {
  const batch = moviesWithoutTMDB.slice(i, i + batchSize);
  const progress = `[${i + 1}-${Math.min(i + batchSize, moviesWithoutTMDB.length)}/${moviesWithoutTMDB.length}]`;
  
  console.log(`\n📦 Processing batch ${progress}...`);
  
  for (const movie of batch) {
    try {
      console.log(`\n🎬 Processing: "${movie.title}"`);
      
      // Skip if title is too short or contains TV show indicators
      if (movie.title.length < 2 || 
          movie.title.toLowerCase().includes('season') ||
          movie.title.toLowerCase().includes('episode') ||
          movie.title.toLowerCase().includes('s0') ||
          movie.title.toLowerCase().includes('e0')) {
        console.log(`   ⏭️  Skipping: "${movie.title}" (likely TV show)`);
        continue;
      }
      
      // Search TMDB
      const tmdbResults = await searchTMDBMovie(movie.title);
      
      if (tmdbResults.length === 0) {
        console.log(`   ❌ No TMDB results found for: "${movie.title}"`);
        
        // Remove from database
        await removeFromDatabase(movie.id);
        removed++;
        continue;
      }
      
      // Find best match
      const bestMatch = findBestMatch(movie.title, tmdbResults);
      
      if (!bestMatch) {
        console.log(`   ❌ No good match found for: "${movie.title}"`);
        
        // Remove from database
        await removeFromDatabase(movie.id);
        removed++;
        continue;
      }
      
      // Check match confidence
      if (bestMatch.matchType === 'low_confidence') {
        console.log(`   ⚠️  Low confidence match: "${movie.title}" -> "${bestMatch.title}" (ID: ${bestMatch.id})`);
        lowConfidenceMatches++;
        
        // For low confidence matches, remove them to keep the database clean
        console.log(`   🗑️  Removing low confidence match`);
        await removeFromDatabase(movie.id);
        removed++;
        continue;
      }
      
      // Update database with TMDB ID
      const updateStmt = db.prepare('UPDATE videos SET tmdb_id = ? WHERE id = ?');
      const result = updateStmt.run(bestMatch.id, movie.id);
      
      if (result.changes > 0) {
        const matchEmoji = bestMatch.matchType === 'exact' ? '🎯' : 
                          bestMatch.matchType === 'partial' ? '🔍' : '🤔';
        
        console.log(`   ✅ ${matchEmoji} Updated: "${movie.title}" -> "${bestMatch.title}" (ID: ${bestMatch.id}) [${bestMatch.matchType}]`);
        
        updated++;
        
        // Track match types
        if (bestMatch.matchType === 'exact') exactMatches++;
        else if (bestMatch.matchType === 'partial') partialMatches++;
        else if (bestMatch.matchType === 'fuzzy') fuzzyMatches++;
      } else {
        console.log(`   ⚠️  No changes made for: "${movie.title}"`);
      }
      
    } catch (error) {
      console.log(`   ❌ Error processing "${movie.title}": ${error.message}`);
      errors++;
    }
    
    // Small delay between individual requests
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  
  // Delay between batches
  if (i + batchSize < moviesWithoutTMDB.length) {
    console.log(`   ⏳ Waiting ${delay}ms before next batch...`);
    await new Promise(resolve => setTimeout(resolve, delay));
  }
  
  // Show progress every batch
  console.log(`   📊 Batch complete - Updated: ${updated}, Removed: ${removed}, Errors: ${errors}`);
}

console.log('\n📊 Final Results:');
console.log(`   ✅ Total updated: ${updated}`);
console.log(`   🎯 Exact matches: ${exactMatches}`);
console.log(`   🔍 Partial matches: ${partialMatches}`);
console.log(`   🤔 Fuzzy matches: ${fuzzyMatches}`);
console.log(`   ⚠️  Low confidence (removed): ${lowConfidenceMatches}`);
console.log(`   🗑️  Total removed: ${removed}`);
console.log(`   ❌ Errors: ${errors}`);

// Check final status
const finalWithTMDB = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = ? AND tmdb_id IS NOT NULL').get('movie');
const finalWithoutTMDB = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = ? AND tmdb_id IS NULL').get('movie');
const finalTotal = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = ?').get('movie');

console.log('\n📊 Final Database Status:');
console.log(`   Total movies: ${finalTotal.count}`);
console.log(`   Movies with TMDB ID: ${finalWithTMDB.count}`);
console.log(`   Movies without TMDB ID: ${finalWithoutTMDB.count}`);
console.log(`   Coverage: ${((finalWithTMDB.count / finalTotal.count) * 100).toFixed(1)}%`);

db.close();

console.log('\n✅ TMDB bulk update complete!');
console.log('📝 Note: You may need to restart your PM2 service to refresh the API cache.');



