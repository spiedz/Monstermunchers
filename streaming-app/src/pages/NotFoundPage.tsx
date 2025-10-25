import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getPopularMovies } from '../services/movieService';
import { Movie } from '../types/Movie';
import SEO from '../components/SEO';

const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [popularMovies, setPopularMovies] = useState<Movie[]>([]);

  useEffect(() => {
    // * Load some popular content to show users
    const loadPopular = async () => {
      try {
        const response = await getPopularMovies();
        setPopularMovies(response.results.slice(0, 6));
      } catch (error) {
        console.error('Failed to load popular movies:', error);
      }
    };
    loadPopular();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}&type=multi`);
    }
  };

  return (
    <>
      <SEO
        title="404 - Page Not Found | MonsterMunchers"
        description="The page you're looking for doesn't exist. Search for movies and TV shows or return to the homepage."
        keywords="404, not found, error"
      />

      <div className="min-h-screen flex items-center justify-center py-12 px-4">
        <div className="max-w-4xl w-full text-center">
          {/* Error Code */}
          <div className="mb-8">
            <h1 className="text-9xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
              404
            </h1>
            <div className="flex items-center justify-center gap-4 mt-4">
              <div className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent flex-1"></div>
              <p className="text-2xl text-gray-300 font-semibold">Page Not Found</p>
              <div className="h-px bg-gradient-to-r from-transparent via-white/20 to-transparent flex-1"></div>
            </div>
          </div>

          {/* Illustration */}
          <div className="mb-8">
            <div className="inline-flex items-center justify-center w-48 h-48 bg-dark-secondary rounded-full border-4 border-primary/20 mb-6">
              <svg className="w-24 h-24 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-xl text-gray-400 mb-2">
              Oops! This page seems to have wandered off into the void.
            </p>
            <p className="text-gray-500">
              The page you're looking for doesn't exist or has been moved.
            </p>
          </div>

          {/* Search Box */}
          <div className="mb-12 max-w-2xl mx-auto">
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for movies, TV shows, or anime..."
                className="w-full px-6 py-4 bg-dark-secondary border border-white/10 rounded-2xl text-white placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all pr-14"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary hover:bg-primary/80 text-white p-3 rounded-xl transition-all duration-300"
                aria-label="Search"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
            </form>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
            <Link
              to="/"
              className="group bg-dark-secondary hover:bg-dark-tertiary border border-white/10 hover:border-primary/30 rounded-xl p-6 transition-all duration-300"
            >
              <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
              <h3 className="text-white font-semibold mb-2">Go Home</h3>
              <p className="text-gray-400 text-sm">Back to the main page</p>
            </Link>

            <Link
              to="/films"
              className="group bg-dark-secondary hover:bg-dark-tertiary border border-white/10 hover:border-secondary/30 rounded-xl p-6 transition-all duration-300"
            >
              <div className="w-12 h-12 bg-secondary/20 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6 text-secondary" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18 3v2h-2V3H8v2H6V3H4v18h2v-2h2v2h8v-2h2v2h2V3h-2zM8 17H6v-2h2v2zm0-4H6v-2h2v2zm0-4H6V7h2v2zm10 8h-2v-2h2v2zm0-4h-2v-2h2v2zm0-4h-2V7h2v2z"/>
                </svg>
              </div>
              <h3 className="text-white font-semibold mb-2">Browse Movies</h3>
              <p className="text-gray-400 text-sm">Explore our movie collection</p>
            </Link>

            <Link
              to="/series"
              className="group bg-dark-secondary hover:bg-dark-tertiary border border-white/10 hover:border-accent/30 rounded-xl p-6 transition-all duration-300"
            >
              <div className="w-12 h-12 bg-accent/20 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6 text-accent" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 1.99-.9 1.99-2L23 5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z"/>
                </svg>
              </div>
              <h3 className="text-white font-semibold mb-2">TV Series</h3>
              <p className="text-gray-400 text-sm">Watch TV shows</p>
            </Link>
          </div>

          {/* Popular Content */}
          {popularMovies.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">
                Or check out these popular titles
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {popularMovies.map((movie) => (
                  <Link
                    key={movie.id}
                    to={`/movie/${movie.id}`}
                    className="group"
                  >
                    <div className="relative overflow-hidden rounded-xl aspect-[2/3] bg-dark-secondary">
                      <img
                        src={movie.poster}
                        alt={movie.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                        loading="lazy"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = '/placeholder-movie.jpg';
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                        <p className="text-white text-sm font-semibold line-clamp-2">
                          {movie.title}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Help Text */}
          <div className="mt-12 text-gray-500 text-sm">
            <p>
              Need help?{' '}
              <Link to="/contact" className="text-primary hover:underline">
                Contact us
              </Link>
              {' '}or{' '}
              <a
                href="https://discord.gg/E8FBMQgpZ8"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                join our Discord
              </a>
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default NotFoundPage;

