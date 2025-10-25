import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Movie } from '../types/Movie';
import { searchContent } from '../services/movieService';
import RecommendationsSection from '../components/RecommendationsSection';
import SEO from '../components/SEO';

const SearchResultsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const query = searchParams.get('q') || '';
  const type = searchParams.get('type') as 'movie' | 'tv' | 'multi' || 'multi';
  
  const [results, setResults] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<'movie' | 'tv' | 'multi'>(type);
  const [searchQuery, setSearchQuery] = useState(query);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    // * Only auto-search if there's a non-empty query
    if (query && query.trim()) {
      performSearch(query, selectedType);
      setHasSearched(true);
    } else {
      // * Reset states if query is empty
      setResults([]);
      setLoading(false);
      setHasSearched(false);
    }
  }, [query, selectedType]);

  const performSearch = async (searchTerm: string, searchType: 'movie' | 'tv' | 'multi') => {
    try {
      setLoading(true);
      setError(null);
      console.log('🔍 SearchResultsPage - Searching for:', searchTerm, 'type:', searchType);
      
      const searchResults = await searchContent(searchTerm, searchType);
      console.log('🔍 SearchResultsPage - Results:', searchResults);
      setResults(searchResults);
    } catch (err) {
      setError('Failed to search. Please try again.');
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}&type=${selectedType}`);
    }
  };

  const handleTypeChange = (newType: 'movie' | 'tv' | 'multi') => {
    setSelectedType(newType);
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}&type=${newType}`);
    }
  };

  const renderStars = (rating: number) => {
    const safeRating = typeof rating === 'number' ? rating : 0;
    const stars = Math.floor(safeRating / 2);
    return '★'.repeat(stars);
  };

  const getContentTypeIcon = (contentType: 'movie' | 'tv') => {
    if (contentType === 'tv') {
      return (
        <div className="absolute top-2 left-2 bg-red-600 text-white px-2 py-1 rounded text-xs font-semibold">
          TV
        </div>
      );
    }
    return (
      <div className="absolute top-2 left-2 bg-blue-600 text-white px-2 py-1 rounded text-xs font-semibold">
        Movie
      </div>
    );
  };

  if (loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="mt-4 text-xl text-gray-300">Searching for "{query}"...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-8 max-w-md mx-auto">
          <h3 className="text-2xl font-bold text-red-400 mb-4">Search Error</h3>
          <p className="text-gray-300 mb-6">{error}</p>
          <button
            onClick={() => performSearch(query, selectedType)}
            className="px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary/80 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <SEO
        title={`Search Results for "${query}" - Movies & TV Series | MonsterMunchers`}
        description={`Find movies and TV series matching "${query}". Search through 100,000+ titles in HD and 4K quality. No ads, no registration required. Watch your favorite content now!`}
        keywords={`${query}, search movies, find TV shows, movie search, TV series search, watch ${query}, streaming ${query}, ${query} online, HD ${query}, 4K ${query}`}
        canonical={`https://monstermunchers.club/search?q=${encodeURIComponent(query)}`}
      />
      <div className="min-h-screen" style={{marginTop: '80px'}}>
      {/* Search Page Header - Below Main Header */}
      <div className="bg-dark-secondary/95 backdrop-blur-lg border-b border-white/10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white hover:bg-white/20 transition-colors"
            >
              ← Back to Home
            </button>
            <h1 className="text-2xl font-bold text-white">Search</h1>
          </div>

          {/* Search Form - Dedicated for Search Page */}
          <form onSubmit={handleSearch} className="flex items-center gap-4 mb-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for movies, TV shows..."
              className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-xl hover:scale-105 transition-transform"
            >
              Search
            </button>
          </form>

          {/* Type Filter */}
          <div className="flex gap-2">
            <button
              onClick={() => handleTypeChange('multi')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedType === 'multi'
                  ? 'bg-primary text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              All
            </button>
            <button
              onClick={() => handleTypeChange('movie')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedType === 'movie'
                  ? 'bg-primary text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              Movies
            </button>
            <button
              onClick={() => handleTypeChange('tv')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedType === 'tv'
                  ? 'bg-primary text-white'
                  : 'bg-white/5 text-gray-400 hover:bg-white/10'
              }`}
            >
              TV Shows
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="container mx-auto px-4 py-8">
        {!hasSearched || !query.trim() ? (
          /* Empty State - No search performed yet */
          <div className="text-center py-12">
            <div className="mb-8">
              <svg className="w-24 h-24 mx-auto text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <h2 className="text-3xl font-bold text-white mb-3">Search for Movies & TV Shows</h2>
              <p className="text-xl text-gray-400 mb-2">
                Enter a title above to find your favorite content
              </p>
              <p className="text-sm text-gray-500">
                Try searching for "Inception", "Breaking Bad", or "Avatar"
              </p>
            </div>

            {/* Recommendations Section */}
            <div className="mt-12">
              <h3 className="text-2xl font-bold text-white mb-6 text-left">
                🔥 Popular Right Now
              </h3>
              <RecommendationsSection 
                movieId="popular"
                type="movie"
                title="Trending Content"
              />
            </div>
          </div>
        ) : results.length === 0 ? (
          /* No Results Found */
          <div>
            <p className="text-gray-400 mb-6">
              Found 0 results for "{query}"
            </p>
            <div className="text-center py-12">
              <svg className="w-20 h-20 mx-auto text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="text-2xl font-bold text-white mb-2">No results found</h3>
              <p className="text-xl text-gray-400 mb-6">
                Try a different search term or check your spelling
              </p>
              
              {/* Show recommendations when no results */}
              <div className="mt-12">
                <h3 className="text-2xl font-bold text-white mb-6 text-left">
                  💡 You Might Like These Instead
                </h3>
                <RecommendationsSection 
                  movieId="popular"
                  type="movie"
                  title="Popular Content"
                />
              </div>
            </div>
          </div>
        ) : (
          /* Search Results */
          <div>
            <p className="text-gray-400 mb-6">
              Found {results.length} results for "{query}"
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
              {results.map((item) => {
                const itemType = (item.type || 'movie') as 'movie' | 'tv';
                return (
                  <Link
                    key={`${item.type}-${item.id}`}
                    to={itemType === 'movie' ? `/movie/${item.id}` : `/series/${item.id}`}
                    className="group relative rounded-lg overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105"
                  >
                    {getContentTypeIcon(itemType)}
                  <img
                    src={item.poster}
                    alt={item.title}
                    className="w-full h-auto object-cover aspect-[2/3]"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwIiBoZWlnaHQ9IjI0MCIgdmlld0JveD0iMCAwIDE2MCAyNDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxNjAiIGhlaWdodD0iMjQwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjgwIiB5PSIxMjAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiM5NEEzQjgiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxMiI+Tm8gSW1hZ2U8L3RleHQ+Cjwvc3ZnPgo=';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="absolute bottom-0 left-0 right-0 p-4">
                      <h3 className="text-white font-semibold text-sm mb-1 line-clamp-2">{item.title}</h3>
                      {item.rating && (
                        <div className="flex items-center gap-1 text-xs text-yellow-400">
                          <span>{renderStars(item.rating)}</span>
                          <span>{item.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
};

export default SearchResultsPage;
