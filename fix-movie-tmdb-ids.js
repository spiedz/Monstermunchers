import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';
import dotenv from 'dotenv';
import chalk from 'chalk';

dotenv.config();

const db = new Database(DATABASE.PATH);

console.log(chalk.cyan('🔍 Checking movie data in database...\n'));

// Check movies without TMDB IDs
const moviesWithoutTMDB = db.prepare(`
  SELECT id, title, tmdb_id, type
  FROM videos 
  WHERE type = 'movie' AND tmdb_id IS NULL
  LIMIT 10
`).all();

console.log(chalk.yellow('📊 Movies without TMDB IDs:'));
moviesWithoutTMDB.forEach(movie => {
  console.log(`  ID: ${movie.id} - Title: "${movie.title}" - TMDB: ${movie.tmdb_id}`);
});

// Check movies with TMDB IDs
const moviesWithTMDB = db.prepare(`
  SELECT id, title, tmdb_id, type
  FROM videos 
  WHERE type = 'movie' AND tmdb_id IS NOT NULL
  LIMIT 5
`).all();

console.log(chalk.green('\n📊 Movies with TMDB IDs:'));
moviesWithTMDB.forEach(movie => {
  console.log(`  ID: ${movie.id} - Title: "${movie.title}" - TMDB: ${movie.tmdb_id}`);
});

// Check total counts
const totalMovies = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = "movie"').get();
const moviesWithoutTMDBCount = db.prepare('SELECT COUNT(*) as count FROM videos WHERE type = "movie" AND tmdb_id IS NULL').get();

console.log(chalk.blue('\n📊 Summary:'));
console.log(`  Total movies: ${totalMovies.count}`);
console.log(`  Movies without TMDB ID: ${moviesWithoutTMDBCount.count}`);
console.log(`  Movies with TMDB ID: ${totalMovies.count - moviesWithoutTMDBCount.count}`);

// Check if The Godfather exists
const godfather = db.prepare(`
  SELECT id, title, tmdb_id 
  FROM videos 
  WHERE title LIKE '%Godfather%' OR tmdb_id = 238
`).all();

console.log(chalk.magenta('\n🎬 The Godfather search:'));
if (godfather.length > 0) {
  godfather.forEach(movie => {
    console.log(`  Found: ID ${movie.id} - "${movie.title}" - TMDB: ${movie.tmdb_id}`);
  });
} else {
  console.log('  ❌ The Godfather not found in database');
}

db.close();




