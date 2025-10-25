import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getSearchSuggestions } from '../services/movieService';

const Header: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [watchlistCount, setWatchlistCount] = useState(0);
  const navigate = useNavigate();
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Debounced search suggestions
  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      if (searchQuery.trim().length >= 2) {
        setIsLoadingSuggestions(true);
        try {
          const suggestionResults = await getSearchSuggestions(searchQuery);
          setSuggestions(suggestionResults);
          setShowSuggestions(suggestionResults.length > 0);
        } catch (error) {
          console.warn('Failed to get search suggestions:', error);
          setSuggestions([]);
          setShowSuggestions(false);
        } finally {
          setIsLoadingSuggestions(false);
        }
      } else {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Load watchlist count
  useEffect(() => {
    const loadWatchlistCount = () => {
      try {
        const watchlist = JSON.parse(localStorage.getItem('watchlist') || '[]');
        setWatchlistCount(watchlist.length);
      } catch (error) {
        console.error('Failed to load watchlist count:', error);
        setWatchlistCount(0);
      }
    };

    // Load initial count
    loadWatchlistCount();

    // Listen for storage changes (updates from other tabs/windows)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'watchlist') {
        loadWatchlistCount();
      }
    };

    // Listen for custom watchlist update events (updates from same tab)
    const handleWatchlistUpdate = () => {
      loadWatchlistCount();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('watchlistUpdated', handleWatchlistUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('watchlistUpdated', handleWatchlistUpdate);
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      console.log('Searching for:', searchQuery);
      setShowSuggestions(false);
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}&type=multi`);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setSearchQuery(suggestion);
    setShowSuggestions(false);
    navigate(`/search?q=${encodeURIComponent(suggestion)}&type=multi`);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const handleInputFocus = () => {
    if (suggestions.length > 0) {
      setShowSuggestions(true);
    }
  };

  const toggleMobileMenu = () => {
    console.log('🔄 Mobile menu toggle clicked. Current state:', showMobileMenu, '→ New state:', !showMobileMenu);
    setShowMobileMenu(!showMobileMenu);
  };

  return (
    <>
      <header className="bg-dark-secondary/95 backdrop-blur-lg border-b border-white/10 sticky top-0 z-50" style={{ isolation: 'isolate' }}>
      <div className="container mx-auto px-4">
        {/* Main Header Row */}
        <div className="flex items-center justify-between py-4">
          {/* Logo and Desktop Navigation */}
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-3 hover:scale-105 transition-all duration-300 group logo-container">
              {/* Custom Claw Logo - IMPORTANT: logo512.webp NOT logo512.png */}
              <div className="relative flex items-center justify-center">
                <img 
                  src="/logo512.webp" 
                  alt="MonsterMunchers Logo" 
                  className="w-10 h-10 md:w-12 md:h-12 logo-claw logo-animate block"
                  loading="eager"
                  onLoad={(e) => {
                    console.log('✅ Header logo loaded successfully');
                  }}
                  onError={(e) => {
                    console.error('❌ Header logo failed to load from /logo512.webp');
                    // Fallback to text if image fails to load
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const fallback = target.nextElementSibling as HTMLElement;
                    if (fallback) fallback.style.display = 'flex';
                  }}
                />
                {/* Fallback text logo */}
                <div className="hidden w-10 h-10 md:w-12 md:h-12 items-center justify-center bg-gradient-to-br from-primary to-secondary rounded-xl">
                  <span className="text-white font-bold text-xl md:text-2xl">M</span>
                </div>
              </div>
              
              {/* Logo Text and Tagline */}
              <div className="flex flex-col">
                <span className="text-xl md:text-2xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                  MonsterMunchers
                </span>
                <span className="text-xs md:text-sm text-gray-400 font-medium">
                  STREAM • WATCH • ENJOY
                </span>
              </div>
            </Link>
            
            {/* Desktop Navigation Menu */}
            <nav className="hidden lg:flex items-center gap-6">
              <Link 
                to="/films" 
                className="group relative px-4 py-2 rounded-xl bg-gradient-to-r from-transparent via-white/5 to-transparent hover:from-primary/20 hover:via-primary/30 hover:to-secondary/20 transition-all duration-300 font-semibold text-white hover:text-white border border-transparent hover:border-primary/30 backdrop-blur-sm"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span className="text-lg group-hover:scale-110 transition-transform duration-300">🎬</span>
                  <span className="bg-gradient-to-r from-white to-gray-200 group-hover:from-primary group-hover:to-secondary bg-clip-text text-transparent">
                    Films
                  </span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>
              
              <Link 
                to="/series" 
                className="group relative px-4 py-2 rounded-xl bg-gradient-to-r from-transparent via-white/5 to-transparent hover:from-secondary/20 hover:via-secondary/30 hover:to-accent/20 transition-all duration-300 font-semibold text-white hover:text-white border border-transparent hover:border-secondary/30 backdrop-blur-sm"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span className="text-lg group-hover:scale-110 transition-transform duration-300">📺</span>
                  <span className="bg-gradient-to-r from-white to-gray-200 group-hover:from-secondary group-hover:to-accent bg-clip-text text-transparent">
                    Series
                  </span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-secondary/10 via-accent/10 to-primary/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>
              
              <Link 
                to="/anime" 
                className="group relative px-4 py-2 rounded-xl bg-gradient-to-r from-transparent via-white/5 to-transparent hover:from-accent/20 hover:via-accent/30 hover:to-primary/20 transition-all duration-300 font-semibold text-white hover:text-white border border-transparent hover:border-accent/30 backdrop-blur-sm"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span className="text-lg group-hover:rotate-12 group-hover:scale-110 transition-all duration-300">🎌</span>
                  <span className="bg-gradient-to-r from-white to-gray-200 group-hover:from-accent group-hover:to-primary bg-clip-text text-transparent">
                    Anime
                  </span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-accent/10 via-primary/10 to-secondary/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>
              
              <Link
                to="/ai-chatbot"
                className="group relative px-4 py-2 rounded-xl bg-gradient-to-r from-transparent via-white/5 to-transparent hover:from-primary/20 hover:via-primary/30 hover:to-accent/20 transition-all duration-300 font-semibold text-white hover:text-white border border-transparent hover:border-primary/30 backdrop-blur-sm"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span className="text-lg group-hover:scale-110 transition-transform duration-300">🤖</span>
                  <span className="bg-gradient-to-r from-white to-gray-200 group-hover:from-primary group-hover:to-accent bg-clip-text text-transparent">
                    AI Recommendation
                  </span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-accent/10 to-secondary/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>
              
              <Link
                to="/blog"
                className="group relative px-4 py-2 rounded-xl bg-gradient-to-r from-transparent via-white/5 to-transparent hover:from-secondary/20 hover:via-secondary/30 hover:to-primary/20 transition-all duration-300 font-semibold text-white hover:text-white border border-transparent hover:border-secondary/30 backdrop-blur-sm"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span className="text-lg group-hover:scale-110 transition-transform duration-300">📝</span>
                  <span className="bg-gradient-to-r from-white to-gray-200 group-hover:from-secondary group-hover:to-primary bg-clip-text text-transparent">
                    Blog
                  </span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-secondary/10 via-primary/10 to-accent/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>

              {/* Temporarily disabled watch party link
              <Link
                to="/watchparty"
                className="group relative px-4 py-2 rounded-xl bg-gradient-to-r from-transparent via-white/5 to-transparent hover:from-accent/20 hover:via-accent/30 hover:to-primary/20 transition-all duration-300 font-semibold text-white hover:text-white border border-transparent hover:border-accent/30 backdrop-blur-sm"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span className="text-lg group-hover:scale-110 transition-transform duration-300">👥</span>
                  <span className="bg-gradient-to-r from-white to-gray-200 group-hover:from-accent group-hover:to-primary bg-clip-text text-transparent">
                    Watch Party
                  </span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-accent/10 via-primary/10 to-secondary/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>
              */}
              
              <Link
                to="/watchlist"
                className="group relative px-4 py-2 rounded-xl bg-gradient-to-r from-transparent via-white/5 to-transparent hover:from-accent/20 hover:via-accent/30 hover:to-secondary/20 transition-all duration-300 font-semibold text-white hover:text-white border border-transparent hover:border-accent/30 backdrop-blur-sm"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span className="text-lg group-hover:scale-110 transition-transform duration-300">❤️</span>
                  <span className="bg-gradient-to-r from-white to-gray-200 group-hover:from-accent group-hover:to-secondary bg-clip-text text-transparent">
                    Watchlist
                  </span>
                  {watchlistCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 flex items-center justify-center bg-red-500 text-white text-xs font-bold rounded-full shadow-lg animate-pulse">
                      {watchlistCount}
                    </span>
                  )}
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-accent/10 via-secondary/10 to-primary/10 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>
              
              <Link
                to="/donate"
                className="group relative px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 transition-all duration-300 font-semibold text-white hover:text-white border border-red-500/50 hover:border-red-400 backdrop-blur-sm shadow-lg shadow-red-500/20 hover:shadow-red-500/40"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <span className="text-lg group-hover:scale-110 transition-transform duration-300">💖</span>
                  <span className="text-white font-bold">
                    Donate
                  </span>
                </span>
                <div className="absolute inset-0 bg-gradient-to-r from-red-400/20 via-red-500/20 to-red-600/20 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </Link>
            </nav>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={toggleMobileMenu}
            className="lg:hidden p-3 rounded-xl bg-white/10 hover:bg-primary/20 transition-all duration-300 text-white border border-white/20 hover:border-primary/50 group"
            aria-label="Toggle mobile menu"
            aria-expanded={showMobileMenu}
          >
            <svg className="w-6 h-6 group-hover:scale-110 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {showMobileMenu ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
        {/* Search Bar - Hidden on Mobile, shown on Desktop */}
        <div className="pb-4 hidden lg:block">
          <div ref={searchRef} className="relative">
            <form onSubmit={handleSearch} className="relative">
              <input
                ref={inputRef}
                type="text"
                value={searchQuery}
                onChange={handleInputChange}
                onFocus={handleInputFocus}
                placeholder="Search for movies, TV shows..."
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all pr-20"
                style={{ contain: 'layout style', willChange: 'auto' }}
                autoComplete="off"
                spellCheck="false"
                enterKeyHint="search"
              />
              
              <button
                type="submit"
                className="absolute right-2 top-1/2 transform -translate-y-1/2 px-4 py-2 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-lg hover:scale-105 transition-transform text-sm"
              >
                Search
              </button>
            </form>
            
            {/* Search Suggestions Dropdown */}
            {showSuggestions && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-dark-secondary/95 backdrop-blur-lg border border-white/20 rounded-xl overflow-hidden shadow-2xl z-50">
                {isLoadingSuggestions ? (
                  <div className="p-4 text-center text-gray-400">
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
                  </div>
                ) : (
                  <ul className="max-h-64 overflow-y-auto">
                    {suggestions.map((suggestion, index) => (
                      <li key={index}>
                        <button
                          onClick={() => handleSuggestionClick(suggestion)}
                          className="w-full text-left px-4 py-3 hover:bg-white/10 transition-colors text-white border-b border-white/5 last:border-b-0 flex items-center gap-3"
                        >
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                          </svg>
                          <span>{suggestion}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </header>

    {/* Mobile Menu - COMPLETELY OUTSIDE header */}
    {showMobileMenu && (
        <div 
          className="lg:hidden w-full fixed left-0 right-0 bg-dark-secondary/98 backdrop-blur-lg border-b border-white/10 shadow-2xl"
          style={{
            top: '72px',
            zIndex: 45,
            maxHeight: 'calc(100vh - 72px)',
            overflowY: 'auto'
          }}
        >
          <div className="container mx-auto px-4 py-4">
            {/* Search Bar in Mobile Menu */}
            <div className="mb-4">
              <form onSubmit={handleSearch} className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleInputChange}
                  placeholder="Search movies, TV shows..."
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all pr-20"
                  style={{ contain: 'layout style', willChange: 'auto' }}
                  autoComplete="off"
                  spellCheck="false"
                  enterKeyHint="search"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 px-4 py-2 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-lg hover:scale-105 transition-transform text-sm"
                >
                  Search
                </button>
              </form>
            </div>

            <nav className="flex flex-col gap-2">
              <Link 
                to="/films" 
                onClick={() => setShowMobileMenu(false)}
                className="group relative px-4 py-3 rounded-xl bg-white/10 hover:bg-primary/20 transition-all duration-300 font-semibold text-white hover:text-white border border-white/20 hover:border-primary/50"
              >
                <span className="relative z-10 flex items-center gap-3">
                  <span className="text-xl">🎬</span>
                  <span className="text-white">
                    Films
                  </span>
                </span>
              </Link>
              
              <Link 
                to="/series" 
                onClick={() => setShowMobileMenu(false)}
                className="group relative px-4 py-3 rounded-xl bg-white/10 hover:bg-secondary/20 transition-all duration-300 font-semibold text-white hover:text-white border border-white/20 hover:border-secondary/50"
              >
                <span className="relative z-10 flex items-center gap-3">
                  <span className="text-xl">📺</span>
                  <span className="text-white">
                    Series
                  </span>
                </span>
              </Link>
              
              <Link 
                to="/anime" 
                onClick={() => setShowMobileMenu(false)}
                className="group relative px-4 py-3 rounded-xl bg-white/10 hover:bg-accent/20 transition-all duration-300 font-semibold text-white hover:text-white border border-white/20 hover:border-accent/50"
              >
                <span className="relative z-10 flex items-center gap-3">
                  <span className="text-xl">🎌</span>
                  <span className="text-white">
                    Anime
                  </span>
                </span>
              </Link>
              
              <Link
                to="/ai-chatbot"
                onClick={() => setShowMobileMenu(false)}
                className="group relative px-4 py-3 rounded-xl bg-white/10 hover:bg-primary/20 transition-all duration-300 font-semibold text-white hover:text-white border border-white/20 hover:border-primary/50"
              >
                <span className="relative z-10 flex items-center gap-3">
                  <span className="text-xl">🤖</span>
                  <span className="text-white">
                    AI Recommendation
                  </span>
                </span>
              </Link>
              
              <Link
                to="/blog"
                onClick={() => setShowMobileMenu(false)}
                className="group relative px-4 py-3 rounded-xl bg-white/10 hover:bg-secondary/20 transition-all duration-300 font-semibold text-white hover:text-white border border-white/20 hover:border-secondary/50"
              >
                <span className="relative z-10 flex items-center gap-3">
                  <span className="text-xl">📝</span>
                  <span className="text-white">
                    Blog
                  </span>
                </span>
              </Link>
              
              <Link
                to="/watchlist"
                onClick={() => setShowMobileMenu(false)}
                className="group relative px-4 py-3 rounded-xl bg-white/10 hover:bg-accent/20 transition-all duration-300 font-semibold text-white hover:text-white border border-white/20 hover:border-accent/50"
              >
                <span className="relative z-10 flex items-center gap-3">
                  <span className="text-xl">❤️</span>
                  <span className="text-white">
                    Watchlist
                  </span>
                  {watchlistCount > 0 && (
                    <span className="ml-auto min-w-[24px] h-6 px-2 flex items-center justify-center bg-red-500 text-white text-sm font-bold rounded-full shadow-lg animate-pulse">
                      {watchlistCount}
                    </span>
                  )}
                </span>
              </Link>

              {/* Temporarily disabled mobile watch party link
              <Link
                to="/watchparty"
                onClick={() => setShowMobileMenu(false)}
                className="group relative px-4 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 transition-all duration-300 font-semibold text-white hover:text-white border border-purple-500/50 hover:border-purple-400 backdrop-blur-sm shadow-lg shadow-purple-500/20 hover:shadow-purple-500/40"
              >
                <span className="relative z-10 flex items-center gap-3">
                  <span className="text-xl">👥</span>
                  <span className="text-white font-bold">
                    Watch Party
                  </span>
                </span>
              </Link>
              */}

              <Link
                to="/donate"
                onClick={() => setShowMobileMenu(false)}
                className="group relative px-4 py-3 rounded-xl bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 transition-all duration-300 font-semibold text-white hover:text-white border border-red-500/50 hover:border-red-400 backdrop-blur-sm shadow-lg shadow-red-500/20 hover:shadow-red-500/40"
              >
                <span className="relative z-10 flex items-center gap-3">
                  <span className="text-xl">💖</span>
                  <span className="text-white font-bold">
                    Donate
                  </span>
                </span>
              </Link>
            </nav>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
