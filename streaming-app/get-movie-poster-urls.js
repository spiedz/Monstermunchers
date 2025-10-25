/**
 * Helper script to get TMDB poster URLs for movies
 * Usage: node get-movie-poster-urls.js "Movie Title" "Year"
 */

// * Use Node's built-in fetch (Node 18+)
const fetch = globalThis.fetch;
require('dotenv').config();

const TMDB_API_KEY = process.env.REACT_APP_TMDB_API_KEY || '15d2ea6d0dc1d476efbca3eba2b9bbfb';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// List of movies to search for
const movies = [
  { title: "The Holdovers", year: "2023" },
  { title: "All of Us Strangers", year: "2023" },
  { title: "Menus-Plaisirs – Les Troisgros", year: "2023" },
  { title: "The Teachers' Lounge", year: "2023" },
  { title: "Evil Does Not Exist", year: "2023" },
  { title: "Fallen Leaves", year: "2023" },
  { title: "Perfect Days", year: "2023" },
  { title: "La Chimera", year: "2023" },
  { title: "The Taste of Things", year: "2023" },
  { title: "Io Capitano", year: "2023" },
  { title: "The Boy and the Heron", year: "2023" },
  { title: "How to Have Sex", year: "2023" },
  { title: "The Monk and the Gun", year: "2023" },
  { title: "Anatomy of a Fall", year: "2023" },
  { title: "Thanksgiving", year: "2023" }
];

async function searchMovie(title, year) {
  try {
    const searchUrl = `${TMDB_BASE_URL}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(title)}&year=${year}`;
    const response = await fetch(searchUrl);
    const data = await response.json();

    if (data.results && data.results.length > 0) {
      const movie = data.results[0];
      const posterUrl = movie.poster_path 
        ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
        : 'No poster found';
      
      return {
        title: movie.title,
        year: movie.release_date?.split('-')[0],
        posterUrl: posterUrl,
        markdown: `![${movie.title} (${movie.release_date?.split('-')[0]})](${posterUrl})`
      };
    }
    
    return { title, year, posterUrl: 'Not found', markdown: '' };
  } catch (error) {
    console.error(`Error fetching ${title}:`, error.message);
    return { title, year, posterUrl: 'Error', markdown: '' };
  }
}

async function getAllPosters() {
  console.log('🎬 Fetching movie posters from TMDB...\n');
  
  const results = [];
  
  for (const movie of movies) {
    const result = await searchMovie(movie.title, movie.year);
    results.push(result);
    
    console.log(`✅ ${result.title} (${result.year})`);
    console.log(`   URL: ${result.posterUrl}`);
    console.log(`   Markdown: ${result.markdown}\n`);
    
    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  
  console.log('\n📋 Copy-paste markdown for your blog post:\n');
  console.log('---\n');
  
  results.forEach((result, index) => {
    if (result.markdown) {
      console.log(`## ${index + 1}. ${result.title} (${result.year})`);
      console.log(result.markdown);
      console.log('');
    }
  });
}

// Run if called directly (not from command line args)
if (process.argv.length > 2) {
  const title = process.argv[2];
  const year = process.argv[3] || new Date().getFullYear().toString();
  
  searchMovie(title, year).then(result => {
    console.log(`\n🎬 ${result.title} (${result.year})`);
    console.log(`URL: ${result.posterUrl}`);
    console.log(`\nMarkdown:\n${result.markdown}`);
  });
} else {
  getAllPosters();
}

