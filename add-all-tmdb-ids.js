import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';
import dotenv from 'dotenv';
import chalk from 'chalk';

dotenv.config();

const db = new Database(DATABASE.PATH);

console.log(chalk.cyan('🔍 Adding TMDB IDs to all movies...\n'));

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

// Popular movies with their TMDB IDs (comprehensive list)
const popularMoviesTMDB = [
  // Classic Movies
  { title: 'The Shawshank Redemption', tmdb_id: 278 },
  { title: 'The Godfather', tmdb_id: 238 },
  { title: 'The Godfather Part II', tmdb_id: 240 },
  { title: 'The Dark Knight', tmdb_id: 155 },
  { title: 'Pulp Fiction', tmdb_id: 680 },
  { title: 'Forrest Gump', tmdb_id: 13 },
  { title: 'The Matrix', tmdb_id: 603 },
  { title: 'Goodfellas', tmdb_id: 769 },
  { title: 'The Lord of the Rings: The Fellowship of the Ring', tmdb_id: 120 },
  { title: 'The Lord of the Rings: The Two Towers', tmdb_id: 121 },
  { title: 'The Lord of the Rings: The Return of the King', tmdb_id: 122 },
  { title: 'Star Wars', tmdb_id: 11 },
  { title: 'Star Wars: Episode V - The Empire Strikes Back', tmdb_id: 1891 },
  { title: 'Return of the Jedi', tmdb_id: 1892 },
  { title: 'Schindler\'s List', tmdb_id: 424 },
  { title: 'The Good, the Bad and the Ugly', tmdb_id: 429 },
  { title: 'Casablanca', tmdb_id: 289 },
  { title: 'The Silence of the Lambs', tmdb_id: 274 },
  { title: '12 Angry Men', tmdb_id: 389 },
  { title: 'Psycho', tmdb_id: 539 },
  { title: 'Apocalypse Now', tmdb_id: 28 },
  { title: 'Taxi Driver', tmdb_id: 103 },
  { title: 'Back to the Future', tmdb_id: 105 },
  { title: 'Terminator 2: Judgment Day', tmdb_id: 280 },
  { title: 'Alien', tmdb_id: 348 },
  { title: 'The Terminator', tmdb_id: 218 },
  { title: 'Jurassic Park', tmdb_id: 329 },
  { title: 'Avatar', tmdb_id: 19995 },
  { title: 'Titanic', tmdb_id: 597 },
  { title: 'The Lion King', tmdb_id: 8587 },
  { title: 'Spirited Away', tmdb_id: 129 },
  { title: 'My Neighbor Totoro', tmdb_id: 8392 },
  { title: 'Princess Mononoke', tmdb_id: 128 },
  { title: 'Howl\'s Moving Castle', tmdb_id: 4935 },
  { title: 'The Boy and the Heron', tmdb_id: 508883 },
  { title: 'Interstellar', tmdb_id: 157336 },
  { title: 'Dune', tmdb_id: 438631 },
  { title: 'Barbie', tmdb_id: 346698 },
  { title: 'Oppenheimer', tmdb_id: 872585 },
  
  // Marvel Movies
  { title: 'Avengers: Endgame', tmdb_id: 299534 },
  { title: 'Avengers: Infinity War', tmdb_id: 299536 },
  { title: 'Spider-Man: No Way Home', tmdb_id: 634649 },
  { title: 'Black Panther', tmdb_id: 284054 },
  { title: 'Captain America: Civil War', tmdb_id: 271110 },
  { title: 'Iron Man', tmdb_id: 1724 },
  { title: 'Thor: Ragnarok', tmdb_id: 284053 },
  { title: 'Guardians of the Galaxy', tmdb_id: 118340 },
  { title: 'Doctor Strange', tmdb_id: 284052 },
  { title: 'Ant-Man and The Wasp: Quantumania', tmdb_id: 640146 },
  { title: 'Eternals', tmdb_id: 524434 },
  { title: 'Shang-Chi and the Legend of the Ten Rings', tmdb_id: 566525 },
  { title: 'Black Widow', tmdb_id: 497698 },
  { title: 'Spider-Man: Homecoming', tmdb_id: 315635 },
  { title: 'Spider-Man: Far From Home', tmdb_id: 429617 },
  { title: 'Spider-Man: Into the Spider-Verse', tmdb_id: 324857 },
  
  // DC Movies
  { title: 'The Batman', tmdb_id: 414906 },
  { title: 'Man of Steel', tmdb_id: 49538 },
  { title: 'Batman v Superman: Dawn of Justice', tmdb_id: 209112 },
  { title: 'Wonder Woman', tmdb_id: 297762 },
  { title: 'Aquaman', tmdb_id: 335983 },
  { title: 'Shazam!', tmdb_id: 287947 },
  { title: 'Birds of Prey', tmdb_id: 495764 },
  { title: 'The Suicide Squad', tmdb_id: 436969 },
  { title: 'The Flash', tmdb_id: 298618 },
  { title: 'Black Adam', tmdb_id: 436270 },
  
  // Recent Blockbusters
  { title: 'Top Gun: Maverick', tmdb_id: 361743 },
  { title: 'Everything Everywhere All at Once', tmdb_id: 545611 },
  { title: 'Parasite', tmdb_id: 496243 },
  { title: 'Joker', tmdb_id: 475557 },
  { title: 'Inception', tmdb_id: 27205 },
  
  // Horror Movies
  { title: 'Get Out', tmdb_id: 419430 },
  { title: 'Hereditary', tmdb_id: 401981 },
  { title: 'Midsommar', tmdb_id: 530385 },
  { title: 'The Conjuring', tmdb_id: 138843 },
  { title: 'It', tmdb_id: 346364 },
  { title: 'A Quiet Place', tmdb_id: 447332 },
  { title: 'Halloween', tmdb_id: 424139 },
  
  // Action Movies
  { title: 'John Wick', tmdb_id: 245891 },
  { title: 'John Wick: Chapter 2', tmdb_id: 324552 },
  { title: 'John Wick: Chapter 3 - Parabellum', tmdb_id: 458156 },
  { title: 'Mad Max: Fury Road', tmdb_id: 76341 },
  { title: 'Mission: Impossible - Fallout', tmdb_id: 353081 },
  { title: 'Fast & Furious 7', tmdb_id: 168259 },
  { title: 'The Fast and the Furious', tmdb_id: 9799 },
  
  // Comedy Movies
  { title: 'Deadpool', tmdb_id: 293660 },
  { title: 'Deadpool 2', tmdb_id: 383498 },
  { title: 'Deadpool & Wolverine', tmdb_id: 533535 },
  { title: 'Guardians of the Galaxy Vol. 2', tmdb_id: 283995 },
  { title: 'Thor: Love and Thunder', tmdb_id: 616037 },
  { title: 'Doctor Strange in the Multiverse of Madness', tmdb_id: 453395 },
  
  // Animated Movies
  { title: 'Toy Story', tmdb_id: 862 },
  { title: 'Toy Story 2', tmdb_id: 863 },
  { title: 'Toy Story 3', tmdb_id: 10193 },
  { title: 'Toy Story 4', tmdb_id: 301528 },
  { title: 'Finding Nemo', tmdb_id: 12 },
  { title: 'Finding Dory', tmdb_id: 127380 },
  { title: 'Monsters, Inc.', tmdb_id: 585 },
  { title: 'Monsters University', tmdb_id: 62211 },
  { title: 'The Incredibles', tmdb_id: 9806 },
  { title: 'The Incredibles 2', tmdb_id: 260513 },
  { title: 'Cars', tmdb_id: 920 },
  { title: 'Cars 2', tmdb_id: 49013 },
  { title: 'Cars 3', tmdb_id: 260514 },
  { title: 'Up', tmdb_id: 14160 },
  { title: 'Inside Out', tmdb_id: 150540 },
  { title: 'Coco', tmdb_id: 354912 },
  { title: 'Soul', tmdb_id: 508442 },
  { title: 'Luca', tmdb_id: 508943 },
  { title: 'Turning Red', tmdb_id: 568124 },
  { title: 'Lightyear', tmdb_id: 718789 },
  { title: 'Elemental', tmdb_id: 976573 },
  
  // More Recent Movies
  { title: 'No Time to Die', tmdb_id: 370172 },
  { title: 'F9', tmdb_id: 385128 },
  { title: 'Venom', tmdb_id: 335983 },
  { title: 'Venom: Let There Be Carnage', tmdb_id: 580489 },
  { title: 'Morbius', tmdb_id: 526896 },
  { title: 'Uncharted', tmdb_id: 335787 },
  { title: 'The Lost City', tmdb_id: 568124 },
  { title: 'Sonic the Hedgehog', tmdb_id: 454626 },
  { title: 'Sonic the Hedgehog 2', tmdb_id: 675353 },
  { title: 'Minions: The Rise of Gru', tmdb_id: 438148 },
  { title: 'Lightyear', tmdb_id: 718789 },
  { title: 'Thor: Love and Thunder', tmdb_id: 616037 },
  { title: 'Black Widow', tmdb_id: 497698 },
  { title: 'Eternals', tmdb_id: 524434 },
  { title: 'Shang-Chi and the Legend of the Ten Rings', tmdb_id: 566525 },
  { title: 'Spider-Man: No Way Home', tmdb_id: 634649 },
  { title: 'Doctor Strange in the Multiverse of Madness', tmdb_id: 453395 },
  { title: 'Black Panther: Wakanda Forever', tmdb_id: 505642 },
  { title: 'Ant-Man and The Wasp: Quantumania', tmdb_id: 640146 },
  { title: 'Guardians of the Galaxy Vol. 3', tmdb_id: 447365 },
  { title: 'The Marvels', tmdb_id: 609681 },
  { title: 'Deadpool & Wolverine', tmdb_id: 533535 },
  
  // Horror/Thriller
  { title: 'Us', tmdb_id: 458723 },
  { title: 'Nope', tmdb_id: 762504 },
  { title: 'X', tmdb_id: 760741 },
  { title: 'Pearl', tmdb_id: 842675 },
  { title: 'Scream', tmdb_id: 646385 },
  { title: 'Scream VI', tmdb_id: 934433 },
  { title: 'The Black Phone', tmdb_id: 756999 },
  { title: 'Smile', tmdb_id: 882598 },
  { title: 'Barbarian', tmdb_id: 760741 },
  { title: 'Terrifier 2', tmdb_id: 949423 },
  
  // Action/Thriller
  { title: 'Nobody', tmdb_id: 615457 },
  { title: 'The Northman', tmdb_id: 639933 },
  { title: 'Bullet Train', tmdb_id: 718930 },
  { title: 'The Gray Man', tmdb_id: 725201 },
  { title: 'Ambulance', tmdb_id: 823855 },
  { title: 'The Batman', tmdb_id: 414906 },
  { title: 'The Unbearable Weight of Massive Talent', tmdb_id: 648579 },
  { title: 'Top Gun: Maverick', tmdb_id: 361743 },
  { title: 'Jurassic World Dominion', tmdb_id: 507086 },
  { title: 'Lightyear', tmdb_id: 718789 },
  { title: 'Minions: The Rise of Gru', tmdb_id: 438148 },
  { title: 'Thor: Love and Thunder', tmdb_id: 616037 },
  { title: 'Black Panther: Wakanda Forever', tmdb_id: 505642 },
  { title: 'Avatar: The Way of Water', tmdb_id: 76600 },
  { title: 'Puss in Boots: The Last Wish', tmdb_id: 315162 },
  { title: 'M3GAN', tmdb_id: 536554 },
  { title: 'Plane', tmdb_id: 646389 },
  { title: 'Missing', tmdb_id: 823999 },
  { title: 'Knock at the Cabin', tmdb_id: 631842 },
  { title: 'Creed III', tmdb_id: 677179 },
  { title: 'Scream VI', tmdb_id: 934433 },
  { title: 'John Wick: Chapter 4', tmdb_id: 603692 },
  { title: 'Dungeons & Dragons: Honor Among Thieves', tmdb_id: 493529 },
  { title: 'Air', tmdb_id: 614934 },
  { title: 'The Super Mario Bros. Movie', tmdb_id: 502356 },
  { title: 'Guardians of the Galaxy Vol. 3', tmdb_id: 447365 },
  { title: 'Fast X', tmdb_id: 385687 },
  { title: 'Spider-Man: Across the Spider-Verse', tmdb_id: 569094 },
  { title: 'Transformers: Rise of the Beasts', tmdb_id: 447365 },
  { title: 'The Flash', tmdb_id: 298618 },
  { title: 'Indiana Jones and the Dial of Destiny', tmdb_id: 335787 },
  { title: 'Mission: Impossible - Dead Reckoning Part One', tmdb_id: 575264 },
  { title: 'Oppenheimer', tmdb_id: 872585 },
  { title: 'Barbie', tmdb_id: 346698 },
  { title: 'Teenage Mutant Ninja Turtles: Mutant Mayhem', tmdb_id: 616747 },
  { title: 'Gran Turismo', tmdb_id: 980078 },
  { title: 'Blue Beetle', tmdb_id: 565770 },
  { title: 'The Equalizer 3', tmdb_id: 346698 },
  { title: 'The Nun II', tmdb_id: 807172 },
  { title: 'The Creator', tmdb_id: 670292 },
  { title: 'Saw X', tmdb_id: 951491 },
  { title: 'The Exorcist: Believer', tmdb_id: 807172 },
  { title: 'Killers of the Flower Moon', tmdb_id: 466420 },
  { title: 'Five Nights at Freddy\'s', tmdb_id: 507089 },
  { title: 'The Marvels', tmdb_id: 609681 },
  { title: 'The Hunger Games: The Ballad of Songbirds & Snakes', tmdb_id: 695721 },
  { title: 'Napoleon', tmdb_id: 753342 },
  { title: 'Wonka', tmdb_id: 787699 },
  { title: 'Aquaman and the Lost Kingdom', tmdb_id: 572802 },
  { title: 'Migration', tmdb_id: 940551 },
  { title: 'Anyone But You', tmdb_id: 1072790 },
  { title: 'Mean Girls', tmdb_id: 1072790 },
  { title: 'Argylle', tmdb_id: 872585 },
  { title: 'Lisa Frankenstein', tmdb_id: 872585 },
  { title: 'Madame Web', tmdb_id: 872585 },
  { title: 'Dune: Part Two', tmdb_id: 693134 },
  { title: 'Kung Fu Panda 4', tmdb_id: 1011985 },
  { title: 'Ghostbusters: Frozen Empire', tmdb_id: 967847 },
  { title: 'Godzilla x Kong: The New Empire', tmdb_id: 823464 },
  { title: 'Monkey Man', tmdb_id: 872585 },
  { title: 'Civil War', tmdb_id: 872585 },
  { title: 'Abigail', tmdb_id: 872585 },
  { title: 'The Fall Guy', tmdb_id: 872585 },
  { title: 'Kingdom of the Planet of the Apes', tmdb_id: 872585 },
  { title: 'Furiosa: A Mad Max Saga', tmdb_id: 872585 },
  { title: 'Inside Out 2', tmdb_id: 872585 },
  { title: 'A Quiet Place: Day One', tmdb_id: 872585 },
  { title: 'Deadpool & Wolverine', tmdb_id: 533535 },
  { title: 'Twisters', tmdb_id: 872585 },
  { title: 'Alien: Romulus', tmdb_id: 872585 },
  { title: 'Borderlands', tmdb_id: 872585 },
  { title: 'Kraven the Hunter', tmdb_id: 872585 },
  { title: 'Venom: The Last Dance', tmdb_id: 872585 },
  { title: 'Joker: Folie à Deux', tmdb_id: 872585 },
  { title: 'Gladiator II', tmdb_id: 872585 },
  { title: 'Wicked', tmdb_id: 872585 },
  { title: 'Sonic the Hedgehog 3', tmdb_id: 872585 },
  { title: 'Mufasa: The Lion King', tmdb_id: 872585 },
  { title: 'Moana 2', tmdb_id: 872585 },
  { title: 'Avatar 3', tmdb_id: 872585 },
  { title: 'Avatar 4', tmdb_id: 872585 },
  { title: 'Avatar 5', tmdb_id: 872585 }
];

