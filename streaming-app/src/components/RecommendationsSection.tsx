import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Movie } from '../types/Movie';
import { TVSeries } from '../types/Series';
import { getRecommendedMovies, getRecommendedTVShows, getMovieCollection } from '../services/recommendationsService';
import { generatePosterSrcSet, getPosterSizes } from '../utils/imageUtils';
import { getMovieUrl, getSeriesUrl } from '../utils/urlUtils';

interface RecommendationsSectionProps {
  movieId?: string;
  type: 'movie' | 'tv';
  title?: string;
}

const RecommendationsSection: React.FC<RecommendationsSectionProps> = ({ movieId, type, title }) => {
  const [recommendations, setRecommendations] = useState<(Movie | TVSeries)[]>([]);
  const [collection, setCollection] = useState<{ collectionName: string; movies: Movie[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const collectionScrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [activeCarousel, setActiveCarousel] = useState<'recommendations' | 'collection'>('recommendations');

  useEffect(() => {
    const loadRecommendations = async () => {
      try {
        setLoading(true);
        
        // Load recommendations
        if (type === 'movie') {
          const [recs, coll] = await Promise.all([
            getRecommendedMovies(movieId),
            movieId ? getMovieCollection(movieId) : Promise.resolve(null)
          ]);
          setRecommendations(recs);
          setCollection(coll);
          console.log('🎬 RecommendationsSection - Loaded', recs.length, 'recommendations');
          if (coll) {
            console.log('🎬 RecommendationsSection - Found collection:', coll.collectionName, 'with', coll.movies.length, 'movies');
          }
        } else {
          const recs = await getRecommendedTVShows(movieId);
          setRecommendations(recs);
          console.log('🎬 RecommendationsSection - Loaded', recs.length, 'TV show recommendations');
        }
      } catch (error) {
        console.error('❌ RecommendationsSection - Error loading recommendations:', error);
      } finally {
        setLoading(false);
      }
    };

    loadRecommendations();
  }, [movieId, type]);

  // Mouse drag handlers
  const handleMouseDown = (e: React.MouseEvent, carouselType: 'recommendations' | 'collection') => {
    const ref = carouselType === 'recommendations' ? scrollContainerRef : collectionScrollRef;
    if (!ref.current) return;
    setActiveCarousel(carouselType);
    setIsDragging(true);
    setStartX(e.pageX - ref.current.offsetLeft);
    setScrollLeft(ref.current.scrollLeft);
    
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
    if (!isDragging) return;
    e.preventDefault();
    const ref = activeCarousel === 'recommendations' ? scrollContainerRef : collectionScrollRef;
    if (!ref.current) return;
    const x = e.pageX - ref.current.offsetLeft;
    const walk = (x - startX) * 2;
    ref.current.scrollLeft = scrollLeft - walk;
  };

  // Touch handlers
  const handleTouchStart = (e: React.TouchEvent, carouselType: 'recommendations' | 'collection') => {
    const ref = carouselType === 'recommendations' ? scrollContainerRef : collectionScrollRef;
    if (!ref.current) return;
    setActiveCarousel(carouselType);
    setIsDragging(true);
    setStartX(e.touches[0].pageX - ref.current.offsetLeft);
    setScrollLeft(ref.current.scrollLeft);
    
    // Lock vertical scrolling on mobile
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    
    // Note: preventDefault() removed - CSS touch-action handles this now
    
    const ref = activeCarousel === 'recommendations' ? scrollContainerRef : collectionScrollRef;
    if (!ref.current) return;
    const x = e.touches[0].pageX - ref.current.offsetLeft;
    const walk = (x - startX) * 2;
    ref.current.scrollLeft = scrollLeft - walk;
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    // Restore vertical scrolling on mobile
    document.body.style.overflow = '';
    document.body.style.touchAction = '';
  };

  if (loading) {
    return (
      <div className="mb-12">
        <h3 className="text-2xl font-bold text-white mb-6">🎯 Loading Recommendations...</h3>
        <div className="flex space-x-4 overflow-x-auto scrollbar-hide">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="w-[160px] h-[240px] bg-dark-secondary/50 rounded-lg animate-pulse flex-shrink-0" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {/* Franchise/Collection Section */}
      {collection && collection.movies.length > 0 && (
        <div className="select-none">
          <h3 className="text-2xl font-bold text-white mb-2">
            🎬 {collection.collectionName}
          </h3>
          <p className="text-gray-400 mb-6">
            {collection.movies.length} {collection.movies.length === 1 ? 'movie' : 'movies'} in this collection
          </p>

          {/* Collection Carousel */}
          <div className="w-full overflow-hidden">
            <div
              ref={collectionScrollRef}
              className={`flex overflow-x-scroll scrollbar-hide space-x-4 pb-4 px-2 ${
                isDragging && activeCarousel === 'collection' ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                WebkitOverflowScrolling: 'touch',
                scrollBehavior: isDragging ? 'auto' : 'smooth',
              }}
              onMouseDown={(e) => handleMouseDown(e, 'collection')}
              onMouseLeave={handleMouseLeave}
              onMouseUp={handleMouseUp}
              onMouseMove={handleMouseMove}
              onTouchStart={(e) => handleTouchStart(e, 'collection')}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {collection.movies.map((item) => (
                <Link
                  key={item.id}
                  to={item.type === 'movie' ? getMovieUrl(item.id, item.title) : getSeriesUrl(item.id, item.title)}
                  className="flex-shrink-0 relative rounded-lg overflow-hidden shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-105 isolate block w-[160px] h-[240px]"
                  draggable={false}
                  onClick={(e) => {
                    if (isDragging) {
                      e.preventDefault();
                    }
                  }}
                >
                  <img
                    src={item.poster}
                    srcSet={generatePosterSrcSet(item.poster)}
                    sizes={getPosterSizes('medium')}
                    alt={item.title}
                    className="w-full h-full object-cover pointer-events-none"
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwIiBoZWlnaHQ9IjI0MCIgdmlld0JveD0iMCAwIDE2MCAyNDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxNjAiIGhlaWdodD0iMjQwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjgwIiB5PSIxMjAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiM5NEEzQjgiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxMiI+Tm8gSW1hZ2U8L3RleHQ+Cjwvc3ZnPgo=';
                    }}
                  />

                  {/* Overlay */}
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                    <div className="bg-primary/80 rounded-full p-3">
                      <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>

                  {/* Movie Title */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-3 pointer-events-none">
                    <p className="text-white text-xs font-semibold line-clamp-2">{item.title}</p>
                    {item.year && (
                      <p className="text-gray-300 text-xs">{item.year}</p>
                    )}
                  </div>

                  {/* Rating Badge */}
                  <div className="absolute top-2 left-2 bg-primary/80 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-md flex items-center gap-1 pointer-events-none">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span>{item.rating.toFixed(1)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Similar/Recommended Section */}
      {recommendations && recommendations.length > 0 && (
        <div className="select-none">
          <h3 className="text-2xl font-bold text-white mb-2">
            🎯 {title || (collection ? 'More Like This' : 'We Recommend')}
          </h3>
          <p className="text-gray-400 mb-6">
            {type === 'movie' ? 'Similar movies you might enjoy' : 'Similar shows you might like'}
          </p>

          {/* Recommendations Carousel */}
          <div className="w-full overflow-hidden">
            <div
              ref={scrollContainerRef}
              className={`flex overflow-x-scroll scrollbar-hide space-x-4 pb-4 px-2 ${
                isDragging && activeCarousel === 'recommendations' ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                WebkitOverflowScrolling: 'touch',
                scrollBehavior: isDragging ? 'auto' : 'smooth',
              }}
              onMouseDown={(e) => handleMouseDown(e, 'recommendations')}
              onMouseLeave={handleMouseLeave}
              onMouseUp={handleMouseUp}
              onMouseMove={handleMouseMove}
              onTouchStart={(e) => handleTouchStart(e, 'recommendations')}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              {recommendations.map((item) => (
                <Link
                  key={item.id}
                  to={item.type === 'movie' ? getMovieUrl(item.id, item.title) : getSeriesUrl(item.id, item.title)}
                  className="flex-shrink-0 relative rounded-lg overflow-hidden shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-105 isolate block w-[160px] h-[240px]"
                  draggable={false}
                  onClick={(e) => {
                    if (isDragging) {
                      e.preventDefault();
                    }
                  }}
                >
                  <img
                    src={item.poster}
                    srcSet={generatePosterSrcSet(item.poster)}
                    sizes={getPosterSizes('medium')}
                    alt={item.title}
                    className="w-full h-full object-cover pointer-events-none"
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYwIiBoZWlnaHQ9IjI0MCIgdmlld0JveD0iMCAwIDE2MCAyNDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxNjAiIGhlaWdodD0iMjQwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjgwIiB5PSIxMjAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IiM5NEEzQjgiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxMiI+Tm8gSW1hZ2U8L3RleHQ+Cjwvc3ZnPgo=';
                    }}
                  />

                  {/* Overlay */}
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

                  {/* Rating Badge */}
                  <div className="absolute top-2 left-2 bg-primary/80 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-md flex items-center gap-1 pointer-events-none">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span>{item.rating.toFixed(1)}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !collection && (!recommendations || recommendations.length === 0) && (
        <div className="text-center py-12">
          <p className="text-gray-400">No recommendations available at this time.</p>
        </div>
      )}
    </div>
  );
};

export default RecommendationsSection;