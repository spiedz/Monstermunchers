import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Movie } from '../types/Movie';
import { fetchMovieDetailsMobile } from '../services/mobileOptimizedService';
import SimpleVideoPlayer from '../components/SimpleVideoPlayer';
import RecommendationsSection from '../components/RecommendationsSection';
import CommentsSection from '../components/CommentsSection';
import SupportBanner from '../components/SupportBanner';
import SEO from '../components/SEO';
import EnhancedSEO from '../components/EnhancedSEO';
import VpnAffiliateBanner from '../components/VpnAffiliateBanner';
import ContinueWatching from '../components/ContinueWatching';
import ReviewSystem from '../components/ReviewSystem';
import StarRating from '../components/StarRating';
import TrailerSection from '../components/TrailerSection';
import ShareButton from '../components/ShareButton';
import Breadcrumb from '../components/Breadcrumb';
import { generateMovieStructuredData, generateBreadcrumbStructuredData } from '../utils/structuredData';
import { generateUniqueMovieDescription, generateSEOKeywords, generateShortDescription } from '../utils/descriptionGenerator';
import { scrollToTop } from '../utils/scrollToTop';
import { enhancedWatchProgressService } from '../services/enhancedWatchProgressService';
import { analyticsService } from '../services/analyticsService';
import { extractId } from '../utils/urlUtils';
import { watchlistService } from '../services/watchlistService';
import { videoSourceService } from '../services/videoSourceService';

