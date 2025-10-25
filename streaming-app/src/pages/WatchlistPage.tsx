/**
 * Watchlist Page
 * Display user's watchlist with filtering and sorting options
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { watchlistService, WatchlistItem } from '../services/watchlistService';
import SEO from '../components/SEO';

const WatchlistPage: React.FC = () => {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [filteredList, setFilteredList] = useState<WatchlistItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'movie' | 'tv'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'rating'>('recent');
  const [searchQuery, setSearchQuery] = useState('');

  // Load watchlist on mount
  useEffect(() => {
    loadWatchlist();
  }, []);

  // Apply filters and sorting
  useEffect(() => {
    let filtered = [...watchlist];

    // Apply type filter
    if (filter !== 'all') {
      filtered = filtered.filter(item => item.type === filter);
    }

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(query) ||
        item.overview?.toLowerCase().includes(query)
      );
    }

    // Apply sorting
    switch (sortBy) {
      case 'title':
        filtered.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'rating':
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'recent':
      default:
        filtered.sort((a, b) => b.addedAt - a.addedAt);
        break;
    }

    setFilteredList(filtered);
  }, [watchlist, filter, sortBy, searchQuery]);

  const loadWatchlist = () => {
    const items = watchlistService.getWatchlist();
    setWatchlist(items);
  };

  const handleRemove = (id: number, type: 'movie' | 'tv') => {
    watchlistService.removeFromWatchlist(id, type);
    loadWatchlist(); // Reload list
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to clear your entire watchlist?')) {
      watchlistService.clearWatchlist();
      loadWatchlist();
    }
  };

  return (
    <>
      <SEO
        title="My Watchlist - MonsterMunchers"
        description="Manage your personal watchlist of movies, TV shows, and anime on MonsterMunchers."
        keywords="watchlist, favorites, saved, bookmarks"
      />

      <div className="min-h-screen bg-gradient-to-br from-dark to-dark-secondary py-8">
        <div className="container mx-auto px-4">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              My Watchlist
            </h1>
            <p className="text-gray-400 text-lg">
              {watchlist.length} {watchlist.length === 1 ? 'item' : 'items'} saved
            </p>
          </div>

          {/* Controls */}
          <div className="mb-8 space-y-4">
            {/* Search Bar */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search your watchlist..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all pl-12"
              />
              <svg className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 transform -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>

            {/* Filters and Sorting */}
            <div className="flex flex-wrap items-center gap-4">
              {/* Type Filter */}
              <div className="flex gap-2">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === 'all'
                      ? 'bg-primary text-white'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setFilter('movie')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === 'movie'
                      ? 'bg-primary text-white'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  Movies
                </button>
                <button
                  onClick={() => setFilter('tv')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === 'tv'
                      ? 'bg-primary text-white'
                      : 'bg-white/10 text-gray-300 hover:bg-white/20'
                  }`}
                >
                  Series
                </button>
              </div>

              {/* Sort Dropdown */}
              <div className="flex items-center gap-2">
                <span className="text-gray-400 text-sm">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'recent' | 'title' | 'rating')}
                  className="px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all"
                >
                  <option value="recent">Recently Added</option>
                  <option value="title">Title (A-Z)</option>
                  <option value="rating">Rating (High to Low)</option>
                </select>
              </div>

              {/* Clear All Button */}
              {watchlist.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="ml-auto px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg font-medium transition-colors border border-red-600/30"
                >
                  Clear All
                </button>
              )}
            </div>
          </div>

          {/* Watchlist Grid */}
          {filteredList.length === 0 ? (
            <div className="text-center py-20">
              <div className="bg-white/5 border border-white/10 rounded-2xl p-12 max-w-md mx-auto">
                <svg className="w-20 h-20 text-gray-500 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <h3 className="text-2xl font-bold text-white mb-2">
                  {searchQuery || filter !== 'all' ? 'No results found' : 'Your watchlist is empty'}
                </h3>
                <p className="text-gray-400 mb-6">
                  {searchQuery || filter !== 'all'
                    ? 'Try adjusting your filters or search query'
                    : 'Start adding movies and series to your watchlist!'}
                </p>
                <Link
                  to="/"
                  className="inline-block px-6 py-3 bg-primary hover:bg-primary/80 text-white font-semibold rounded-xl transition-colors"
                >
                  Browse Content
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
              {filteredList.map((item) => (
                <div key={`${item.type}-${item.id}`} className="group relative">
                  <Link
                    to={item.type === 'movie' ? `/movie/${item.id}` : `/series/${item.id}`}
                    className="block relative rounded-lg overflow-hidden shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-105"
                  >
                    <img
                      src={item.posterPath || 'https://via.placeholder.com/300x450?text=No+Image'}
                      alt={item.title}
                      className="w-full h-auto object-cover aspect-[2/3]"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwIiBoZWlnaHQ9IjI0MCIgdmlld0JveD0iMCAwIDE2MCAyNDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxNjAiIGhlaWdodD0iMjQwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjgwIiB5PSIxMjAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiM5NEEzQjgiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxMiI+Tm8gSW1hZ2U8L3RleHQ+Cjwvc3ZnPgo=';
                      }}
                    />

                    {/* Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/0 to-black/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <h3 className="text-white font-semibold text-sm mb-1 line-clamp-2">{item.title}</h3>
                        {item.rating && (
                          <div className="flex items-center gap-1 text-xs text-yellow-400">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                            <span>{item.rating.toFixed(1)}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Type Badge */}
                    <div className="absolute top-2 left-2 bg-dark-secondary/90 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-md">
                      {item.type === 'movie' ? 'Movie' : 'Series'}
                    </div>
                  </Link>

                  {/* Remove Button */}
                  <button
                    onClick={() => handleRemove(item.id, item.type)}
                    className="absolute top-2 right-2 bg-red-600/90 hover:bg-red-600 backdrop-blur-sm p-2 rounded-full transition-all duration-300 hover:scale-110 z-10"
                    aria-label="Remove from watchlist"
                  >
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default WatchlistPage;

















