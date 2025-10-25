import Database from 'better-sqlite3';

const db = new Database('./server/database/videos.db');

console.log('🎬 Current movies in database:\n');

// Get all movies (type = 'movie')
const movies = db.prepare("SELECT id, title, tmdb_id, status FROM videos WHERE type = 'movie' ORDER BY id").all();

console.log(`📊 Total movies in database: ${movies.length}\n`);

if (movies.length > 0) {
  console.log('📋 Movies list:');
  movies.forEach((movie, index) => {
    const status = movie.status || 'unknown';
    const tmdbId = movie.tmdb_id || 'No TMDB ID';
    console.log(`${index + 1}. ${movie.title} - Status: ${status} - TMDB: ${tmdbId}`);
  });
  
  // Get TMDB IDs
  const tmdbIds = movies.filter(m => m.tmdb_id).map(m => m.tmdb_id);
  console.log(`\n📋 Movies with TMDB IDs: ${tmdbIds.length}`);
  
  if (tmdbIds.length > 0) {
    console.log('TMDB IDs:', tmdbIds.slice(0, 10).join(', '));
    if (tmdbIds.length > 10) {
      console.log(`... and ${tmdbIds.length - 10} more`);
    }
  }
} else {
  console.log('❌ No movies found in database');
}

// Also check TV shows for reference
const tvShows = db.prepare("SELECT COUNT(*) as count FROM videos WHERE type IN ('tv', 'series')").get();
console.log(`\n📺 TV shows/episodes in database: ${tvShows.count}`);

db.close();
