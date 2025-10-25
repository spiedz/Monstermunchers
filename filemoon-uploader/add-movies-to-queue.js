import Database from 'better-sqlite3';
import fs from 'fs';

const db = new Database('./server/database/videos.db');

// Read the movies from the JSON file
console.log('📖 Reading next-1000-movies.json...');
const moviesData = JSON.parse(fs.readFileSync('next-1000-movies.json', 'utf8'));
const movies = moviesData.movies;

console.log(`🎬 Found ${movies.length} movies to add\n`);

// Get current movies to avoid duplicates
console.log('🔍 Checking for existing movies...');
const existingMovies = db.prepare("SELECT tmdb_id FROM videos WHERE type = 'movie' AND tmdb_id IS NOT NULL").all();
const existingTmdbIds = new Set(existingMovies.map(m => m.tmdb_id));

console.log(`📊 Current movies in database: ${existingTmdbIds.size}`);

// Filter out movies we already have
const newMovies = movies.filter(movie => !existingTmdbIds.has(movie.id));
console.log(`✅ Movies to add (not in database): ${newMovies.length}`);

if (newMovies.length === 0) {
  console.log('🎉 All movies are already in the database!');
  db.close();
  process.exit(0);
}

// Add movies to database
console.log('\n📝 Adding movies to database...');
let addedCount = 0;
let skippedCount = 0;

for (const movie of newMovies) {
  try {
    // Check if movie title already exists (case insensitive)
    const existingTitle = db.prepare("SELECT id FROM videos WHERE LOWER(title) = LOWER(?) AND type = 'movie'").get(movie.title);
    
    if (existingTitle) {
      console.log(`⏭️  Skipping "${movie.title}" - title already exists`);
      skippedCount++;
      continue;
    }
    
    // Insert new movie
    const result = db.prepare(`
      INSERT INTO videos (
        title, tmdb_id, type, status, priority
      ) VALUES (?, ?, ?, ?, ?)
    `).run(
      movie.title,
      movie.id,
      'movie',
      'queued',
      3 // Medium priority
    );
    
    addedCount++;
    if (addedCount % 50 === 0) {
      console.log(`   Added ${addedCount} movies so far...`);
    }
    
  } catch (error) {
    console.error(`❌ Error adding "${movie.title}": ${error.message}`);
  }
}

console.log(`\n✅ Successfully added ${addedCount} movies to queue`);
console.log(`⏭️  Skipped ${skippedCount} movies (already exist)`);

// Show some examples of added movies
console.log('\n📋 Sample of added movies:');
const recentMovies = db.prepare("SELECT title, tmdb_id FROM videos WHERE type = 'movie' ORDER BY id DESC LIMIT 10").all();
recentMovies.forEach((movie, index) => {
  console.log(`${index + 1}. ${movie.title} (TMDB: ${movie.tmdb_id})`);
});

// Show queue status
const queueStats = db.prepare("SELECT status, COUNT(*) as count FROM videos WHERE type = 'movie' GROUP BY status").all();
console.log('\n📊 Movie queue status:');
queueStats.forEach(stat => {
  console.log(`   ${stat.status}: ${stat.count} movies`);
});

db.close();
console.log('\n🎉 Movie addition complete!');



