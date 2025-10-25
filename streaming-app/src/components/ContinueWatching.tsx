/**
 * Continue Watching Component
 * Displays user's recently watched content with progress indicators in a beautiful carousel
 */

import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { enhancedWatchProgressService } from '../services/enhancedWatchProgressService';
import { createSlug } from '../utils/urlUtils';

interface WatchProgress {
  movieId: string;
  movieTitle: string;
  type: 'movie' | 'tv';
  currentTime: number;
  duration: number;
  progress: number;
  lastWatched: number;
  season?: number;
  episode?: number;
  episodeTitle?: string;
  source: string;
  posterUrl?: string;
  backdropUrl?: string;
}

interface ContinueWatchingProps {
  limit?: number;
  showTitle?: boolean;
  className?: string;
}

const ContinueWatching: React.FC<ContinueWatchingProps> = ({ 
  limit = 10, 
  showTitle = true,
  className = '' 
}) => {
  const navigate = useNavigate();
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [continueWatching, setContinueWatching] = useState<WatchProgress[]>(
    enhancedWatchProgressService.getContinueWatching(limit)
  );

  const loadContinueWatching = () => {
    const watchingData = enhancedWatchProgressService.getContinueWatching(limit);
    setContinueWatching(watchingData);
  };

  // Drag and scroll handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollContainerRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollContainerRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    document.body.style.overflow = '';
    document.body.style.touchAction = '';
  };

  const handleMouseLeave = () => {
    if (isDragging) {
      setIsDragging(false);
      document.body.style.overflow = '';
      document.body.style.touchAction = '';
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!scrollContainerRef.current) return;
    setIsDragging(true);
    setStartX(e.touches[0].pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !scrollContainerRef.current) return;
    // Note: preventDefault() removed - CSS touch-action handles this now
    const x = e.touches[0].pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    document.body.style.overflow = '';
    document.body.style.touchAction = '';
  };

  const handleItemClick = (item: WatchProgress, e: React.MouseEvent) => {
    // Prevent navigation if user was dragging
    if (isDragging) {
      e.preventDefault();
      return;
    }

    // Navigate to the content with SEO-friendly URLs
    if (item.type === 'tv' && item.season && item.episode) {
      const slug = createSlug(item.movieTitle);
      navigate(`/series/${item.movieId}-${slug}?season=${item.season}&episode=${item.episode}&autoplay=true`);
    } else {
      const slug = createSlug(item.movieTitle);
      navigate(`/movie/${item.movieId}-${slug}?autoplay=true`);
    }
  };

  const handleRemove = (item: WatchProgress, e: React.MouseEvent) => {
    e.stopPropagation();
    enhancedWatchProgressService.clearProgress(item.movieId, item.season, item.episode);
    loadContinueWatching(); // Refresh the list
  };

  const formatTimeAgo = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  if (continueWatching.length === 0) {
    return null; // Don't show section if no content
  }

    return (
    <div className={`mb-8 ${className}`}>
      {/* Section Header */}
      {showTitle && (
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Continue Watching
            </h2>
            <p className="text-sm text-gray-400 mt-1">Pick up where you left off</p>
          </div>
          <button
            onClick={() => {
              enhancedWatchProgressService.clearAllProgress();
              loadContinueWatching();
            }}
            className="text-xs text-gray-400 hover:text-white transition-colors"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Carousel */}
      <div
        ref={scrollContainerRef}
        className={`flex gap-4 overflow-x-auto scrollbar-hide pb-4 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {continueWatching.map((item) => (
          <div
            key={`${item.movieId}-${item.season}-${item.episode}-${item.lastWatched}`}
            className="flex-shrink-0 w-64 group cursor-pointer"
            onClick={(e) => handleItemClick(item, e)}
          >
            <div className="relative rounded-xl overflow-hidden bg-gradient-to-br from-gray-800 to-gray-900 border border-white/10 hover:border-primary/50 transition-all duration-300 hover:scale-105 shadow-xl">
              {/* Movie/Series Backdrop Image */}
              <div className="relative aspect-video bg-gradient-to-br from-primary/20 to-secondary/20">
                {item.backdropUrl && (
                  <img
                    src={item.backdropUrl}
                    alt={item.movieTitle}
                    className="absolute inset-0 w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                    }}
                  />
                )}
                {/* Play Button Overlay */}
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/60 transition-colors">
                  <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                    <svg className="w-8 h-8 text-black ml-1" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-gray-700">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-300"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>

                {/* Remove Button - Always visible, especially on mobile */}
                <button
                  onClick={(e) => handleRemove(item, e)}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/80 hover:bg-red-500 flex items-center justify-center transition-all z-10 shadow-lg border border-white/20 hover:border-red-400 hover:scale-110 active:scale-95"
                  title="Remove from Continue Watching"
                  aria-label="Remove from Continue Watching"
                >
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>

                {/* Type Badge */}
                <div className="absolute top-2 left-2 px-2 py-1 bg-black/80 rounded-md text-xs font-semibold text-white backdrop-blur-sm">
                  {item.type === 'tv' ? 'TV' : 'MOVIE'}
                </div>
              </div>

              {/* Content Info */}
              <div className="p-3 bg-gradient-to-b from-gray-900/50 to-gray-900">
                <h3 className="text-white font-semibold text-sm mb-1 line-clamp-1 group-hover:text-primary transition-colors">
                  {item.movieTitle}
                </h3>
                
                {item.type === 'tv' && item.season && item.episode && (
                  <p className="text-xs text-gray-400 mb-2 line-clamp-1">
                    S{item.season}E{item.episode}
                    {item.episodeTitle && ` - ${item.episodeTitle}`}
                  </p>
                )}

                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-primary font-semibold flex items-center gap-1">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 1.414L10.586 9H7a1 1 0 100 2h3.586l-1.293 1.293a1 1 0 101.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                    </svg>
                    {Math.round(item.progress)}% watched
                  </span>
                  <span className="text-gray-500">
                    {formatTimeAgo(item.lastWatched)}
                  </span>
                </div>

                {item.duration > 0 && (
                  <div className="flex items-center gap-1 text-xs text-gray-400">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {formatTime(item.duration - item.currentTime)} remaining
                  </div>
                )}
              </div>
            </div>
            </div>
          ))}
        </div>
      </div>
    );
};

export default ContinueWatching;




