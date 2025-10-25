/**
 * Bulk Add Movies Script
 * Adds all movies from PRIORITY_MOVIES_TO_UPLOAD.json to the uploader queue
 */

import { readFileSync } from 'fs';
import axios from 'axios';

const UPLOADER_API = process.env.UPLOADER_API_URL || 'http://localhost:3001';
const MOVIES_FILE = process.argv[2] || '../streaming-app/PRIORITY_MOVIES_TO_UPLOAD.json';
const DELAY_MS = 2000; // * 2 seconds between adds to avoid overwhelming Jackett

console.log('\n🎬 BULK MOVIE UPLOADER\n');
console.log(`📂 Reading movies from: ${MOVIES_FILE}`);
console.log(`🎯 API endpoint: ${UPLOADER_API}/api/videos\n`);

async function bulkAddMovies() {
  try {
    // * Read movies JSON
    const moviesJson = readFileSync(MOVIES_FILE, 'utf8');
    const movies = JSON.parse(moviesJson);
    
    console.log(`📊 Found ${movies.length} movies to add\n`);
    
    let added = 0;
    let failed = 0;
    let skipped = 0;
    
    for (let i = 0; i < movies.length; i++) {
      const movie = movies[i];
      const progress = `[${i + 1}/${movies.length}]`;
      
      console.log(`${progress} Adding: ${movie.title}`);
      
      try {
        const response = await axios.post(`${UPLOADER_API}/api/videos`, {
          title: movie.title,
          tmdb_id: movie.tmdb_id || null,
          type: 'movie',
          priority: movie.priority || 0
        }, {
          timeout: 30000,
          validateStatus: () => true // ! Accept any status to handle errors
        });
        
        if (response.status === 200 || response.status === 201) {
          console.log(`   ✅ Added (ID: ${response.data.id})`);
          added++;
        } else if (response.status === 409) {
          console.log(`   ⏭️  Already exists`);
          skipped++;
        } else {
          console.log(`   ❌ Failed: ${response.data.error || response.statusText}`);
          failed++;
        }
        
      } catch (error) {
        console.log(`   ❌ Error: ${error.message}`);
        failed++;
      }
      
      // * Wait between requests to avoid overwhelming Jackett
      if (i < movies.length - 1) {
        await new Promise(resolve => setTimeout(resolve, DELAY_MS));
      }
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('📊 SUMMARY:');
    console.log('='.repeat(50));
    console.log(`✅ Successfully added: ${added}`);
    console.log(`⏭️  Skipped (already exist): ${skipped}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`📋 Total processed: ${movies.length}`);
    console.log('='.repeat(50) + '\n');
    
    if (added > 0) {
      console.log('🎉 Movies are now being processed!');
      console.log('📊 Check status at: http://91.98.78.170:3001/queue.html\n');
    }
    
  } catch (error) {
    console.error('\n❌ Fatal error:', error.message);
    process.exit(1);
  }
}

bulkAddMovies();