const MovieDetailPage: React.FC = () => {
  const { id: idParam } = useParams<{ id: string }>();
  const id = extractId(idParam || ''); // Extract numeric ID from slug
  const navigate = useNavigate();
  const [movie, setMovie] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoadingMovie, setIsLoadingMovie] = useState(false);
  const [lastLoadedId, setLastLoadedId] = useState<string | null>(null);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [streamingSources, setStreamingSources] = useState<any[]>([]);

  const loadMovieDetails = useCallback(async (movieId: string) => {
    try {
      setIsLoadingMovie(true);
      setLoading(true);
      setError(null);
      setLastLoadedId(movieId);
      if (process.env.NODE_ENV === 'development') {
        console.log('🎬 MovieDetailPage - Loading movie details for:', movieId);
      }
      
      // Use mobile-optimized service for all devices (it actually works)
      const movieData = await fetchMovieDetailsMobile(movieId);
        
      if (process.env.NODE_ENV === 'development') {
        console.log('🎬 MovieDetailPage - Received movie data:', movieData);
      }
      if (movieData) {
        if (process.env.NODE_ENV === 'development') {
          console.log('🎬 MovieDetailPage - Setting movie with poster:', movieData.poster);
          console.log('🎬 MovieDetailPage - Setting movie with backdrop:', movieData.backdrop);
        }
        setMovie(movieData);
        // Check if in watchlist
        setIsInWatchlist(watchlistService.isInWatchlist(parseInt(movieId), 'movie'));
        // Load streaming sources
        const sources = await getStreamingSources(movieData);
        if (process.env.NODE_ENV === 'development') {
          console.log('%c🎬 MOVIE SOURCES DEBUG', 'background: #222; color: #bada55; font-size: 16px; font-weight: bold; padding: 4px;');
          console.log('📊 Generated streaming sources:', sources);
          console.log('📊 Sources count:', sources.length);
          console.table(sources.map(s => ({ Provider: s.provider, Name: s.name, URL: s.url.substring(0, 50) + '...' })));
        }
        setStreamingSources(sources);
      } else {
        setError('Movie not found');
      }
    } catch (err) {
      setError('Failed to load movie details. Please try again.');
      console.error('Error loading movie details:', err);
    } finally {
      setLoading(false);
      setIsLoadingMovie(false);
    }
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 MovieDetailPage useEffect - id:', id);
      console.log('🎬 MovieDetailPage - Current URL:', window.location.href);
    }
    
    // Scroll to top when component mounts or ID changes
    scrollToTop();
    
    if (id && id !== lastLoadedId && !isLoadingMovie) {
      loadMovieDetails(id);
    }
  }, [id, lastLoadedId, isLoadingMovie, loadMovieDetails]);

  const renderStars = (rating: number) => {
    const safeRating = typeof rating === 'number' ? rating : 0;
    const stars = Math.floor(safeRating / 2);
    return '★'.repeat(stars);
  };

  // Prepare streaming sources for the embedded player
  const getStreamingSources = async (movieData?: Movie) => {
    const currentMovie = movieData || movie;
    if (!currentMovie) return [];
    
    const sources = [];
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🍎 Full movie object:', currentMovie);
    }

    const tmdbId = currentMovie.tmdbId || currentMovie.imdbId?.replace('tt', '') || currentMovie.id.replace('tt', '') || currentMovie.id;
      if (process.env.NODE_ENV === 'development') {
        console.log('🍎 Mapple - Movie ID:', currentMovie.id);
        console.log('🍎 Mapple - TMDB ID:', currentMovie.tmdbId);
        console.log('🍎 Mapple - IMDB ID:', currentMovie.imdbId);
        console.log('🍎 Mapple - Final TMDB ID:', tmdbId);
      }

    // * 1. TRY MonsterMunchers FIRST (our own hosted content - highest quality, no ads)
    try {
      const mmSource = await videoSourceService.getMonsterMunchersSource(tmdbId);
      if (mmSource) {
        sources.push(mmSource);
        if (process.env.NODE_ENV === 'development') {
          console.log('✅ MonsterMunchers source available as PRIMARY:', mmSource.url);
        }
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.log('⚠️ MonsterMunchers source check failed:', error);
      }
    }

    // * 2. Add Vidking as SECONDARY source (fast, HLS.js optimized)
    sources.push({
      name: 'vidking',
      url: `https://www.vidking.net/embed/movie/${tmdbId}`,
      provider: sources.length > 0 ? 'Vidking (HD) - Backup' : 'Vidking (HD) - Primary'
    });
    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 Vidking added as fallback source with TMDB ID:', tmdbId);
    }

    // * 3. Add VidZee HD as TERTIARY source (high quality, ad-free)
    // Use real IMDb ID if available, otherwise use TMDB ID (VidZee can handle both)
    if (currentMovie.imdbId) {
      sources.push({
        name: 'vidzee',
        url: `https://player.vidzee.wtf/embed/movie/${currentMovie.imdbId}`,
        provider: 'VidZee (HD) - Backup'
      });
      if (process.env.NODE_ENV === 'development') {
        console.log('🎬 VidZee HD added as TERTIARY source with real IMDB ID:', currentMovie.imdbId);
      }
    } else {
      sources.push({
        name: 'vidzee',
        url: `https://player.vidzee.wtf/embed/movie/${tmdbId}`,
        provider: 'VidZee (HD) - Backup'
      });
      if (process.env.NODE_ENV === 'development') {
        console.log('🎬 VidZee HD added as TERTIARY source with TMDB ID:', tmdbId);
      }
    }

    // Add 111Movies as TERTIARY source
    sources.push({
      name: 'movies111',
      url: `https://111movies.com/movie/${tmdbId}`,
      provider: '111Movies - Tertiary'
    });
    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 111Movies added as TERTIARY source with ID:', tmdbId);
    }

    // Add VidLink as QUATERNARY source - Use IMDb ID if available
    const vidlinkId = currentMovie.imdbId ? currentMovie.imdbId.replace('tt', '') : tmdbId;
    sources.push({
      name: 'vidlink',
      url: `https://vidlink.pro/movie/${vidlinkId}`,
      provider: currentMovie.imdbId ? 'VidLink - Quaternary' : 'VidLink - Quaternary'
    });

    // Add Mapple as QUINARY source (4K quality)
    const finalId = tmdbId || currentMovie.id || currentMovie.imdbId?.replace('tt', '') || 'unknown';
    sources.push({
      name: 'mapple',
      url: `https://mappletv.uk/watch/movie/${finalId}?autoPlay=true`,
      provider: 'Mapple (4K) - Quinary'
    });
    if (process.env.NODE_ENV === 'development') {
      console.log('🍎 Mapple source added as QUINARY with ID:', finalId);
    }

    // Note: 111Movies already added above as secondary source - no duplicate needed

    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 Generated streaming sources:', sources);
    }
    return sources;
  };

  // Toggle watchlist
  const handleWatchlistToggle = () => {
    if (!movie) return;
    
    const movieId = parseInt(id);
    
    if (isInWatchlist) {
      watchlistService.removeFromWatchlist(movieId, 'movie');
      setIsInWatchlist(false);
    } else {
      watchlistService.addToWatchlist({
        id: movieId,
        title: movie.title,
        type: 'movie',
        posterPath: String(movie.poster),
        rating: typeof movie.rating === 'number' ? movie.rating : undefined,
        releaseDate: String(movie.year),
        overview: movie.plot,
      });
      setIsInWatchlist(true);
    }
  };

  // Start enhanced watch progress tracking
  const handlePlayStart = useCallback(() => {
    if (movie) {
      enhancedWatchProgressService.startTracking(
        movie.id,
        movie.title,
        'movie',
        'movies111', // Default source, will be updated when user switches
        undefined, // No season for movies
        undefined, // No episode for movies
        undefined, // No episode title for movies
        movie.poster, // Poster URL
        movie.backdrop // Backdrop URL
      );
    }
  }, [movie]);

  // Stop tracking when component unmounts
  useEffect(() => {
    return () => {
      enhancedWatchProgressService.stopTracking();
    };
  }, []);

  // Track page view
  useEffect(() => {
    if (movie) {
      analyticsService.trackPageView(
        `Movie: ${movie.title}`,
        `/movie/${id}`,
        movie.tmdbId || movie.imdbId?.replace('tt', '') || movie.id.replace('tt', ''),
        movie.title
      );
    }
  }, [movie, id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900" style={{marginTop: '80px'}}>
        <div className="container mx-auto px-4 py-20">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            <p className="mt-4 text-xl text-gray-300">Loading movie details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900" style={{marginTop: '80px'}}>
        <div className="container mx-auto px-4 py-20">
          <div className="text-center">
            <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-8 max-w-md mx-auto">
              <h3 className="text-2xl font-bold text-red-400 mb-4">Error</h3>
              <p className="text-gray-300 mb-6">{error || 'Movie not found'}</p>
              <button
                onClick={() => navigate('/')}
                className="px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary/80 transition-colors"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900" style={{marginTop: '80px'}}>
      {/* DEBUG PANEL - Remove after fixing */}
      {process.env.NODE_ENV === 'development' && (
        <div style={{
          position: 'fixed',
          top: '80px',
          right: '10px',
          zIndex: 9999,
          backgroundColor: '#1a1a1a',
          border: '2px solid #4CAF50',
          borderRadius: '8px',
          padding: '10px',
          maxWidth: '300px',
          fontSize: '11px',
          fontFamily: 'monospace'
        }}>
          <div style={{ color: '#4CAF50', fontWeight: 'bold', marginBottom: '8px' }}>
            🐛 DEBUG INFO
          </div>
          <div style={{ color: '#fff', marginBottom: '4px' }}>
            Movie ID: {id || 'N/A'}
          </div>
          <div style={{ color: '#fff', marginBottom: '4px' }}>
            Movie Loaded: {movie ? '✅' : '❌'}
          </div>
          <div style={{ color: '#fff', marginBottom: '4px' }}>
            Sources Count: {streamingSources.length}
          </div>
          {streamingSources.length > 0 && (
            <div style={{ color: '#4CAF50', marginTop: '8px' }}>
              Sources:
              {streamingSources.map((s, i) => (
                <div key={i} style={{ marginLeft: '8px', fontSize: '10px' }}>
                  • {s.provider}
                </div>
              ))}
            </div>
          )}
          {streamingSources.length === 0 && movie && (
            <div style={{ color: '#ff6b6b', marginTop: '8px' }}>
              ⚠️ No sources generated!
            </div>
          )}
        </div>
      )}
      
      {/* Enhanced SEO Component */}
      <EnhancedSEO
        movie={{
          id: movie.id,
          title: movie.title,
          year: movie.year,
          overview: movie.plot || '',
          genres: movie.genre ? [{ name: movie.genre }] : [],
          cast: movie.cast ? movie.cast.map(name => ({ name, character: '' })) : [],
          crew: movie.director ? [{ name: movie.director, job: 'Director' }] : [],
          runtime: movie.duration ? parseInt(movie.duration.replace(/\D/g, '')) || 0 : 0,
          rating: movie.rating || 0,
          poster: movie.poster || '',
          backdrop: movie.backdrop || '',
          imdbId: movie.imdbId,
          tmdbId: movie.tmdbId || movie.id,
          country: movie.country || 'US',
          language: movie.language || 'en'
        }}
        type="movie"
      />
      
      {/* Hidden H1 for SEO */}
      <div style={{ display: 'none' }}>
        <h1>Watch FREE {movie.title} Full Movie HD Online on MonsterMunchers</h1>
      </div>
      
      <div className="container mx-auto px-4 py-8 max-w-full">
        {/* Breadcrumb Navigation */}
        <Breadcrumb
          items={[
            { label: 'Home', path: '/' },
            { label: 'Movies', path: '/films' },
            { label: movie.title }
          ]}
        />
        
        {/* Back Button */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white hover:bg-white/20 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span>Back to Movies</span>
          </button>
        </div>

        {/* Movie Hero Section */}
        <div 
          className="relative min-h-[60vh] rounded-2xl overflow-hidden mb-8"
          style={{
            backgroundImage: `linear-gradient(rgba(0,0,0,0.7), rgba(0,0,0,0.7)), url('${movie.backdrop || movie.poster}')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat'
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
          
          <div className="relative z-10 p-8 h-full flex items-center">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full">
              {/* Movie Poster */}
              <div className="lg:col-span-1 flex justify-center lg:justify-start">
                <img
                  src={movie.poster}
                  alt={movie.title}
                  className="w-full max-w-sm rounded-xl shadow-2xl"
                  onLoad={() => {
                    if (process.env.NODE_ENV === 'development') {
        console.log('🎬 MovieDetailPage - Image loaded successfully:', movie.poster);
      }
                  }}
                  onError={(e) => {
                    console.log('🎬 MovieDetailPage - Image failed to load:', movie.poster);
                    const target = e.target as HTMLImageElement;
                    target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDI4MCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyODAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjE0MCIgeT0iMjAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTRBM0I4IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPk5vIEltYWdlPC90ZXh0Pgo8L3N2Zz4K';
                  }}
                />
              </div>

              {/* Movie Info */}
              <div className="lg:col-span-2 text-white">
                <div className="flex items-start gap-4 mb-4">
                  <h1 className="text-4xl md:text-6xl font-bold flex-1">{movie.title}</h1>
                  
                  {/* Watchlist Button */}
                  <button
                    onClick={handleWatchlistToggle}
                    className="flex-shrink-0 bg-white/10 hover:bg-white/20 backdrop-blur-sm px-6 py-3 rounded-xl font-semibold transition-all duration-300 hover:scale-105 flex items-center gap-2 group border border-white/20"
                    aria-label={isInWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
                  >
                    {isInWatchlist ? (
                      <>
                        <svg className="w-6 h-6 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                        </svg>
                        <span className="hidden md:inline">In Watchlist</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-6 h-6 text-white group-hover:text-red-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                        <span className="hidden md:inline">Add to Watchlist</span>
                      </>
                    )}
                  </button>
                </div>
                
                <div className="flex items-center gap-4 mb-6 flex-wrap">
                  <span className="bg-white/20 px-4 py-2 rounded-lg font-semibold">
                    {movie.year}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-yellow-400 text-xl">{renderStars(movie.rating)}</span>
                    <span className="text-xl font-semibold">{typeof movie.rating === 'number' ? movie.rating : 0}/10</span>
                  </div>
                  {movie.duration && (
                    <span className="bg-white/20 px-4 py-2 rounded-lg font-semibold">
                      {movie.duration}
                    </span>
                  )}
                </div>

                {/* Enhanced Movie Description */}
                <div className="mb-8 max-w-3xl">
                  <h3 className="text-xl font-semibold text-white mb-4">About {movie.title}</h3>
                  <p className="text-lg text-gray-200 leading-relaxed mb-4">
                    {generateUniqueMovieDescription(movie)}
                  </p>
                  
                  {/* Short Description for Quick Overview */}
                  <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-300 mb-2">Quick Overview</h4>
                    <p className="text-sm text-gray-400">
                      {generateShortDescription(movie)}
                    </p>
                  </div>
                </div>

                {/* Movie Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                  {movie.director && (
                    <div className="bg-white/10 p-4 rounded-lg">
                      <strong className="text-primary block mb-2">Director</strong>
                      <span className="text-gray-200">{movie.director}</span>
                    </div>
                  )}
                  
                  {movie.cast && movie.cast.length > 0 && (
                    <div className="bg-white/10 p-4 rounded-lg">
                      <strong className="text-primary block mb-2">Cast</strong>
                      <span className="text-gray-200">{movie.cast.filter(actor => typeof actor === 'string').slice(0, 4).join(', ')}</span>
                    </div>
                  )}
                  
                  <div className="bg-white/10 p-4 rounded-lg">
                    <strong className="text-primary block mb-2">Genre</strong>
                    <span className="text-gray-200">{movie.genre}</span>
                  </div>
                  
                  {movie.country && (
                    <div className="bg-white/10 p-4 rounded-lg">
                      <strong className="text-primary block mb-2">Country</strong>
                      <span className="text-gray-200">{movie.country}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Video Player */}
        <div className="mb-8">
          <SimpleVideoPlayer 
            sources={streamingSources} 
            movieTitle={movie.title}
            tmdbId={movie.tmdbId || movie.imdbId?.replace('tt', '') || movie.id.replace('tt', '')}
            type="movie"
            onPlayStart={handlePlayStart}
          />
        </div>

        {/* Support Banner - Inline variant */}
        <SupportBanner 
          variant="inline" 
          message="💖 Enjoying this movie? Support MonsterMunchers so we can keep improving!"
        />

        {/* VPN Affiliate Banner */}
        <div className="mb-8">
          <VpnAffiliateBanner context="player" />
        </div>

        {/* Original Mobile-Optimized Video Player - Completely removed to avoid errors */}

        {/* Continue Watching Section */}
        <div className="mb-8">
          <ContinueWatching limit={5} />
        </div>

        {/* Recommendations Section */}
        <div className="mb-8">
          <RecommendationsSection 
            movieId={movie.tmdbId || movie.imdbId?.replace('tt', '') || movie.id.replace('tt', '')}
            type="movie"
            title={movie.title}
          />
        </div>

        {/* Trailer Section */}
        <div className="mb-8">
          <TrailerSection 
            tmdbId={movie.tmdbId || movie.id}
            type="movie"
            title={movie.title}
          />
        </div>

        {/* Share Button */}
        <div className="mb-8 flex justify-center">
          <ShareButton 
            title={movie.title}
            url={`/movie/${movie.id}`}
            type="movie"
          />
        </div>

        {/* Star Rating */}
        <div className="mb-8">
          <StarRating 
            movieId={movie.tmdbId || movie.imdbId?.replace('tt', '') || movie.id.replace('tt', '')}
            movieTitle={movie.title}
            type="movie"
            size="lg"
          />
        </div>

        {/* Review System */}
        <div className="mb-8">
          <ReviewSystem 
            movieId={movie.tmdbId || movie.imdbId?.replace('tt', '') || movie.id.replace('tt', '')}
            movieTitle={movie.title}
            type="movie"
          />
        </div>


        {/* Comments Section */}
        <div className="mb-8">
          <CommentsSection 
            movieId={movie.tmdbId || movie.imdbId?.replace('tt', '') || movie.id.replace('tt', '')}
            movieTitle={movie.title}
          />
        </div>

        {/* Donate Page Reference - Bottom of page */}
        <div className="mb-8">
          <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-2xl p-8 border border-purple-500/30 text-center">
            <h3 className="text-2xl font-bold text-white mb-3">💖 Love MonsterMunchers?</h3>
            <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
              MonsterMunchers is completely free and ad-free. If you enjoyed watching {movie.title} and want to help us keep the lights on, consider supporting us!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <a
                href="/donate"
                className="px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white font-bold rounded-xl hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-purple-500/50"
              >
                ❤️ Support Us
              </a>
              <div className="text-sm text-gray-400">
                <span className="block">Only <span className="text-primary font-semibold">£10/month</span> keeps us running</span>
                <span className="block text-xs">Every donation helps! 🙏</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieDetailPage;

