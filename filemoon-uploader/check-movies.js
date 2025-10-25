import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';

const db = new Database(DATABASE.PATH);

console.log('🎬 Checking for movies in database...\n');

const movies = db.prepare('SELECT id, title, season, episode FROM videos WHERE season IS NULL AND episode IS NULL').all();
console.log(`Movies in database: ${movies.length}`);

if (movies.length > 0) {
  console.log('\nSample movies:');
  movies.slice(0, 10).forEach(m => {
    console.log(`  ${m.id}: ${m.title}`);
  });
} else {
  console.log('\nNo movies found - all videos are TV shows');
}

const tvShows = db.prepare('SELECT id, title, season, episode FROM videos WHERE season IS NOT NULL AND episode IS NOT NULL').all();
console.log(`\nTV shows in database: ${tvShows.length}`);

db.close();




