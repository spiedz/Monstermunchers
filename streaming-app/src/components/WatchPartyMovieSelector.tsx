import React, { useState, useEffect } from 'react';
import { Search, Film, Tv, Clock, Star, X, Check, Play } from 'lucide-react';

interface Movie {
  id: number;
  title: string;
  poster_path?: string;
  backdrop_path?: string;
  overview: string;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  media_type: 'movie' | 'tv';
}

interface WatchPartyMovieSelectorProps {
  onMovieSelect: (movie: Movie) => void;
  selectedMovie?: Movie | null;
}

/**
 * Movie Selection Component for Watch Parties
 * Allows users to search and select movies/TV shows for watch parties
 */
export const WatchPartyMovieSelector: React.FC<WatchPartyMovieSelectorProps> = ({
  onMovieSelect,
  selectedMovie
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  const [trendingMovies, setTrendingMovies] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSearch, setShowShow] = useState(false);
  const [activeTab, setActiveTab] = useState<'trending' | 'search'>('trending');

  // API configuration
  const API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579';
  const BASE_URL = 'https://api.themoviedb.org/3';
  const IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';

  // Load trending movies on mount
  useEffect(() => {
    loadTrendingContent();
  }, []);

  const loadTrendingContent = async () => {
    setIsLoading(true);
    try {
      // Fetch trending movies and TV shows
      const [moviesResponse, tvResponse] = await Promise.all([
        fetch(`${BASE_URL}/trending/movie/day?api_key=${API_KEY}`),
        fetch(`${BASE_URL}/trending/tv/day?api_key=${API_KEY}`)
      ]);

      const [moviesData, tvData] = await Promise.all([
        moviesResponse.json(),
        tvResponse.json()
      ]);

      const allContent = [
        ...moviesData.results.slice(0, 5).map((item: any) => ({ ...item, media_type: 'movie' })),
        ...tvData.results.slice(0, 5).map((item: any) => ({ ...item, media_type: 'tv' }))
      ];

      setTrendingMovies(allContent);
    } catch (error) {
      console.error('Failed to load trending content:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const searchMovies = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    setIsLoading(true);
    try {
      // Search both movies and TV shows
      const [moviesResponse, tvResponse] = await Promise.all([
        fetch(`${BASE_URL}/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}&language=en-US&page=1`),
        fetch(`${BASE_URL}/search/tv?api_key=${API_KEY}&query=${encodeURIComponent(query)}&language=en-US&page=1`)
      ]);

      const [moviesData, tvData] = await Promise.all([
        moviesResponse.json(),
        tvResponse.json()
      ]);

      const allResults = [
        ...moviesData.results.map((item: any) => ({ ...item, media_type: 'movie' })),
        ...tvData.results.map((item: any) => ({ ...item, media_type: 'tv' }))
      ].sort((a, b) => b.vote_average - a.vote_average).slice(0, 10);

      setSearchResults(allResults);
    } catch (error) {
      console.error('Failed to search movies:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim()) {
        searchMovies(searchQuery);
        setActiveTab('search');
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const getMovieDetails = async (movie: Movie) => {
    if (movie.runtime) return movie;

    try {
      const detailUrl = movie.media_type === 'movie'
        ? `${BASE_URL}/movie/${movie.id}?api_key=${API_KEY}`
        : `${BASE_URL}/tv/${movie.id}?api_key=${API_KEY}`;

      const response = await fetch(detailUrl);
      const data = await response.json();

      return {
        ...movie,
        runtime: movie.media_type === 'movie' ? data.runtime : data.episode_run_time?.[0] || null
      };
    } catch (error) {
      console.error('Failed to fetch movie details:', error);
      return movie;
    }
  };

  const handleMovieSelect = async (movie: Movie) => {
    const movieWithDetails = await getMovieDetails(movie);
    onMovieSelect(movieWithDetails);
  };

  const formatDuration = (runtime: number | null | undefined) => {
    if (!runtime) return 'Unknown';
    const hours = Math.floor(runtime / 60);
    const minutes = runtime % 60;
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  };

  const MovieCard = ({ movie }: { movie: Movie }) => (
    <div
      onClick={() => handleMovieSelect(movie)}
      className={`relative cursor-pointer group transition-all duration-300 ${
        selectedMovie?.id === movie.id
          ? 'ring-2 ring-red-500 scale-105'
          : 'hover:scale-105'
      }`}
    >
      <div className="relative aspect-video bg-gray-800 rounded-lg overflow-hidden">
        {movie.poster_path ? (
          <img
            src={`${IMAGE_BASE}${movie.poster_path}`}
            alt={movie.title}
            className="w-full h-full object-cover group-hover:opacity-90 transition-opacity"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-800 to-gray-900">
            <Film className="w-12 h-12 text-gray-600" />
          </div>
        )}

        {/* Play Button Overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <div className="bg-red-600 rounded-full p-3 transform scale-0 group-hover:scale-100 transition-transform">
            <Play className="w-6 h-6 text-white" fill="white" />
          </div>
        </div>

        {/* Selected Indicator */}
        {selectedMovie?.id === movie.id && (
          <div className="absolute top-2 right-2 bg-green-500 rounded-full p-1">
            <Check className="w-4 h-4 text-white" />
          </div>
        )}

        {/* Type Badge */}
        <div className="absolute top-2 left-2">
          <span className={`px-2 py-1 text-xs font-semibold rounded ${
            movie.media_type === 'movie'
              ? 'bg-blue-600 text-white'
              : 'bg-purple-600 text-white'
          }`}>
            {movie.media_type === 'movie' ? 'Movie' : 'TV Series'}
          </span>
        </div>
      </div>

      {/* Movie Info */}
      <div className="mt-2">
        <h4 className="text-white font-semibold text-sm line-clamp-1">{movie.title}</h4>

        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center space-x-2">
            <Star className="w-3 h-3 text-yellow-400 fill-current" />
            <span className="text-xs text-gray-400">{movie.vote_average.toFixed(1)}</span>
          </div>

          {movie.runtime && (
            <div className="flex items-center text-xs text-gray-400">
              <Clock className="w-3 h-3 mr-1" />
              {formatDuration(movie.runtime)}
            </div>
          )}
        </div>

        <p className="text-xs text-gray-500 mt-1 line-clamp-2">{movie.overview}</p>
      </div>
    </div>
  );

  return (
    <div className="bg-gray-900 rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-white flex items-center">
          <Film className="w-6 h-6 mr-2 text-red-500" />
          Select Movie or TV Show
        </h3>

        {selectedMovie && (
          <button
            onClick={() => onMovieSelect(selectedMovie)}
            className="px-3 py-1 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
          >
            <Check className="w-4 h-4 inline mr-1" />
            Selected
          </button>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setShowShow(true)}
          placeholder="Search for movies or TV shows..."
          className="w-full pl-10 pr-4 py-3 bg-gray-800 text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 placeholder-gray-400"
        />

        {searchQuery && (
          <button
            onClick={() => {
              setSearchQuery('');
              setSearchResults([]);
              setActiveTab('trending');
            }}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-2 mb-6">
        <button
          onClick={() => setActiveTab('trending')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            activeTab === 'trending'
              ? 'bg-red-600 text-white'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          🔥 Trending Now
        </button>

        {searchQuery && (
          <button
            onClick={() => setActiveTab('search')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'search'
                ? 'bg-red-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            🔍 Search Results
          </button>
        )}
      </div>

      {/* Content Grid */}
      <div className="max-h-96 overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {(activeTab === 'trending' ? trendingMovies : searchResults).map((movie) => (
              <MovieCard key={`${movie.id}-${movie.media_type}`} movie={movie} />
            ))}
          </div>
        )}

        {!isLoading && (activeTab === 'trending' ? trendingMovies : searchResults).length === 0 && (
          <div className="text-center py-8">
            <Film className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400">
              {activeTab === 'trending'
                ? 'No trending content available'
                : 'No results found. Try searching for something else.'
              }
            </p>
          </div>
        )}
      </div>

      {/* Selected Movie Details */}
      {selectedMovie && (
        <div className="mt-6 p-4 bg-gray-800 rounded-lg border border-green-500">
          <h4 className="text-green-400 font-semibold mb-2">Selected for Watch Party:</h4>
          <div className="flex items-start space-x-4">
            {selectedMovie.poster_path && (
              <img
                src={`${IMAGE_BASE}${selectedMovie.poster_path}`}
                alt={selectedMovie.title}
                className="w-16 h-24 object-cover rounded"
              />
            )}
            <div className="flex-1">
              <h5 className="text-white font-semibold">{selectedMovie.title}</h5>
              <p className="text-gray-400 text-sm mt-1 line-clamp-2">{selectedMovie.overview}</p>
              <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                <span className={selectedMovie.media_type === 'movie' ? 'text-blue-400' : 'text-purple-400'}>
                  {selectedMovie.media_type === 'movie' ? 'Movie' : 'TV Series'}
                </span>
                <span>⭐ {selectedMovie.vote_average.toFixed(1)}</span>
                {selectedMovie.runtime && (
                  <span>⏱️ {formatDuration(selectedMovie.runtime)}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WatchPartyMovieSelector;