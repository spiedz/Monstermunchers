// Service for fetching different categories of movies and TV shows
import { Movie } from '../types/Movie';
import { TVSeries } from '../types/Series';

interface CategoryData {
  trending: (Movie | TVSeries)[];
  top10Movies: Movie[];
  top10Shows: TVSeries[];
  actionMovies: Movie[];
  comedyMovies: Movie[];
  romanceMovies: Movie[];
  horrorMovies: Movie[];
  sciFiMovies: Movie[];
  dramaMovies: Movie[];
  thrillerMovies: Movie[];
}

class CategoryService {
  private cache: Map<string, any> = new Map();
  private cacheTimeout = 30 * 60 * 1000; // 30 minutes

  // Get trending content (popular movies and shows)
  async getTrendingContent(): Promise<(Movie | TVSeries)[]> {
    const cacheKey = 'trending';
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    try {
      const [moviesResponse, showsResponse] = await Promise.all([
        fetch('https://api.themoviedb.org/3/trending/movie/week?api_key=87c9faf23ab25ddb9721b7f23f0c2579&language=en-US'),
        fetch('https://api.themoviedb.org/3/trending/tv/week?api_key=87c9faf23ab25ddb9721b7f23f0c2579&language=en-US')
      ]);

      if (!moviesResponse.ok || !showsResponse.ok) {
        throw new Error(`API Error: ${moviesResponse.status} ${showsResponse.status}`);
      }

      const [moviesData, showsData] = await Promise.all([
        moviesResponse.json(),
        showsResponse.json()
      ]);

      console.log('🎬 CategoryService - Raw API data:', {
        moviesResults: moviesData.results?.length || 0,
        showsResults: showsData.results?.length || 0,
        moviesTotalPages: moviesData.total_pages,
        showsTotalPages: showsData.total_pages
      });

      const trendingMovies = this.processMovieResults(moviesData.results || []);
      const trendingShows = this.processTVResults(showsData.results || []);

      console.log('🎬 CategoryService - Processed results:', {
        moviesProcessed: trendingMovies.length,
        showsProcessed: trendingShows.length,
        sampleMovie: trendingMovies[0]?.title,
        sampleShow: trendingShows[0]?.title
      });

      const combined = [...trendingMovies, ...trendingShows]
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 20);

      console.log('🎬 CategoryService - Final combined data:', combined.length, 'items');
      this.setCachedData(cacheKey, combined);
      return combined;
    } catch (error) {
      console.error('❌ CategoryService - Error fetching trending content:', error);
      console.log('🎬 CategoryService - Using fallback trending data');
      const fallbackData = this.getFallbackTrendingContent();
      console.log('🎬 CategoryService - Fallback data loaded:', fallbackData.length, 'items');
      return fallbackData;
    }
  }

  // Get top 10 movies
  async getTop10Movies(): Promise<Movie[]> {
    const cacheKey = 'top10Movies';
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    try {
      const response = await fetch(
        'https://api.themoviedb.org/3/movie/top_rated?api_key=87c9faf23ab25ddb9721b7f23f0c2579&language=en-US&page=1'
      );

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      const movies = this.processMovieResults(data.results || []).slice(0, 10);

      console.log('🎬 CategoryService - Top 10 movies loaded:', movies.length, 'items');
      this.setCachedData(cacheKey, movies);
      return movies;
    } catch (error) {
      console.error('Error fetching top 10 movies:', error);
      // Return fallback data
      console.log('🎬 CategoryService - Using fallback top 10 movies');
      return this.getFallbackTop10Movies();
    }
  }

  // Get top 10 TV shows
  async getTop10Shows(): Promise<TVSeries[]> {
    const cacheKey = 'top10Shows';
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    try {
      const response = await fetch(
        'https://api.themoviedb.org/3/tv/top_rated?api_key=87c9faf23ab25ddb9721b7f23f0c2579&language=en-US&page=1'
      );

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      const shows = this.processTVResults(data.results || []).slice(0, 10);

      console.log('🎬 CategoryService - Top 10 shows loaded:', shows.length, 'items');
      this.setCachedData(cacheKey, shows);
      return shows;
    } catch (error) {
      console.error('Error fetching top 10 shows:', error);
      // Return fallback data
      console.log('🎬 CategoryService - Using fallback top 10 shows');
      return this.getFallbackTop10Shows();
    }
  }

  // Get movies by genre
  async getMoviesByGenre(genreId: number, genreName: string): Promise<Movie[]> {
    const cacheKey = `movies_${genreName}`;
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    try {
      const response = await fetch(
        `https://api.themoviedb.org/3/discover/movie?api_key=87c9faf23ab25ddb9721b7f23f0c2579&with_genres=${genreId}&language=en-US&page=1&sort_by=popularity.desc&vote_count.gte=100`
      );

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      const movies = this.processMovieResults(data.results || []).slice(0, 20);

      console.log(`🎬 CategoryService - ${genreName} movies loaded:`, movies.length, 'items');
      this.setCachedData(cacheKey, movies);
      return movies;
    } catch (error) {
      console.error(`Error fetching ${genreName} movies:`, error);
      // Return fallback data
      console.log(`🎬 CategoryService - Using fallback ${genreName} movies`);
      return this.getFallbackMoviesByGenre(genreName);
    }
  }


  // Process movie results
  private processMovieResults(results: any[]): Movie[] {
    return results.map(item => ({
      id: item.id.toString(),
      title: item.title,
      year: new Date(item.release_date).getFullYear() || 0,
      rating: item.vote_average || 0,
      genre: item.genre_ids ? item.genre_ids.join(', ') : 'N/A',
      poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : this.getDefaultPoster(),
      backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : this.getDefaultPoster(),
      plot: item.overview || 'No plot available',
      imdbId: item.id.toString(),
      tmdbId: item.id.toString(),
      type: 'movie' as const
    }));
  }

  // Process TV results
  private processTVResults(results: any[]): TVSeries[] {
    return results.map(item => ({
      id: item.id.toString(),
      title: item.name,
      year: new Date(item.first_air_date).getFullYear() || 0,
      rating: item.vote_average || 0,
      genre: item.genre_ids ? item.genre_ids.join(', ') : 'N/A',
      poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : this.getDefaultPoster(),
      backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : this.getDefaultPoster(),
      plot: item.overview || 'No plot available',
      imdbId: item.id.toString(),
      tmdbId: item.id.toString(),
      type: 'tv' as const,
      numberOfSeasons: item.number_of_seasons || 0,
      numberOfEpisodes: item.number_of_episodes || 0,
      firstAirDate: item.first_air_date,
      lastAirDate: item.last_air_date,
      status: item.status,
      seasons: []
    }));
  }

  // Fallback data when API fails
  private getFallbackTrendingContent(): (Movie | TVSeries)[] {
    return [
      {
        id: '1',
        title: 'The Dark Knight',
        year: 2008,
        rating: 9.0,
        genre: 'Action, Crime, Drama',
        plot: 'When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.',
        poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
        backdrop: 'https://image.tmdb.org/t/p/w1280/hkBaDkMWbLaf8B1lsWsKX7Ew3Xq.jpg',
        duration: '152 min',
        director: 'Christopher Nolan',
        cast: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart'],
        type: 'movie'
      },
      {
        id: '2',
        title: 'Inception',
        year: 2010,
        rating: 8.8,
        genre: 'Action, Sci-Fi, Thriller',
        plot: 'A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.',
        poster: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg',
        backdrop: 'https://image.tmdb.org/t/p/w1280/s3TBrRGB1iav7gFOCNx3H31MoES.jpg',
        duration: '148 min',
        director: 'Christopher Nolan',
        cast: ['Leonardo DiCaprio', 'Marion Cotillard', 'Tom Hardy'],
        type: 'movie'
      },
      {
        id: '3',
        title: 'Breaking Bad',
        year: 2008,
        rating: 9.5,
        genre: 'Crime, Drama, Thriller',
        plot: 'A high school chemistry teacher diagnosed with inoperable lung cancer turns to manufacturing and selling methamphetamine to secure his family\'s future.',
        poster: 'https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg',
        backdrop: 'https://image.tmdb.org/t/p/w1280/suopoADq0k8YZr4dQXcU6pToj6s.jpg',
        duration: '47 min',
        director: 'Vince Gilligan',
        cast: ['Bryan Cranston', 'Aaron Paul', 'Anna Gunn'],
        numberOfSeasons: 5,
        numberOfEpisodes: 62,
        seasons: [],
        type: 'tv'
      }
    ];
  }

  private getFallbackTop10Movies(): Movie[] {
    return [
      {
        id: '1',
        title: 'The Dark Knight',
        year: 2008,
        rating: 9.0,
        genre: 'Action, Crime, Drama',
        plot: 'When the menace known as the Joker wreaks havoc and chaos on the people of Gotham, Batman must accept one of the greatest psychological and physical tests of his ability to fight injustice.',
        poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
        backdrop: 'https://image.tmdb.org/t/p/w1280/hkBaDkMWbLaf8B1lsWsKX7Ew3Xq.jpg',
        duration: '152 min',
        director: 'Christopher Nolan',
        cast: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart'],
        type: 'movie'
      },
      {
        id: '2',
        title: 'Inception',
        year: 2010,
        rating: 8.8,
        genre: 'Action, Sci-Fi, Thriller',
        plot: 'A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.',
        poster: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg',
        backdrop: 'https://image.tmdb.org/t/p/w1280/s3TBrRGB1iav7gFOCNx3H31MoES.jpg',
        duration: '148 min',
        director: 'Christopher Nolan',
        cast: ['Leonardo DiCaprio', 'Marion Cotillard', 'Tom Hardy'],
        type: 'movie'
      },
      {
        id: '3',
        title: 'Pulp Fiction',
        year: 1994,
        rating: 8.9,
        genre: 'Crime, Drama',
        plot: 'The lives of two mob hitmen, a boxer, a gangster and his wife intertwine in four tales of violence and redemption.',
        poster: 'https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg',
        backdrop: 'https://image.tmdb.org/t/p/w1280/4cDFJr4HnXN5AdPw4AKrmLlMWdO.jpg',
        duration: '154 min',
        director: 'Quentin Tarantino',
        cast: ['John Travolta', 'Uma Thurman', 'Samuel L. Jackson'],
        type: 'movie'
      }
    ];
  }

  private getFallbackTop10Shows(): TVSeries[] {
    return [
      {
        id: '1',
        title: 'Breaking Bad',
        year: 2008,
        rating: 9.5,
        genre: 'Crime, Drama, Thriller',
        plot: 'A high school chemistry teacher diagnosed with inoperable lung cancer turns to manufacturing and selling methamphetamine to secure his family\'s future.',
        poster: 'https://image.tmdb.org/t/p/w500/ggFHVNu6YYI5L9pCfOacjizRGt.jpg',
        backdrop: 'https://image.tmdb.org/t/p/w1280/suopoADq0k8YZr4dQXcU6pToj6s.jpg',
        duration: '47 min',
        director: 'Vince Gilligan',
        cast: ['Bryan Cranston', 'Aaron Paul', 'Anna Gunn'],
        numberOfSeasons: 5,
        numberOfEpisodes: 62,
        seasons: [],
        type: 'tv'
      },
      {
        id: '2',
        title: 'The Wire',
        year: 2002,
        rating: 9.3,
        genre: 'Crime, Drama, Thriller',
        plot: 'Baltimore drug scene, seen through the eyes of drug dealers and law enforcement.',
        poster: 'https://image.tmdb.org/t/p/w500/4lbclFyZdJYSfM6l9LkLlHkOHcb.jpg',
        backdrop: 'https://image.tmdb.org/t/p/w1280/v8QnP0OcD3sRYTq3C7VNRNqV6h.jpg',
        duration: '59 min',
        director: 'David Simon',
        cast: ['Dominic West', 'Idris Elba', 'Michael K. Williams'],
        numberOfSeasons: 5,
        numberOfEpisodes: 60,
        seasons: [],
        type: 'tv'
      }
    ];
  }

  private getFallbackMoviesByGenre(genreName: string): Movie[] {
    return [
      {
        id: `fallback-${genreName}-1`,
        title: `Sample ${genreName} Movie`,
        year: 2023,
        rating: 7.5,
        genre: genreName,
        plot: `This is a sample ${genreName.toLowerCase()} movie for demonstration purposes.`,
        poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg',
        backdrop: 'https://image.tmdb.org/t/p/w1280/hkBaDkMWbLaf8B1lsWsKX7Ew3Xq.jpg',
        duration: '120 min',
        director: 'Sample Director',
        cast: ['Actor 1', 'Actor 2'],
        type: 'movie'
      }
    ];
  }

  // Cache management
  private getCachedData(key: string): any {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    return null;
  }

  private setCachedData(key: string, data: any): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  // Get all categories at once
  async getAllCategories(): Promise<CategoryData> {
    try {
      console.log('🎬 CategoryService - Loading all categories...');

      const [
        trending,
        top10Movies,
        top10Shows,
        actionMovies,
        comedyMovies,
        romanceMovies,
        horrorMovies,
        sciFiMovies,
        dramaMovies,
        thrillerMovies
      ] = await Promise.all([
        this.getTrendingContent(),
        this.getTop10Movies(),
        this.getTop10Shows(),
        this.getMoviesByGenre(28, 'Action'),
        this.getMoviesByGenre(35, 'Comedy'),
        this.getMoviesByGenre(10749, 'Romance'),
        this.getMoviesByGenre(27, 'Horror'),
        this.getMoviesByGenre(878, 'Science Fiction'),
        this.getMoviesByGenre(18, 'Drama'),
        this.getMoviesByGenre(53, 'Thriller')
      ]);

      const categoryData: CategoryData = {
        trending,
        top10Movies,
        top10Shows,
        actionMovies,
        comedyMovies,
        romanceMovies,
        horrorMovies,
        sciFiMovies,
        dramaMovies,
        thrillerMovies
      };

      console.log('✅ CategoryService - All categories loaded successfully');
      console.log('📊 CategoryService - Data counts:', {
        trending: trending.length,
        top10Movies: top10Movies.length,
        top10Shows: top10Shows.length,
        actionMovies: actionMovies.length,
        comedyMovies: comedyMovies.length,
        romanceMovies: romanceMovies.length,
        horrorMovies: horrorMovies.length,
        sciFiMovies: sciFiMovies.length,
        dramaMovies: dramaMovies.length,
        thrillerMovies: thrillerMovies.length
      });

      return categoryData;
    } catch (error) {
      console.error('❌ CategoryService - Error loading all categories:', error);
      console.log('🎬 CategoryService - Returning fallback data for ALL categories');

      // Return fallback data when API fails
      const fallbackData = {
        trending: this.getFallbackTrendingContent(),
        top10Movies: this.getFallbackTop10Movies(),
        top10Shows: this.getFallbackTop10Shows(),
        actionMovies: this.getFallbackMoviesByGenre('Action'),
        comedyMovies: this.getFallbackMoviesByGenre('Comedy'),
        romanceMovies: this.getFallbackMoviesByGenre('Romance'),
        horrorMovies: this.getFallbackMoviesByGenre('Horror'),
        sciFiMovies: this.getFallbackMoviesByGenre('Science Fiction'),
        dramaMovies: this.getFallbackMoviesByGenre('Drama'),
        thrillerMovies: this.getFallbackMoviesByGenre('Thriller')
      };

      console.log('📊 CategoryService - Fallback data counts:', {
        trending: fallbackData.trending.length,
        top10Movies: fallbackData.top10Movies.length,
        top10Shows: fallbackData.top10Shows.length,
        actionMovies: fallbackData.actionMovies.length,
        comedyMovies: fallbackData.comedyMovies.length,
        romanceMovies: fallbackData.romanceMovies.length,
        horrorMovies: fallbackData.horrorMovies.length,
        sciFiMovies: fallbackData.sciFiMovies.length,
        dramaMovies: fallbackData.dramaMovies.length,
        thrillerMovies: fallbackData.thrillerMovies.length
      });

      return fallbackData;
    }
  }

  // Get default poster
  private getDefaultPoster(): string {
    return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDI4MCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyODAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjE0MCIgeT0iMjAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTRBM0I4IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPk5vIEltYWdlPC90ZXh0Pgo8L3N2Zz4K';
  }
}

export const categoryService = new CategoryService();

