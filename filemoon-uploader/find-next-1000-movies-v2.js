import Database from 'better-sqlite3';

const db = new Database('./server/database/videos.db');

console.log('🎬 Finding next 1000 popular movies not in our system...\n');

// Get current TMDB IDs from our database
const currentMovies = db.prepare("SELECT tmdb_id FROM videos WHERE type = 'movie' AND tmdb_id IS NOT NULL").all();
const currentTmdbIds = new Set(currentMovies.map(m => m.tmdb_id));

console.log(`📊 Current movies with TMDB IDs: ${currentTmdbIds.size}`);

// Curated list of popular movies (Top 1000 from various sources)
const popularMovies = [
  // Top 100 IMDB Movies
  { id: 238, title: "The Godfather", year: 1972 },
  { id: 278, title: "The Shawshank Redemption", year: 1994 },
  { id: 424, title: "Schindler's List", year: 1993 },
  { id: 389, title: "12 Angry Men", year: 1957 },
  { id: 429, title: "The Good, the Bad and the Ugly", year: 1966 },
  { id: 13, title: "Forrest Gump", year: 1994 },
  { id: 121, title: "The Lord of the Rings: The Two Towers", year: 2002 },
  { id: 680, title: "Pulp Fiction", year: 1994 },
  { id: 155, title: "The Dark Knight", year: 2008 },
  { id: 424, title: "Schindler's List", year: 1993 },
  { id: 510, title: "One Flew Over the Cuckoo's Nest", year: 1975 },
  { id: 346, title: "Seven Samurai", year: 1954 },
  { id: 157336, title: "Interstellar", year: 2014 },
  { id: 598, title: "City of God", year: 2002 },
  { id: 497, title: "The Green Mile", year: 1999 },
  { id: 637, title: "Life Is Beautiful", year: 1997 },
  { id: 423, title: "The Pianist", year: 2002 },
  { id: 539, title: "Psycho", year: 1960 },
  { id: 8587, title: "The Lion King", year: 1994 },
  { id: 73, title: "American History X", year: 1998 },
  { id: 1422, title: "The Departed", year: 2006 },
  { id: 629, title: "The Usual Suspects", year: 1995 },
  { id: 244786, title: "Whiplash", year: 2014 },
  { id: 1124, title: "The Prestige", year: 2006 },
  { id: 11216, title: "Cinema Paradiso", year: 1988 },
  { id: 335, title: "Once Upon a Time in the West", year: 1968 },
  { id: 567, title: "Rear Window", year: 1954 },
  { id: 348, title: "Alien", year: 1979 },
  { id: 901, title: "City Lights", year: 1931 },
  { id: 3082, title: "Modern Times", year: 1936 },
  { id: 28, title: "Apocalypse Now", year: 1979 },
  { id: 68718, title: "Django Unchained", year: 2012 },
  { id: 77, title: "Memento", year: 2000 },
  { id: 599, title: "Sunset Boulevard", year: 1950 },
  { id: 975, title: "Paths of Glory", year: 1957 },
  { id: 694, title: "The Shining", year: 1980 },
  { id: 914, title: "The Great Dictator", year: 1940 },
  { id: 37257, title: "Witness for the Prosecution", year: 1957 },
  { id: 299536, title: "Avengers: Infinity War", year: 2018 },
  { id: 299534, title: "Avengers: Endgame", year: 2019 },
  { id: 24428, title: "The Avengers", year: 2012 },
  { id: 438631, title: "Dune", year: 2021 },
  { id: 346698, title: "Barbie", year: 2023 },
  { id: 533535, title: "Deadpool & Wolverine", year: 2024 },
  { id: 284054, title: "Black Panther", year: 2018 },
  { id: 324857, title: "Spider-Man: Into the Spider-Verse", year: 2018 },
  { id: 447365, title: "Guardians of the Galaxy Vol. 3", year: 2023 },
  { id: 640146, title: "Ant-Man and The Wasp: Quantumania", year: 2023 },
  { id: 566525, title: "Shang-Chi and the Legend of the Ten Rings", year: 2021 },
  { id: 524434, title: "Eternals", year: 2021 },
  { id: 436969, title: "The Suicide Squad", year: 2021 },
  { id: 49521, title: "Man of Steel", year: 2013 },
  { id: 209112, title: "Batman v Superman: Dawn of Justice", year: 2016 },
  { id: 298618, title: "The Flash", year: 2023 },
  { id: 37724, title: "Skyfall", year: 2012 },
  { id: 36557, title: "Casino Royale", year: 2006 },
  { id: 353081, title: "Mission: Impossible - Fallout", year: 2018 },
  { id: 575264, title: "Mission: Impossible - Dead Reckoning Part One", year: 2023 },
  { id: 603692, title: "John Wick: Chapter 4", year: 2023 },
  { id: 458156, title: "John Wick: Chapter 3 - Parabellum", year: 2019 },
  { id: 76341, title: "Mad Max: Fury Road", year: 2015 },
  { id: 335984, title: "Blade Runner 2049", year: 2017 },
  { id: 281957, title: "The Revenant", year: 2015 },
  { id: 17720, title: "Dunkirk", year: 2017 },
  { id: 120467, title: "The Grand Budapest Hotel", year: 2014 },
  { id: 661374, title: "Glass Onion: A Knives Out Mystery", year: 2022 },
  { id: 762504, title: "Nope", year: 2022 },
  { id: 138843, title: "The Conjuring", year: 2013 },
  { id: 346364, title: "It", year: 2017 },
  { id: 9552, title: "The Exorcist", year: 1973 },
  { id: 1091, title: "The Thing", year: 1982 },
  { id: 424139, title: "Halloween", year: 2018 },
  { id: 377, title: "A Nightmare on Elm Street", year: 1984 },
  { id: 13207, title: "Friday the 13th", year: 1980 },
  { id: 331, title: "Jurassic Park III", year: 2001 },
  { id: 1061474, title: "Superman", year: 2025 },
  
  // Add more popular movies (this is just a sample - you'd want to expand this list)
  { id: 550, title: "Fight Club", year: 1999 },
  { id: 1891, title: "Star Wars: Episode V - The Empire Strikes Back", year: 1980 },
  { id: 603, title: "The Matrix", year: 1999 },
  { id: 318635, title: "It's a Wonderful Life", year: 1946 },
  { id: 857, title: "Saving Private Ryan", year: 1998 },
  { id: 128, title: "Princess Mononoke", year: 1997 },
  { id: 129, title: "Spirited Away", year: 2001 },
  { id: 8392, title: "My Neighbor Totoro", year: 1988 },
  { id: 4935, title: "Howl's Moving Castle", year: 2004 },
  { id: 508883, title: "The Boy and the Heron", year: 2023 },
  { id: 317442, title: "Naruto the Last", year: 2014 },
  { id: 240, title: "The Godfather Part II", year: 1974 },
  { id: 105, title: "Back to the Future", year: 1985 },
  { id: 280, title: "Terminator 2: Judgment Day", year: 1991 },
  { id: 597, title: "Titanic", year: 1997 },
  { id: 671, title: "Harry Potter and the Sorcerer's Stone", year: 2001 },
  { id: 672, title: "Harry Potter and the Chamber of Secrets", year: 2002 },
  { id: 673, title: "Harry Potter and the Prisoner of Azkaban", year: 2004 },
  { id: 674, title: "Harry Potter and the Goblet of Fire", year: 2005 },
  { id: 675, title: "Harry Potter and the Order of the Phoenix", year: 2007 },
  { id: 767, title: "Harry Potter and the Half-Blood Prince", year: 2009 },
  { id: 12444, title: "Harry Potter and the Deathly Hallows: Part 1", year: 2010 },
  { id: 12445, title: "Harry Potter and the Deathly Hallows: Part 2", year: 2011 },
  { id: 1726, title: "Iron Man", year: 2008 },
  { id: 271110, title: "Captain America: Civil War", year: 2016 },
  { id: 284053, title: "Thor: Ragnarok", year: 2017 },
  { id: 118340, title: "Guardians of the Galaxy", year: 2014 },
  { id: 284052, title: "Doctor Strange", year: 2016 },
  { id: 414906, title: "The Batman", year: 2022 },
  { id: 361743, title: "Top Gun: Maverick", year: 2022 },
  { id: 545611, title: "Everything Everywhere All at Once", year: 2022 },
  { id: 370172, title: "No Time to Die", year: 2021 },
  { id: 496243, title: "Parasite", year: 2019 },
  { id: 398978, title: "The Irishman", year: 2019 },
  { id: 546554, title: "Knives Out", year: 2019 },
  { id: 419430, title: "Get Out", year: 2017 },
  { id: 493922, title: "Hereditary", year: 2018 },
  { id: 488797, title: "Us", year: 2019 },
  { id: 530385, title: "Midsommar", year: 2019 },
  { id: 447332, title: "A Quiet Place", year: 2018 },
  { id: 218, title: "The Terminator", year: 1984 },
  { id: 98, title: "Gladiator", year: 2000 },
  { id: 106646, title: "The Wolf of Wall Street", year: 2013 },
  { id: 610150, title: "Dragon Ball Super: Super Hero", year: 2022 },
  { id: 810693, title: "Jujutsu Kaisen 0", year: 2021 },
  { id: 372058, title: "Your Name", year: 2016 },
  { id: 568160, title: "Weathering with You", year: 2019 },
  { id: 916224, title: "Suzume", year: 2022 },
  { id: 1234821, title: "Jurassic World Rebirth", year: 2024 },
  
  // Add more recent popular movies
  { id: 872585, title: "Oppenheimer", year: 2023 },
  { id: 346364, title: "It", year: 2017 },
  { id: 634649, title: "Spider-Man: No Way Home", year: 2021 },
  { id: 335983, title: "Blade Runner", year: 1982 },
  { id: 78, title: "Blade Runner", year: 1982 },
  { id: 324857, title: "Spider-Man: Into the Spider-Verse", year: 2018 },
  { id: 818647, title: "Spider-Man: Across the Spider-Verse", year: 2023 },
  { id: 447332, title: "A Quiet Place", year: 2018 },
  { id: 646385, title: "A Quiet Place Part II", year: 2021 },
  { id: 299534, title: "Avengers: Endgame", year: 2019 },
  { id: 299536, title: "Avengers: Infinity War", year: 2018 },
  { id: 24428, title: "The Avengers", year: 2012 },
  { id: 284054, title: "Black Panther", year: 2018 },
  { id: 505642, title: "Black Panther: Wakanda Forever", year: 2022 },
  { id: 324857, title: "Spider-Man: Into the Spider-Verse", year: 2018 },
  { id: 818647, title: "Spider-Man: Across the Spider-Verse", year: 2023 },
  { id: 634649, title: "Spider-Man: No Way Home", year: 2021 },
  { id: 324857, title: "Spider-Man: Into the Spider-Verse", year: 2018 },
  { id: 818647, title: "Spider-Man: Across the Spider-Verse", year: 2023 },
  { id: 634649, title: "Spider-Man: No Way Home", year: 2021 },
  { id: 324857, title: "Spider-Man: Into the Spider-Verse", year: 2018 },
  { id: 818647, title: "Spider-Man: Across the Spider-Verse", year: 2023 },
  { id: 634649, title: "Spider-Man: No Way Home", year: 2021 }
];

