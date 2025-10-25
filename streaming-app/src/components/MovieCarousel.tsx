import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Movie } from '../types/Movie';
import { TVSeries } from '../types/Series';
import { watchlistService } from '../services/watchlistService';

interface MovieCarouselProps {
  title: string;
  content: (Movie | TVSeries)[];
  cardSize?: 'small' | 'medium' | 'large';
  showNumbers?: boolean;
}

const MovieCarousel: React.FC<MovieCarouselProps> = ({
  title,
  content,
  cardSize = 'medium',
  showNumbers = false,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [watchlistItems, setWatchlistItems] = useState<Set<string>>(() => {
    // Initialize watchlist state
    const watchlist = watchlistService.getWatchlist();
    return new Set(watchlist.map(item => `${item.type}-${item.id}`));
  });

  
  const getCardDimensions = () => {
    switch (cardSize) {
      case 'small':
        return { width: 'w-[120px]', height: 'h-[180px]' };
      case 'large':
        return { width: 'w-[320px]', height: 'h-[192px]' };
      case 'medium':
      default:
        return { width: 'w-[160px]', height: 'h-[240px]' };
    }
  };

  const { width, height } = getCardDimensions();

  // Mouse drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollContainerRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
    
    // Lock vertical scrolling
    document.body.style.overflow = 'hidden';
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    // Restore vertical scrolling
    document.body.style.overflow = '';
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    // Restore vertical scrolling
    document.body.style.overflow = '';
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollContainerRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 2; // Scroll speed multiplier
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
  };

  // Touch handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!scrollContainerRef.current) return;
    setIsDragging(true);
    setStartX(e.touches[0].pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
    
    // Lock vertical scrolling on mobile
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !scrollContainerRef.current) return;
    
    // Prevent vertical scroll while dragging horizontally
    e.preventDefault();
    
    const x = e.touches[0].pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    // Restore vertical scrolling on mobile
    document.body.style.overflow = '';
    document.body.style.touchAction = '';
  };

  // Toggle watchlist
  const handleWatchlistToggle = (e: React.MouseEvent, item: Movie | TVSeries) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation(); // Stop event bubbling
    
    // Ensure type is defined
    const itemType: 'movie' | 'tv' = item.type || 'movie';
    const key = `${itemType}-${item.id}`;
    const isInWatchlist = watchlistItems.has(key);
    const itemId = typeof item.id === 'string' ? parseInt(item.id) : item.id;
    
    if (isInWatchlist) {
      watchlistService.removeFromWatchlist(itemId, itemType);
      setWatchlistItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(key);
        return newSet;
      });
    } else {
      watchlistService.addToWatchlist({
        id: itemId,
        title: item.title,
        type: itemType,
        posterPath: item.poster,
        rating: 'rating' in item ? (item.rating as number) : undefined,
        releaseDate: 'releaseDate' in item ? String(item.releaseDate) : undefined,
        overview: 'overview' in item ? String(item.overview) : undefined,
      });
      setWatchlistItems(prev => new Set(prev).add(key));
    }
  };

  if (!content || content.length === 0) {
    return null;
  }

  return (
    <div className="mb-12 relative select-none">
      <h2 className="text-3xl font-bold text-white mb-6 px-4">{title}</h2>

      {/* Smooth Drag & Swipe Carousel */}
      <div className="w-full overflow-hidden">
        <div
          ref={scrollContainerRef}
          className={`flex overflow-x-scroll scrollbar-hide px-4 space-x-4 pb-4 ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
            WebkitOverflowScrolling: 'touch',
            scrollBehavior: isDragging ? 'auto' : 'smooth',
          }}
          onMouseDown={handleMouseDown}
          onMouseLeave={handleMouseLeave}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {content.map((item, index) => (
            <Link
              key={item.id}
              to={item.type === 'movie' ? `/movie/${item.id}` : `/series/${item.id}`}
              className={`flex-shrink-0 relative rounded-lg overflow-hidden shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-105 isolate block ${width} ${height} image-container`}
              style={{
                contain: 'layout style paint',
                aspectRatio: cardSize === 'large' ? '16/9' : '2/3'
              }}
              draggable={false}
              onClick={(e) => {
                // Prevent navigation if user was dragging
                if (isDragging) {
                  e.preventDefault();
                }
              }}
            >
              {/* Number Overlay for Top 10 */}
              {showNumbers && (
                <div className="absolute -left-2 -top-2 w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white font-black text-xl z-10 border-2 border-dark-secondary">
                  {index + 1}
                </div>
              )}

              <div className="relative w-full h-full bg-gray-800 overflow-hidden">
                {/* Optimized skeleton loader */}
                <div className="absolute inset-0 bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"></div>

                {/* Optimized image with lazy loading */}
                <img
                  src={item.poster}
                  alt={item.title}
                  className="w-full h-full object-cover pointer-events-none transition-opacity duration-300 ease-in-out"
                  draggable={false}
                  loading="lazy"
                  decoding="async"
                  style={{
                    contain: 'layout style paint',
                    willChange: 'auto',
                    transform: 'translateZ(0)',
                    opacity: '0',
                  }}
                  onLoad={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.opacity = '1';
                    // Hide skeleton loader
                    const skeleton = target.previousElementSibling as HTMLElement;
                    if (skeleton) {
                      skeleton.style.display = 'none';
                    }
                  }}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    const skeleton = target.previousElementSibling as HTMLElement;

                    // Enhanced fallback with better placeholder
                    target.src = `data:image/svg+xml;base64,${btoa(`
                      <svg width="160" height="240" viewBox="0 0 160 240" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect width="160" height="240" fill="#1f2937"/>
                        <rect x="20" y="80" width="120" height="80" rx="8" fill="#374151"/>
                        <circle cx="80" cy="100" r="16" fill="#6b7280"/>
                        <text x="80" y="130" text-anchor="middle" fill="#9ca3af" font-family="Arial, sans-serif" font-size="10" font-weight="bold">NO POSTER</text>
                        <text x="80" y="145" text-anchor="middle" fill="#6b7280" font-family="Arial, sans-serif" font-size="8">${item.title?.substring(0, 20) || 'Untitled'}</text>
                      </svg>
                    `)}`;

                    // Hide skeleton loader on error too
                    if (skeleton) {
                      skeleton.style.display = 'none';
                    }
                  }}
                />
              </div>

              {/* Overlay for Play Button and Type */}
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                <div className="bg-primary/80 rounded-full p-3">
                  <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
              </div>

              {/* Content Type Badge */}
              <div className="absolute bottom-2 right-2 bg-dark-secondary/80 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-md pointer-events-none">
                {item.type === 'movie' ? 'Movie' : 'Series'}
              </div>

              {/* Watchlist Button */}
              <button
                onClick={(e) => handleWatchlistToggle(e, item)}
                className="absolute top-2 right-2 bg-dark-secondary/90 backdrop-blur-sm p-2 rounded-full hover:bg-dark-secondary transition-all duration-300 hover:scale-110 z-20 pointer-events-auto group"
                aria-label={watchlistItems.has(`${item.type}-${item.id}`) ? 'Remove from watchlist' : 'Add to watchlist'}
              >
                {watchlistItems.has(`${item.type}-${item.id}`) ? (
                  // Filled heart (in watchlist)
                  <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                  </svg>
                ) : (
                  // Outline heart (not in watchlist)
                  <svg className="w-5 h-5 text-white group-hover:text-red-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                  </svg>
                )}
              </button>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MovieCarousel;