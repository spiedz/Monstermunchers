import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Sparkles, Ghost } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Movie } from '../types/Movie';

interface HalloweenCarouselProps {
  movies?: Movie[];
  title?: string;
  autoPlay?: boolean;
  interval?: number;
}

/**
 * Halloween Themed Carousel
 * Features spooky animations, Halloween decorations, and festive styling
 */
export const HalloweenCarousel: React.FC<HalloweenCarouselProps> = ({
  movies = [],
  title = "🎃 Halloween Spooktacular 🎃",
  autoPlay = true,
  interval = 5000
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const navigate = useNavigate();

  // Auto-play functionality
  useEffect(() => {
    if (!autoPlay || isPaused || movies.length === 0) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % movies.length);
    }, interval);

    return () => clearInterval(timer);
  }, [autoPlay, isPaused, interval, movies.length]);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + movies.length) % movies.length);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % movies.length);
  };

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  const handleMovieClick = (movie: Movie) => {
    navigate(`/movie/${movie.tmdbId || movie.id}/${encodeURIComponent(movie.title.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-'))}`);
  };

  if (movies.length === 0) {
    return (
      <div className="w-full py-12">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 mb-4">
            <Ghost className="w-8 h-8 text-orange-400 animate-bounce" />
          </div>
          <h3 className="text-2xl font-bold text-orange-400 mb-2">👻 No Halloween Movies Yet 👻</h3>
          <p className="text-gray-400">Check back soon for spooky additions!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-8 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Floating Bats */}
        <div className="absolute top-4 left-10 animate-pulse">
          <span className="text-2xl text-orange-600 opacity-30">🦇</span>
        </div>
        <div className="absolute top-8 right-16 animate-pulse" style={{ animationDelay: '1s' }}>
          <span className="text-xl text-orange-500 opacity-30">🦇</span>
        </div>
        <div className="absolute bottom-4 left-24 animate-pulse" style={{ animationDelay: '2s' }}>
          <span className="text-lg text-orange-700 opacity-30">🦇</span>
        </div>

        {/* Floating Ghosts */}
        <div className="absolute top-12 right-32 animate-bounce" style={{ animationDelay: '0.5s' }}>
          <Ghost className="w-8 h-8 text-gray-500 opacity-20" />
        </div>
        <div className="absolute bottom-8 left-16 animate-bounce" style={{ animationDelay: '1.5s' }}>
          <Ghost className="w-6 h-6 text-gray-400 opacity-20" />
        </div>
      </div>

      {/* Section Header */}
      <div className="text-center mb-8 relative">
        <h2 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-red-500 to-purple-600 relative">
          <span className="relative z-10">{title}</span>
          {/* Glowing Effect */}
          <span className="absolute inset-0 text-orange-400 blur-xl animate-pulse opacity-50"></span>
          {/* Sparkles */}
          <Sparkles className="absolute -top-2 -right-2 w-6 h-6 text-yellow-400 animate-spin" />
          <Sparkles className="absolute -bottom-2 -left-2 w-5 h-5 text-purple-400 animate-spin" style={{ animationDelay: '0.5s' }} />
        </h2>
        <p className="text-gray-300 mt-4 text-lg">Get ready for a thrilling marathon of spine-chilling classics!</p>
      </div>

      {/* Carousel Container */}
      <div className="relative max-w-7xl mx-auto px-4">
        <div
          className="relative overflow-hidden rounded-2xl"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Main Carousel */}
          <div className="flex transition-transform duration-500 ease-in-out">
            {movies.map((movie, index) => {
              const isActive = index === currentIndex;
              const offset = index - currentIndex;
              const zIndex = movies.length - Math.abs(offset);

              return (
                <div
                  key={movie.id}
                  className={`flex-shrink-0 w-full transition-all duration-500 ease-in-out cursor-pointer ${
                    isActive ? 'scale-100 opacity-100' : 'scale-90 opacity-50'
                  }`}
                  style={{
                    transform: `translateX(${offset * 100}%)`,
                    zIndex: zIndex,
                    position: offset === 0 ? 'relative' : 'absolute',
                    left: offset === 0 ? 'auto' : `${offset * 100}%`
                  }}
                  onClick={() => handleMovieClick(movie)}
                >
                  <div className="relative group">
                    {/* Movie Card */}
                    <div className="relative aspect-video overflow-hidden rounded-2xl bg-gradient-to-br from-orange-900/20 to-red-900/20 border border-orange-500/30 hover:border-orange-400/50 transition-all duration-300">
                      {/* Movie Poster */}
                      <img
                        src={movie.poster || '/movie-posters-collection.jpg'}
                        alt={movie.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/movie-posters-collection.jpg';
                        }}
                      />

                      {/* Spooky Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
                        {/* Halloween Decorations */}
                        <div className="absolute top-4 left-4">
                          <div className="flex items-center space-x-2">
                            <span className="text-2xl">🎃</span>
                            <span className="text-yellow-400 text-sm font-bold">SPOOKY</span>
                          </div>
                        </div>

                        {/* Rating Badge */}
                        {movie.rating && (
                          <div className="absolute top-4 right-4">
                            <div className="bg-red-600/90 backdrop-blur-sm px-3 py-1 rounded-full">
                              <span className="text-white text-sm font-bold">⭐ {movie.rating}/10</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Movie Info */}
                      <div className="absolute bottom-0 left-0 right-0 p-6">
                        <h3 className="text-white text-xl md:text-2xl font-bold mb-2 line-clamp-2 group-hover:text-orange-300 transition-colors">
                          {movie.title}
                        </h3>

                        {/* Year and Duration */}
                        <div className="flex items-center space-x-4 text-gray-300 text-sm mb-3">
                          {movie.year && (
                            <span className="flex items-center">
                              <span className="mr-1">📅</span>
                              {movie.year}
                            </span>
                          )}
                          {movie.duration && (
                            <span className="flex items-center">
                              <span className="mr-1">⏱️</span>
                              {movie.duration}
                            </span>
                          )}
                        </div>

                        {/* Watch Button */}
                        <button className="w-full bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white font-bold py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 flex items-center justify-center space-x-2">
                          <span>🎬</span>
                          <span>Watch Now</span>
                          <span>👻</span>
                        </button>
                      </div>

                      {/* Hover Effect */}
                      <div className="absolute inset-0 bg-gradient-to-br from-orange-500/20 to-red-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    </div>

                    {/* Floating Halloween Elements for Active Slide */}
                    {isActive && (
                      <>
                        <div className="absolute -top-2 -right-2 w-8 h-8 text-yellow-400 animate-bounce">
                          🎃
                        </div>
                        <div className="absolute -bottom-2 -left-2 w-6 h-6 text-purple-400 animate-bounce" style={{ animationDelay: '0.3s' }}>
                          👻
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Navigation Buttons */}
          <button
            onClick={goToPrevious}
            className="absolute left-4 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full transition-all duration-300 transform hover:scale-110 z-20 backdrop-blur-sm border border-orange-500/30"
            aria-label="Previous movie"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <button
            onClick={goToNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/80 text-white p-3 rounded-full transition-all duration-300 transform hover:scale-110 z-20 backdrop-blur-sm border border-orange-500/30"
            aria-label="Next movie"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>

        {/* Dots Navigation */}
        <div className="flex justify-center items-center space-x-2 mt-6">
          {movies.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`transition-all duration-300 ${
                index === currentIndex
                  ? 'w-8 h-3 bg-gradient-to-r from-orange-400 to-red-600 rounded-full'
                  : 'w-3 h-3 bg-gray-600 hover:bg-gray-500 rounded-full'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Halloween Border Decoration */}
      <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-r from-orange-500 via-red-500 to-purple-600 opacity-30" />
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-400 via-red-400 to-purple-500 animate-pulse" />
    </div>
  );
};

export default HalloweenCarousel;