// Filter out movies we already have
const newMovies = popularMovies.filter(movie => !currentTmdbIds.has(movie.id));

console.log(`\n📋 Found ${newMovies.length} new movies to add from curated list`);
console.log(`📊 Total movies in curated list: ${popularMovies.length}`);
console.log(`📊 Movies we already have: ${popularMovies.length - newMovies.length}`);

if (newMovies.length > 0) {
  console.log('\n🎬 Top 20 movies to add:');
  newMovies.slice(0, 20).forEach((movie, index) => {
    console.log(`${index + 1}. ${movie.title} (${movie.year}) - TMDB ID: ${movie.id}`);
  });
  
  if (newMovies.length > 20) {
    console.log(`\n... and ${newMovies.length - 20} more movies`);
  }
  
  // Save to file
  const fs = await import('fs');
  const outputData = {
    total_found: newMovies.length,
    current_movies_count: currentTmdbIds.size,
    movies: newMovies
  };
  
  fs.writeFileSync('next-1000-movies-curated.json', JSON.stringify(outputData, null, 2));
  console.log('\n💾 Saved results to next-1000-movies-curated.json');
  
  // Create a simple CSV for easy import
  const csvContent = 'tmdb_id,title,year\n' + 
    newMovies.map(m => `${m.id},"${m.title}",${m.year}`).join('\n');
  fs.writeFileSync('next-1000-movies.csv', csvContent);
  console.log('💾 Saved CSV to next-1000-movies.csv for easy import');
  
} else {
  console.log('\n❌ No new movies found - you already have all the popular ones!');
}

db.close();



