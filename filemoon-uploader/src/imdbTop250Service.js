/**
 * IMDB Top 250 Integration
 * Fetches and queues the IMDB Top 250 movies
 */

import axios from 'axios';
import chalk from 'chalk';
import { addVideo, videoExists as dbVideoExists } from './database.js';
import { searchMovie as tmdbSearchMovie } from './tmdbService.js';
import { TMDB } from './config.js';

// * IMDB Top 250 list (manually curated - updated periodically)
// * Using TMDB IDs for reliable matching
const IMDB_TOP_250 = [
  { title: "The Shawshank Redemption", year: 1994, tmdb_id: 278 },
  { title: "The Godfather", year: 1972, tmdb_id: 238 },
  { title: "The Dark Knight", year: 2008, tmdb_id: 155 },
  { title: "The Godfather Part II", year: 1974, tmdb_id: 240 },
  { title: "12 Angry Men", year: 1957, tmdb_id: 389 },
  { title: "Schindler's List", year: 1993, tmdb_id: 424 },
  { title: "The Lord of the Rings: The Return of the King", year: 2003, tmdb_id: 122 },
  { title: "Pulp Fiction", year: 1994, tmdb_id: 680 },
  { title: "The Lord of the Rings: The Fellowship of the Ring", year: 2001, tmdb_id: 120 },
  { title: "The Good, the Bad and the Ugly", year: 1966, tmdb_id: 429 },
  { title: "Forrest Gump", year: 1994, tmdb_id: 13 },
  { title: "Fight Club", year: 1999, tmdb_id: 550 },
  { title: "The Lord of the Rings: The Two Towers", year: 2002, tmdb_id: 121 },
  { title: "Inception", year: 2010, tmdb_id: 27205 },
  { title: "Star Wars: Episode V - The Empire Strikes Back", year: 1980, tmdb_id: 1891 },
  { title: "The Matrix", year: 1999, tmdb_id: 603 },
  { title: "Goodfellas", year: 1990, tmdb_id: 769 },
  { title: "One Flew Over the Cuckoo's Nest", year: 1975, tmdb_id: 510 },
  { title: "Se7en", year: 1995, tmdb_id: 807 },
  { title: "It's a Wonderful Life", year: 1946, tmdb_id: 1585 },
  { title: "Seven Samurai", year: 1954, tmdb_id: 346 },
  { title: "The Silence of the Lambs", year: 1991, tmdb_id: 274 },
  { title: "Saving Private Ryan", year: 1998, tmdb_id: 857 },
  { title: "City of God", year: 2002, tmdb_id: 598 },
  { title: "Interstellar", year: 2014, tmdb_id: 157336 },
  { title: "Life Is Beautiful", year: 1997, tmdb_id: 637 },
  { title: "The Green Mile", year: 1999, tmdb_id: 497 },
  { title: "Star Wars", year: 1977, tmdb_id: 11 },
  { title: "Terminator 2: Judgment Day", year: 1991, tmdb_id: 280 },
  { title: "Back to the Future", year: 1985, tmdb_id: 105 },
  { title: "Spirited Away", year: 2001, tmdb_id: 129 },
  { title: "The Pianist", year: 2002, tmdb_id: 423 },
  { title: "Psycho", year: 1960, tmdb_id: 539 },
  { title: "Léon: The Professional", year: 1994, tmdb_id: 101 },
  { title: "The Lion King", year: 1994, tmdb_id: 8587 },
  { title: "Gladiator", year: 2000, tmdb_id: 98 },
  { title: "American History X", year: 1998, tmdb_id: 73 },
  { title: "The Departed", year: 2006, tmdb_id: 1422 },
  { title: "The Usual Suspects", year: 1995, tmdb_id: 629 },
  { title: "The Prestige", year: 2006, tmdb_id: 1124 },
  { title: "Whiplash", year: 2014, tmdb_id: 244786 },
  { title: "Casablanca", year: 1942, tmdb_id: 289 },
  { title: "The Intouchables", year: 2011, tmdb_id: 77338 },
  { title: "Modern Times", year: 1936, tmdb_id: 872 },
  { title: "Once Upon a Time in the West", year: 1968, tmdb_id: 335 },
  { title: "Rear Window", year: 1954, tmdb_id: 101 },
  { title: "Alien", year: 1979, tmdb_id: 348 },
  { title: "City Lights", year: 1931, tmdb_id: 284 },
  { title: "Apocalypse Now", year: 1979, tmdb_id: 28 },
  { title: "Memento", year: 2000, tmdb_id: 77 },
  // * Add more as needed (top 50 for now)
];

