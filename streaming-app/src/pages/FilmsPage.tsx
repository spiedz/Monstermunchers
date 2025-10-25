import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Movie } from '../types/Movie';
import { FilterOptions } from '../types/Filters';
import { fetchMoviesWithFilters, getPopularMovies } from '../services/movieService';
import AdvancedFilters from '../components/AdvancedFilters';
import { getMovieUrl } from '../utils/urlUtils';
import PureVpnBanner from '../components/PureVpnBanner';
import SEO from '../components/SEO';

const FilmsPage: React.FC = () => {
  const navigate = useNavigate();
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [filters, setFilters] = useState<FilterOptions>({
    sortBy: 'popularity',
    sortOrder: 'desc'
  });
  const [hasAppliedFilters, setHasAppliedFilters] = useState(false);

  useEffect(() => {
    loadMovies();
  }, [currentPage, filters]);

  const loadMovies = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let data;
      if (hasAppliedFilters) {
        data = await fetchMoviesWithFilters({
          ...filters,
          page: currentPage
        });
      } else {
        data = await getPopularMovies(currentPage);
      }
      
      setMovies(data.results);
      setTotalPages(data.totalPages);
      setTotalResults(data.totalResults);
    } catch (err) {
      setError('Failed to load movies. Please try again.');
      console.error('Error loading movies:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFiltersChange = (newFilters: FilterOptions) => {
    setFilters(newFilters);
    setCurrentPage(1);
  };

  const handleApplyFilters = () => {
    setHasAppliedFilters(true);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setFilters({
      sortBy: 'popularity',
      sortOrder: 'desc'
    });
    setHasAppliedFilters(false);
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderStars = (rating: number) => {
    const safeRating = typeof rating === 'number' ? rating : 0;
    const stars = Math.floor(safeRating / 2);
    return '★'.repeat(stars);
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages = [];
    const maxVisiblePages = window.innerWidth < 640 ? 3 : 5; // Show fewer pages on mobile
    const startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => handlePageChange(i)}
          className={`px-2 md:px-3 py-1 md:py-2 rounded-lg font-semibold transition-colors text-sm md:text-base ${
            i === currentPage
              ? 'bg-primary text-white'
              : 'bg-white/10 text-gray-300 hover:bg-white/20'
          }`}
        >
          {i}
        </button>
      );
    }

    return (
      <div className="flex items-center justify-center gap-1 md:gap-2 mt-6 md:mt-8">
        <button
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="px-2 md:px-3 py-1 md:py-2 rounded-lg font-semibold transition-colors bg-white/10 text-gray-300 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed text-sm md:text-base"
        >
          <span className="hidden sm:inline">Previous</span>
          <span className="sm:hidden">Prev</span>
        </button>
        {pages}
        <button
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="px-2 md:px-3 py-1 md:py-2 rounded-lg font-semibold transition-colors bg-white/10 text-gray-300 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed text-sm md:text-base"
        >
          <span className="hidden sm:inline">Next</span>
          <span className="sm:hidden">Next</span>
        </button>
      </div>
    );
  };

  if (loading && movies.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="mt-4 text-xl text-gray-300">Loading movies...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20">
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-8 max-w-md mx-auto">
          <h3 className="text-2xl font-bold text-red-400 mb-4">Error</h3>
          <p className="text-gray-300 mb-6">{error}</p>
          <button
            onClick={loadMovies}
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
        title="Watch Movies Online Free - 100,000+ Films in HD & 4K | MonsterMunchers"
        description="Stream thousands of movies online for free in HD and 4K quality. Browse action, comedy, drama, horror, sci-fi and more. No ads, no registration required. Watch the latest movies now!"
        keywords="watch movies online, free movies streaming, HD movies, 4K films, online cinema, latest movies, classic films, action movies, comedy movies, drama movies, horror movies, sci-fi movies, no ads streaming"
        canonical="https://monstermunchers.club/movies"
      />
      <div className="min-h-screen" style={{marginTop: '80px'}}>
      {/* Header */}
      <div className="bg-dark-secondary/95 backdrop-blur-lg border-b border-white/10 sticky top-0 z-40">
        <div className="container mx-auto px-4 py-4 md:py-6">
          <div className="flex items-center gap-2 md:gap-4 mb-3 md:mb-4">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-1 md:gap-2 px-2 md:px-4 py-1 md:py-2 bg-white/10 border border-white/20 rounded-lg text-white hover:bg-white/20 transition-colors text-sm md:text-base"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span className="hidden sm:inline">Back to Home</span>
              <span className="sm:hidden">Back</span>
            </button>
            <h1 className="text-2xl md:text-3xl font-bold text-white">Films</h1>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="text-gray-300 text-sm md:text-base">
              {hasAppliedFilters 
                ? `Found ${totalResults.toLocaleString()} movies matching your filters`
                : `Discover ${totalResults.toLocaleString()} popular movies`
              }
            </p>
            <div className="flex items-center gap-4">
              <span className="text-xs md:text-sm text-gray-400">
                Page {currentPage} of {totalPages}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {/* Advanced Filters */}
        <AdvancedFilters
          contentType="movie"
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onApplyFilters={handleApplyFilters}
          onClearFilters={handleClearFilters}
          isLoading={loading}
        />

        {/* VPN Banner - Top */}
        <PureVpnBanner variant="leaderboard" className="my-8" />

        {/* Movies Grid */}
        {movies.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-white mb-4">No Movies Found</h3>
            <p className="text-gray-400 mb-6">
              {hasAppliedFilters 
                ? 'No movies match your current filters. Try adjusting your search criteria.'
                : 'Unable to load movies at the moment.'
              }
            </p>
            {hasAppliedFilters && (
              <button
                onClick={handleClearFilters}
                className="px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary/80 transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 md:gap-6">
              {movies.map((movie) => (
                <Link
                  key={movie.id}
                  to={getMovieUrl(movie.id, movie.title)}
                  className="bg-white/5 border border-white/10 rounded-lg md:rounded-xl overflow-hidden hover:bg-white/10 hover:border-primary/50 transition-all duration-300 hover:scale-105 hover:shadow-2xl isolate block"
                >
                  <div className="relative">
                    <img
                      src={movie.poster}
                      alt={movie.title}
                      className="w-full h-48 sm:h-56 md:h-64 lg:h-80 object-cover hover:scale-110 transition-transform duration-300"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDI4MCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyODAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjE0MCIgeT0iMjAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTRBM0I4IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPk5vIEltYWdlPC90ZXh0Pgo8L3N2Zz4K';
                      }}
                    />
                    
                    {/* Movie Badge */}
                    <div className="absolute top-1 left-1 md:top-2 md:left-2 bg-blue-600 text-white px-1 md:px-2 py-0.5 md:py-1 rounded text-xs font-semibold">
                      Movie
                    </div>
                    
                    {/* Overlay with play button */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                      <div className="bg-primary/80 rounded-full p-2 md:p-4">
                        <svg className="w-4 h-4 md:w-8 md:h-8 text-white" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z"/>
                        </svg>
                      </div>
                    </div>

                    {/* Rating overlay */}
                    <div className="absolute top-1 right-1 md:top-3 md:right-3 bg-black/70 px-1 md:px-2 py-0.5 md:py-1 rounded text-xs">
                      <div className="flex items-center gap-0.5 md:gap-1">
                        <span className="text-yellow-400 text-xs md:text-sm">{renderStars(movie.rating)}</span>
                        <span className="text-white text-xs md:text-sm font-semibold">
                          {typeof movie.rating === 'number' ? movie.rating : 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-2 md:p-4">
                    <h3 className="text-sm md:text-lg font-semibold text-white mb-1 md:mb-2 line-clamp-2 hover:text-primary transition-colors">
                      {movie.title}
                    </h3>
                    
                    <div className="flex items-center justify-between text-xs md:text-sm text-gray-400">
                      <span>{movie.year}</span>
                      <span className="bg-white/20 px-1 md:px-2 py-0.5 md:py-1 rounded text-xs hidden sm:inline">
                        {movie.genre}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {renderPagination()}
          </>
        )}
      </div>
    </div>
    </>
  );
};

export default FilmsPage;

