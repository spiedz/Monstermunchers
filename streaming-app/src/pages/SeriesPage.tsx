import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TVSeries } from '../types/Series';
import { SeriesFilters } from '../types/Series';
import { fetchPopularSeries, fetchSeriesWithFilters } from '../services/seriesService';
import AdvancedFilters from '../components/AdvancedFilters';
import { getSeriesUrl } from '../utils/urlUtils';
import PureVpnBanner from '../components/PureVpnBanner';
import SEO from '../components/SEO';

const SeriesPage: React.FC = () => {
  const navigate = useNavigate();
  const [series, setSeries] = useState<TVSeries[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [filters, setFilters] = useState<SeriesFilters>({
    sortBy: 'popularity',
    sortOrder: 'desc'
  });
  const [hasAppliedFilters, setHasAppliedFilters] = useState(false);

  useEffect(() => {
    loadSeries();
  }, [currentPage, filters]);

  const loadSeries = async () => {
    try {
      setLoading(true);
      setError(null);
      
      let data;
      if (hasAppliedFilters) {
        data = await fetchSeriesWithFilters({ ...filters, page: currentPage });
      } else {
        data = await fetchPopularSeries(currentPage);
      }
      
      setSeries(data.results);
      setTotalPages(data.totalPages);
      setTotalResults(data.totalResults);
    } catch (err) {
      setError('Failed to load TV shows. Please try again.');
      console.error('Error loading TV shows:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFiltersChange = (newFilters: SeriesFilters) => {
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

  if (loading && series.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="mt-4 text-xl text-gray-300">Loading TV shows...</p>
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
            onClick={loadSeries}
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
        title="Watch TV Series Online Free - Complete Seasons & Episodes | MonsterMunchers"
        description="Stream thousands of TV series online for free in HD and 4K quality. Watch complete seasons and episodes of your favorite shows. No ads, no registration required. Binge watch the latest TV series now!"
        keywords="watch TV series online, free TV shows streaming, HD TV series, 4K TV shows, online TV, complete seasons, TV episodes, binge watch, latest TV series, classic TV shows, no ads streaming, TV series free"
        canonical="https://monstermunchers.club/tv-series"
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
            <h1 className="text-2xl md:text-3xl font-bold text-white">TV Series</h1>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="text-gray-300 text-sm md:text-base">
              {hasAppliedFilters 
                ? `Found ${totalResults.toLocaleString()} TV shows matching your filters`
                : `Discover ${totalResults.toLocaleString()} popular TV shows`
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
          contentType="tv"
          filters={filters as any}
          onFiltersChange={handleFiltersChange as any}
          onApplyFilters={handleApplyFilters}
          onClearFilters={handleClearFilters}
          isLoading={loading}
        />

        {/* VPN Banner - Top */}
        <PureVpnBanner variant="banner2" className="my-8" />

        {/* Series Grid */}
        {series.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-white mb-4">No TV Shows Found</h3>
            <p className="text-gray-400 mb-6">
              {hasAppliedFilters 
                ? 'No TV shows match your current filters. Try adjusting your search criteria.'
                : 'Unable to load TV shows at the moment.'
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
              {series.map((show) => (
                <Link
                  key={show.id}
                  to={getSeriesUrl(show.id, show.title)}
                  className="bg-white/5 border border-white/10 rounded-lg md:rounded-xl overflow-hidden hover:bg-white/10 hover:border-primary/50 transition-all duration-300 hover:scale-105 hover:shadow-2xl isolate block"
                >
                  <div className="relative">
                    <img
                      src={show.poster}
                      alt={show.title}
                      className="w-full h-48 sm:h-56 md:h-64 lg:h-80 object-cover hover:scale-110 transition-transform duration-300"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDI4MCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyODAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjE0MCIgeT0iMjAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTRBM0I4IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPk5vIEltYWdlPC90ZXh0Pgo8L3N2Zz4K';
                      }}
                    />
                    
                    {/* TV Show Badge */}
                    <div className="absolute top-1 left-1 md:top-2 md:left-2 bg-red-600 text-white px-1 md:px-2 py-0.5 md:py-1 rounded text-xs font-semibold">
                      TV Series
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
                        <span className="text-yellow-400 text-xs md:text-sm">{renderStars(show.rating)}</span>
                        <span className="text-white text-xs md:text-sm font-semibold">
                          {typeof show.rating === 'number' ? show.rating : 0}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-2 md:p-4">
                    <h3 className="text-sm md:text-lg font-semibold text-white mb-1 md:mb-2 line-clamp-2 hover:text-primary transition-colors">
                      {show.title}
                    </h3>
                    
                    <div className="flex items-center justify-between text-xs md:text-sm text-gray-400">
                      <span>{show.year}</span>
                      {show.numberOfSeasons > 0 && (
                        <span className="bg-white/20 px-1 md:px-2 py-0.5 md:py-1 rounded text-xs">
                          {show.numberOfSeasons} Season{show.numberOfSeasons > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    
                    {show.status && (
                      <div className="mt-1">
                        <span className={`text-xs px-2 py-1 rounded ${
                          show.status === 'Ended' ? 'bg-red-500/20 text-red-400' :
                          show.status === 'Returning Series' ? 'bg-green-500/20 text-green-400' :
                          'bg-blue-500/20 text-blue-400'
                        }`}>
                          {show.status}
                        </span>
                      </div>
                    )}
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

export default SeriesPage;

