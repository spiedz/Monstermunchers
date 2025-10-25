/**
 * Generate Top 1000 Movies JSON from TMDB API
 * Run: node generate-top-1000-movies.js
 */

const fs = require('fs');
const https = require('https');

const TMDB_API_KEY = '15d2ea6d0dc1d476efbca3eba2b9bbfb'; // Your existing TMDB key
const OUTPUT_FILE = 'TOP_1000_MOVIES_COMPLETE.json';

// Fetch function for Node.js https
function fetchJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function generateTop1000() {
  console.log('🎬 Fetching top 1000 movies from TMDB...\n');
  
  const allMovies = [];
  const totalPages = 50; // 50 pages × 20 movies = 1000 movies
  
  for (let page = 1; page <= totalPages; page++) {
    try {
      const url = `https://api.themoviedb.org/3/movie/popular?api_key=${TMDB_API_KEY}&page=${page}`;
      console.log(`📡 Fetching page ${page}/${totalPages}...`);
      
      const data = await fetchJSON(url);
      
      if (data.results && data.results.length > 0) {
        data.results.forEach(movie => {
          // Determine priority based on popularity and rating
          let priority = 0;
          if (movie.vote_average >= 8.0 && movie.vote_count > 1000) {
            priority = 1; // High priority for highly rated popular movies
          } else if (movie.popularity > 100) {
            priority = 1; // High priority for very popular movies
          }
          
          allMovies.push({
            title: movie.title,
            tmdb_id: movie.id,
            priority: priority
          });
        });
        
        console.log(`   ✅ Added ${data.results.length} movies (Total: ${allMovies.length})`);
      }
      
      // Rate limiting - wait 250ms between requests
      await new Promise(resolve => setTimeout(resolve, 250));
      
    } catch (error) {
      console.error(`   ❌ Error on page ${page}:`, error.message);
    }
  }
  
  // Create the final JSON structure
  const output = {
    movies: allMovies
  };
  
  // Write to file
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(output, null, 2));
  
  console.log('\n✅ COMPLETE!');
  console.log(`📊 Total movies: ${allMovies.length}`);
  console.log(`📁 Saved to: ${OUTPUT_FILE}`);
  console.log(`\n🚀 Upload to your FileMoon uploader:`);
  console.log(`   curl -X POST http://91.98.78.170:3001/api/queue/bulk \\`);
  console.log(`     -H "Content-Type: application/json" \\`);
  console.log(`     -d @${OUTPUT_FILE}`);
  console.log('');
  
  // Also create smaller batches for easier uploading
  const batchSize = 200;
  const batches = Math.ceil(allMovies.length / batchSize);
  
  console.log(`📦 Creating ${batches} batches (200 movies each)...\n`);
  
  for (let i = 0; i < batches; i++) {
    const start = i * batchSize;
    const end = Math.min((i + 1) * batchSize, allMovies.length);
    const batchMovies = allMovies.slice(start, end);
    
    const batchFile = `TOP_1000_MOVIES_BATCH_${i + 1}.json`;
    fs.writeFileSync(batchFile, JSON.stringify({ movies: batchMovies }, null, 2));
    
    console.log(`   ✅ Batch ${i + 1}: ${batchMovies.length} movies → ${batchFile}`);
  }
  
  console.log('\n🎉 All done!');
  console.log(`\n📋 Upload batches one by one:`);
  for (let i = 0; i < batches; i++) {
    console.log(`   ${i + 1}. curl -X POST http://91.98.78.170:3001/api/queue/bulk -H "Content-Type: application/json" -d @TOP_1000_MOVIES_BATCH_${i + 1}.json`);
  }
  console.log('');
}

generateTop1000().catch(console.error);