/**
 * Queue IMDB Top 250 movies
 */
export async function queueIMDBTop250(batchSize = 10) {
  if (!TMDB.API_KEY) {
    console.log(chalk.yellow('⚠️  IMDB Top 250: TMDB API key not configured, skipping'));
    return { added: 0, skipped: 0, errors: 0 };
  }
  
  console.log(chalk.blue(`🏆 IMDB Top 250: Queueing classics (batch size: ${batchSize})...`));
  
  const stats = {
    added: 0,
    skipped: 0,
    errors: 0
  };
  
  let addedCount = 0;
  
  for (const movie of IMDB_TOP_250) {
    if (addedCount >= batchSize) {
      break;
    }
    
    try {
      // * Check if already exists
      if (dbVideoExists(movie.tmdb_id)) {
        stats.skipped++;
        continue;
      }
      
      console.log(chalk.gray(`   📽️  Queueing: ${movie.title} (${movie.year})`));
      
      // * Fetch full metadata from TMDB
      let metadata = null;
      try {
        metadata = await tmdbSearchMovie(movie.title, movie.year);
      } catch (e) {
        console.log(chalk.yellow(`   ⚠️  Could not fetch TMDB metadata: ${e.message}`));
      }
      
      const videoData = {
        title: movie.title,
        tmdb_id: movie.tmdb_id,
        type: 'movie',
        priority: 30, // * IMDB Top 250 gets high priority
        year: movie.year.toString()
      };
      
      // * Enrich with TMDB metadata if available
      if (metadata) {
        videoData.overview = metadata.overview;
        videoData.poster_path = metadata.poster_path;
        videoData.backdrop_path = metadata.backdrop_path;
        videoData.vote_average = metadata.vote_average;
        videoData.vote_count = metadata.vote_count;
        videoData.release_date = metadata.release_date;
      }
      
      const videoId = addVideo(videoData);
      console.log(chalk.green(`   ✅ Added: ${movie.title} (ID: ${videoId})`));
      
      addedCount++;
      stats.added++;
      
      // * Small delay to avoid overwhelming TMDB API
      await new Promise(resolve => setTimeout(resolve, 300));
      
    } catch (error) {
      console.error(chalk.red(`   ❌ Failed to queue ${movie.title}:`, error.message));
      stats.errors++;
    }
  }
  
  console.log(chalk.green(`✅ IMDB Top 250: Added ${stats.added} movies, skipped ${stats.skipped} duplicates, ${stats.errors} errors`));
  
  return stats;
}

/**
 * Start IMDB Top 250 service (one-time run on startup, then weekly)
 */
export function startIMDBTop250Service() {
  const enabled = process.env.ENABLE_IMDB_TOP_250 !== 'false'; // * Enabled by default
  
  if (!enabled) {
    console.log(chalk.gray('🏆 IMDB Top 250 service disabled'));
    return;
  }
  
  if (!TMDB.API_KEY) {
    console.log(chalk.yellow('⚠️  IMDB Top 250: TMDB API key not configured, service disabled'));
    return;
  }
  
  console.log(chalk.blue('🏆 Starting IMDB Top 250 service...'));
  console.log(chalk.gray(`   Batch size: 10 movies per run`));
  console.log(chalk.gray(`   Check interval: Weekly`));
  
  // * Run on startup (after 2 minutes) - queue all 50 classics
  setTimeout(async () => {
    console.log(chalk.blue('🏆 IMDB Top 250: Running initial queue...'));
    try {
      await queueIMDBTop250(50); // * Queue all 50 classics at once
    } catch (error) {
      console.error(chalk.red('🏆 IMDB Top 250 error on startup:', error.message));
    }
  }, 120000); // * Wait 2 minutes
  
  // * Then check weekly (every 7 days)
  const WEEK_IN_MS = 7 * 24 * 60 * 60 * 1000;
  setInterval(async () => {
    console.log(chalk.blue('🏆 IMDB Top 250: Running weekly queue...'));
    try {
      await queueIMDBTop250(10);
    } catch (error) {
      console.error(chalk.red('🏆 IMDB Top 250 interval error:', error.message));
    }
  }, WEEK_IN_MS);
  
  console.log(chalk.green('✅ IMDB Top 250 service started'));
}

export default {
  queueIMDBTop250,
  startIMDBTop250Service,
  IMDB_TOP_250
};

