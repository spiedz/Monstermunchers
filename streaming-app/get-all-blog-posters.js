const TMDB_API_KEY = '096681650fd706b7cf997043cdeba964';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// All movies from the 5 blog posts
const movies = {
  'mind-bending-sci-fi': [
    { title: 'Primer', year: 2004, id: 'tt0390384' },
    { title: 'Interstellar', year: 2014, id: 'tt0816692' },
    { title: 'Arrival', year: 2016, id: 'tt2543164' },
    { title: 'The Prestige', year: 2006, id: 'tt0482571' },
    { title: 'Predestination', year: 2014, id: 'tt2397535' },
    { title: '12 Monkeys', year: 1995, id: 'tt0114746' },
    { title: 'Eternal Sunshine of the Spotless Mind', year: 2004, id: 'tt0338013' },
    { title: 'Annihilation', year: 2018, id: 'tt2798920' },
    { title: '2001: A Space Odyssey', year: 1968, id: 'tt0062622' },
    { title: 'Coherence', year: 2013, id: 'tt2866360' }
  ],
  'psychological-thrillers': [
    { title: 'Shutter Island', year: 2010, id: 'tt1130884' },
    { title: 'Fight Club', year: 1999, id: 'tt0137523' },
    { title: 'Gone Girl', year: 2014, id: 'tt2267998' },
    { title: 'Black Swan', year: 2010, id: 'tt1375666' },
    { title: 'Se7en', year: 1995, id: 'tt0114369' },
    { title: 'Oldboy', year: 2003, id: 'tt0364569' },
    { title: 'Memento', year: 2000, id: 'tt0209144' },
    { title: 'The Silence of the Lambs', year: 1991, id: 'tt0102926' },
    { title: 'Prisoners', year: 2013, id: 'tt1392214' },
    { title: 'The Machinist', year: 2004, id: 'tt0361862' },
    { title: 'The Sixth Sense', year: 1999, id: 'tt0167404' },
    { title: 'Nocturnal Animals', year: 2016, id: 'tt4550098' }
  ],
  'coming-of-age': [
    { title: 'Stand By Me', year: 1986, id: 'tt0092005' },
    { title: 'Lady Bird', year: 2017, id: 'tt4925292' },
    { title: 'The Perks of Being a Wallflower', year: 2012, id: 'tt1659337' },
    { title: 'Moonlight', year: 2016, id: 'tt4975722' },
    { title: 'Boyhood', year: 2014, id: 'tt1065073' },
    { title: 'Call Me By Your Name', year: 2017, id: 'tt5726616' },
    { title: 'The 400 Blows', year: 1959, id: 'tt0053198' },
    { title: 'Dead Poets Society', year: 1989, id: 'tt0097165' },
    { title: 'Eighth Grade', year: 2018, id: 'tt7014006' },
    { title: 'Aftersun', year: 2022, id: 'tt11394272' },
    { title: 'American Graffiti', year: 1973, id: 'tt0069704' },
    { title: 'Almost Famous', year: 2000, id: 'tt0181875' },
    { title: 'The Spectacular Now', year: 2013, id: 'tt1714206' },
    { title: 'Moonrise Kingdom', year: 2012, id: 'tt1748122' },
    { title: 'E.T. the Extra-Terrestrial', year: 1982, id: 'tt0083866' },
    { title: 'Cinema Paradiso', year: 1988, id: 'tt0095765' },
    { title: 'Me and Earl and the Dying Girl', year: 2015, id: 'tt2582496' },
    { title: 'Sing Street', year: 2016, id: 'tt3544112' },
    { title: 'The Edge of Seventeen', year: 2016, id: 'tt1878870' },
    { title: 'Booksmart', year: 2019, id: 'tt1489887' }
  ],
  'horror': [
    { title: 'Hereditary', year: 2018, id: 'tt7784604' },
    { title: 'The Shining', year: 1980, id: 'tt0081505' },
    { title: 'The Conjuring', year: 2013, id: 'tt1457767' },
    { title: 'The Ring', year: 2002, id: 'tt0298130' },
    { title: 'Poltergeist', year: 1982, id: 'tt0084516' },
    { title: 'Halloween', year: 1978, id: 'tt0077651' },
    { title: 'Scream', year: 1996, id: 'tt0117571' },
    { title: 'The Texas Chain Saw Massacre', year: 1974, id: 'tt0072271' },
    { title: 'A Quiet Place', year: 2018, id: 'tt6644200' },
    { title: 'The Thing', year: 1982, id: 'tt0084787' },
    { title: 'Alien', year: 1979, id: 'tt0078748' },
    { title: 'The Witch', year: 2015, id: 'tt4263482' },
    { title: 'Midsommar', year: 2019, id: 'tt8772262' },
    { title: 'The Lighthouse', year: 2019, id: 'tt7984734' }
  ],
  'trilogies': [
    { title: 'The Lord of the Rings: The Return of the King', year: 2003, id: 'tt0167260' },
    { title: 'The Dark Knight', year: 2008, id: 'tt0468569' },
    { title: 'Before Sunset', year: 2004, id: 'tt0381681' },
    { title: 'Mad Max: Fury Road', year: 2015, id: 'tt1392190' },
    { title: 'The Matrix', year: 1999, id: 'tt0133093' },
    { title: 'The Godfather', year: 1972, id: 'tt0068646' },
    { title: 'Dawn of the Planet of the Apes', year: 2014, id: 'tt2103281' },
    { title: 'Spider-Man', year: 2002, id: 'tt0145487' },
    { title: 'Evil Dead 2', year: 1987, id: 'tt0092991' },
    { title: 'Shaun of the Dead', year: 2004, id: 'tt0365748' }
  ]
};

async function getPosterUrl(imdbId, title, year) {
  try {
    // Search by title and year
    const searchUrl = `${TMDB_BASE_URL}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(title)}&year=${year}`;
    
    const response = await fetch(searchUrl);
    if (!response.ok) {
      console.log(`❌ Failed to search: ${title} (${year})`);
      return null;
    }
    
    const data = await response.json();
    if (data.results && data.results.length > 0) {
      const movie = data.results[0]; // Get first result
      if (movie.poster_path) {
        const posterUrl = `https://image.tmdb.org/t/p/w500${movie.poster_path}`;
        return posterUrl;
      }
    }
    
    return null;
  } catch (error) {
    console.error(`❌ Error fetching ${title}:`, error.message);
    return null;
  }
}

async function getAllPosters() {
  console.log('🎬 Fetching poster URLs from TMDB...\n');
  
  for (const [category, movieList] of Object.entries(movies)) {
    console.log(`\n📂 ${category.toUpperCase().replace(/-/g, ' ')}`);
    console.log('='.repeat(60));
    
    for (const movie of movieList) {
      const posterUrl = await getPosterUrl(movie.id, movie.title, movie.year);
      if (posterUrl) {
        console.log(`✅ ${movie.title} (${movie.year})`);
        console.log(`   ${posterUrl}`);
      } else {
        console.log(`❌ ${movie.title} (${movie.year}) - No poster found`);
      }
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 250));
    }
  }
}

getAllPosters().then(() => {
  console.log('\n\n✅ Done! Copy the URLs above and update the blog posts.');
});

