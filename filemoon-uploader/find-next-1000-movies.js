import axios from 'axios';

const TMDB_API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579'; // Your TMDB API key
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const OUR_API_URL = 'http://localhost:3001';

// Get current movies from our API
async function getCurrentMovies() {
  try {
    console.log('🔍 Fetching current movies from our API...');
    const response = await axios.get(`${OUR_API_URL}/api/movies`);
    
    if (response.data && response.data.movies) {
      const currentMovies = response.data.movies;
      console.log(`📊 Current movies in system: ${currentMovies.length}`);
      
      // Extract TMDB IDs
      const currentTmdbIds = new Set(
        currentMovies
          .filter(movie => movie.tmdb_id)
          .map(movie => movie.tmdb_id)
      );
      
      console.log(`📋 Movies with TMDB IDs: ${currentTmdbIds.size}`);
      return currentTmdbIds;
    } else {
      console.log('❌ No movies found in API response');
      return new Set();
    }
  } catch (error) {
    console.error('❌ Error fetching current movies:', error.message);
    return new Set();
  }
}

// Get popular movies from TMDB
async function getPopularMovies(page = 1) {
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/movie/popular`, {
      params: {
        api_key: TMDB_API_KEY,
        page: page,
        language: 'en-US'
      }
    });
    
    return response.data.results;
  } catch (error) {
    console.error(`❌ Error fetching TMDB page ${page}:`, error.message);
    return [];
  }
}

// Get top rated movies from TMDB
async function getTopRatedMovies(page = 1) {
  try {
    const response = await axios.get(`${TMDB_BASE_URL}/movie/top_rated`, {
      params: {
        api_key: TMDB_API_KEY,
        page: page,
        language: 'en-US'
      }
    });
    
    return response.data.results;
  } catch (error) {
    console.error(`❌ Error fetching TMDB top rated page ${page}:`, error.message);
    return [];
  }
}

// Main function
async function findNext1000Movies() {
  console.log('🎬 Finding next 1000 popular movies not in our system...\n');
  
  // Get current movies
  const currentTmdbIds = await getCurrentMovies();
  
  if (currentTmdbIds.size === 0) {
    console.log('⚠️  No current movies found, proceeding with TMDB search...');
  }
  
  console.log('\n🔍 Fetching popular movies from TMDB...');
  
  const newMovies = [];
  const maxPages = 50; // TMDB allows up to 1000 results (50 pages * 20 movies)
  
  // Fetch from both popular and top rated
  for (let page = 1; page <= maxPages && newMovies.length < 1000; page++) {
    console.log(`📄 Fetching page ${page}...`);
    
    try {
      // Get popular movies
      const popularMovies = await getPopularMovies(page);
      
      // Get top rated movies (alternate pages)
      let topRatedMovies = [];
      if (page <= 25) { // Top rated has fewer pages
        topRatedMovies = await getTopRatedMovies(page);
      }
      
      // Combine and filter
      const allMovies = [...popularMovies, ...topRatedMovies];
      
      for (const movie of allMovies) {
        if (newMovies.length >= 1000) break;
        
        // Skip if we already have this movie
        if (currentTmdbIds.has(movie.id)) {
          continue;
        }
        
        // Skip if already in our new movies list
        if (newMovies.some(m => m.id === movie.id)) {
          continue;
        }
        
        // Add to new movies
        newMovies.push({
          id: movie.id,
          title: movie.title,
          release_date: movie.release_date,
          vote_average: movie.vote_average,
          vote_count: movie.vote_count,
          popularity: movie.popularity,
          overview: movie.overview,
          poster_path: movie.poster_path
        });
      }
      
      console.log(`   Found ${newMovies.length} new movies so far...`);
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
      
    } catch (error) {
      console.error(`❌ Error on page ${page}:`, error.message);
      break;
    }
  }
  
  // Sort by popularity and vote average
  newMovies.sort((a, b) => {
    // First by vote count (more votes = more reliable rating)
    const voteDiff = b.vote_count - a.vote_count;
    if (Math.abs(voteDiff) > 1000) return voteDiff;
    
    // Then by vote average
    return b.vote_average - a.vote_average;
  });
  
  console.log(`\n✅ Found ${newMovies.length} new movies to add!`);
  console.log('\n📋 Top 20 movies to add:');
  
  newMovies.slice(0, 20).forEach((movie, index) => {
    const year = movie.release_date ? movie.release_date.substring(0, 4) : 'Unknown';
    console.log(`${index + 1}. ${movie.title} (${year}) - Rating: ${movie.vote_average}/10 (${movie.vote_count} votes)`);
  });
  
  // Save to file for reference
  const fs = await import('fs');
  const outputData = {
    total_found: newMovies.length,
    current_movies_count: currentTmdbIds.size,
    movies: newMovies
  };
  
  fs.writeFileSync('next-1000-movies.json', JSON.stringify(outputData, null, 2));
  console.log('\n💾 Saved results to next-1000-movies.json');
  
  return newMovies;
}

// Run the script
findNext1000Movies().catch(console.error);
