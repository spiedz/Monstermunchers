/**
 * Mobile Bottom Navigation
 * Fixed bottom navigation bar for mobile devices
 * Provides quick access to main sections
 */

import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Search, Film, Tv, Bookmark } from 'lucide-react';

const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const [watchlistCount, setWatchlistCount] = useState(0);

  // Load watchlist count
  useEffect(() => {
    const loadWatchlistCount = () => {
      try {
        const watchlist = JSON.parse(localStorage.getItem('watchlist') || '[]');
        setWatchlistCount(watchlist.length);
      } catch (error) {
        setWatchlistCount(0);
      }
    };

    loadWatchlistCount();

    // Listen for watchlist updates
    const handleWatchlistUpdate = () => {
      loadWatchlistCount();
    };

    window.addEventListener('watchlistUpdated', handleWatchlistUpdate);
    window.addEventListener('storage', loadWatchlistCount);

    return () => {
      window.removeEventListener('watchlistUpdated', handleWatchlistUpdate);
      window.removeEventListener('storage', loadWatchlistCount);
    };
  }, []);

  // Check if current route is active
  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  // Navigation items
  const navItems = [
    {
      path: '/',
      icon: Home,
      label: 'Home',
      exact: true
    },
    {
      path: '/search',
      icon: Search,
      label: 'Search'
    },
    {
      path: '/films',
      icon: Film,
      label: 'Movies'
    },
    {
      path: '/series',
      icon: Tv,
      label: 'Series'
    },
    {
      path: '/watchlist',
      icon: Bookmark,
      label: 'Watchlist',
      badge: watchlistCount
    }
  ];

  return (
    <>
      {/* Spacer to prevent content from being hidden behind fixed nav */}
      <div className="h-16 md:hidden" />

      {/* Fixed bottom navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 bg-dark/95 backdrop-blur-lg border-t border-gray-800 md:hidden z-50 safe-area-bottom"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex justify-around items-center h-16 px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`
                  flex flex-col items-center justify-center relative
                  flex-1 h-full
                  transition-all duration-200
                  ${active
                    ? 'text-primary'
                    : 'text-gray-400 active:text-gray-300'
                  }
                `}
              >
                {/* Icon container */}
                <div className="relative">
                  <Icon
                    size={24}
                    className={`
                      transition-transform duration-200
                      ${active ? 'scale-110' : ''}
                    `}
                    strokeWidth={active ? 2.5 : 2}
                  />

                  {/* Badge for watchlist count */}
                  {item.badge !== undefined && item.badge > 0 && (
                    <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
                      {item.badge > 99 ? '99+' : item.badge}
                    </div>
                  )}

                  {/* Active indicator dot */}
                  {active && (
                    <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-primary rounded-full" />
                  )}
                </div>

                {/* Label */}
                <span
                  className={`
                    text-xs mt-1 font-medium
                    ${active ? 'text-primary' : 'text-gray-400'}
                  `}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default MobileBottomNav;