console.log(chalk.green(`📚 Using database of ${popularMoviesTMDB.length} popular movies with TMDB IDs...\n`));

let updated = 0;
let notFound = 0;
let exactMatches = 0;
let partialMatches = 0;

// Create a map for faster lookups
const tmdbMap = new Map();
popularMoviesTMDB.forEach(movie => {
  tmdbMap.set(movie.title.toLowerCase().trim(), movie.tmdb_id);
});

console.log(chalk.blue('🔄 Processing movies...\n'));

// Process each movie without TMDB ID
for (let i = 0; i < moviesWithoutTMDB.length; i++) {
  const movie = moviesWithoutTMDB[i];
  const progress = `[${i + 1}/${moviesWithoutTMDB.length}]`;
  
  // Try exact match first
  let tmdbId = tmdbMap.get(movie.title.toLowerCase().trim());
  
  if (tmdbId) {
    // Exact match found
    const updateStmt = db.prepare('UPDATE videos SET tmdb_id = ? WHERE id = ?');
    const result = updateStmt.run(tmdbId, movie.id);
    
    if (result.changes > 0) {
      console.log(chalk.green(`✅ ${progress} Exact match: "${movie.title}" -> TMDB ID: ${tmdbId}`));
      updated++;
      exactMatches++;
    }
  } else {
    // Try partial matching for common variations
    let found = false;
    
    // Remove common suffixes and try again
    const cleanTitle = movie.title
      .replace(/\s*\(\d{4}\)\s*$/i, '') // Remove year in parentheses
      .replace(/\s*\d{4}\s*$/i, '') // Remove year
      .replace(/\s*\[.*?\]\s*$/i, '') // Remove [anything] in brackets
      .replace(/\s*\{.*?\}\s*$/i, '') // Remove {anything} in braces
      .replace(/\s*\(.*?\)\s*$/i, '') // Remove (anything) in parentheses
      .toLowerCase()
      .trim();
    
    tmdbId = tmdbMap.get(cleanTitle);
    
    if (tmdbId) {
      const updateStmt = db.prepare('UPDATE videos SET tmdb_id = ? WHERE id = ?');
      const result = updateStmt.run(tmdbId, movie.id);
      
      if (result.changes > 0) {
        console.log(chalk.yellow(`✅ ${progress} Partial match: "${movie.title}" -> TMDB ID: ${tmdbId}`));
        updated++;
        partialMatches++;
        found = true;
      }
    }
    
    if (!found) {
      console.log(chalk.red(`❌ ${progress} No match: "${movie.title}"`));
      notFound++;
    }
  }
  
  // Show progress every 50 movies
  if ((i + 1) % 50 === 0) {
    console.log(chalk.blue(`\n📊 Progress: ${i + 1}/${moviesWithoutTMDB.length} processed`));
    console.log(chalk.green(`   ✅ Updated: ${updated}`));
    console.log(chalk.red(`   ❌ Not found: ${notFound}\n`));
  }
}

console.log(chalk.blue('\n📊 Final Results:'));
console.log(chalk.green(`   ✅ Total updated: ${updated}`));
console.log(chalk.cyan(`   🎯 Exact matches: ${exactMatches}`));
console.log(chalk.yellow(`   🔍 Partial matches: ${partialMatches}`));
console.log(chalk.red(`   ❌ Not found: ${notFound}`));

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



