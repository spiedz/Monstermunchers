import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Movie } from '../types/Movie';
import { TVSeries } from '../types/Series';
import ContinueWatching from '../components/ContinueWatching';
import MovieCarousel from '../components/MovieCarousel';
import SupportBanner from '../components/SupportBanner';
import SEO from '../components/SEO';
import HalloweenCarousel from '../components/HalloweenCarousel';
import { TextGenerateEffect } from '../components/ui/text-generate-effect';
import CountUp from '../components/CountUp';
import { categoryService } from '../services/categoryService';
import { videoPreloadService } from '../services/videoPreloadService';
import { generateWebSiteStructuredData } from '../utils/structuredData';

interface CategoryData {
  trending: (Movie | TVSeries)[];
  top10Movies: Movie[];
  top10Shows: TVSeries[];
  actionMovies: Movie[];
  comedyMovies: Movie[];
  romanceMovies: Movie[];
  horrorMovies: Movie[];
  sciFiMovies: Movie[];
  dramaMovies: Movie[];
  thrillerMovies: Movie[];
}

const HomePage: React.FC = () => {
  const [categories, setCategories] = useState<CategoryData>({
    trending: [],
    top10Movies: [],
    top10Shows: [],
    actionMovies: [],
    comedyMovies: [],
    romanceMovies: [],
    horrorMovies: [],
    sciFiMovies: [],
    dramaMovies: [],
    thrillerMovies: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [preloadStatus, setPreloadStatus] = useState<string>('');
  const [heroImageLoaded, setHeroImageLoaded] = useState(false);
  const navigate = useNavigate();
  const parallaxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasLoaded) {
      loadCategories();
      setHasLoaded(true);

      // Aggressive LCP optimization - load hero image with highest priority
      const loadHeroImage = () => {
        // Create preload link for highest priority loading
        const preloadLink = document.createElement('link');
        preloadLink.rel = 'preload';
        preloadLink.as = 'image';
        preloadLink.type = 'image/jpeg';
        preloadLink.href = '/movie-posters-collection.jpg';
        document.head.appendChild(preloadLink);

        // Load the image with maximum priority
        const heroImg = new Image();
        heroImg.src = '/movie-posters-collection.jpg';
        heroImg.onload = () => {
          setHeroImageLoaded(true);
          console.log('✅ Hero background loaded with high priority');

          // Update background immediately
          const bgElement = document.querySelector('.movie-collection-bg');
          if (bgElement) {
            bgElement.classList.add('loaded');
            // Set background directly for instant paint
            (bgElement as HTMLElement).style.backgroundImage = `url('/movie-posters-collection.jpg')`;
          }

          // Remove preload link after loading
          document.head.removeChild(preloadLink);
        };
        heroImg.onerror = () => {
          console.error('❌ Failed to load hero background image');
          setHeroImageLoaded(true);
          // Remove preload link on error too
          if (document.head.contains(preloadLink)) {
            document.head.removeChild(preloadLink);
          }
        };
      };

      // Load hero image synchronously and immediately for best LCP
      if ('requestIdleCallback' in window) {
        requestIdleCallback(loadHeroImage, { timeout: 1000 });
      } else {
        loadHeroImage();
      }

      // Defer video preloading to not block LCP
      setTimeout(() => {
        setPreloadStatus('Preloading video sources for faster streaming...');

        const statusInterval = setInterval(() => {
          const stats = videoPreloadService.getCacheStats();
          if (stats.active > 0) {
            setPreloadStatus(`Preloaded ${stats.active} videos for instant streaming`);
          } else {
            setPreloadStatus('');
          }
        }, 2000);

        setTimeout(() => {
          setPreloadStatus('');
          clearInterval(statusInterval);
        }, 10000);
      }, 2000); // Delay video preloading
    }
  }, [hasLoaded]);

  // Parallax scroll effect
  useEffect(() => {
    const handleScroll = () => {
      if (parallaxRef.current) {
        const scrolled = window.pageYOffset;
        const parallax = parallaxRef.current;
        const speed = scrolled * 0.5;
        
        parallax.style.transform = `translateY(${speed}px)`;
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      console.log('🎬 HomePage - Loading categories...');
      const categoryData = await categoryService.getAllCategories();
      console.log('🎬 HomePage - Received categories:', categoryData);
      console.log('🎬 HomePage - Trending:', categoryData.trending);
      console.log('🎬 HomePage - Top 10 Movies:', categoryData.top10Movies);

      // Check if we got actual data or empty arrays
      const totalItems = Object.values(categoryData).reduce((total: number, arr: any[]) => total + arr.length, 0);
      console.log('🎬 HomePage - Total items loaded:', totalItems);

      // Always set categories, even if empty (for debugging)
      setCategories(categoryData);

      if (totalItems === 0) {
        console.warn('⚠️ HomePage - No content loaded, carousels will be empty!');
        console.warn('⚠️ This likely means the TMDB API is not responding');
      } else {
        console.log('✅ HomePage - Successfully loaded', totalItems, 'items');
      }
    } catch (err) {
      console.error('❌ HomePage - Error loading categories:', err);
      setError('Failed to load content. Using fallback data.');
      // Don't throw, just set empty state
    } finally {
      setLoading(false);
    }
  };

  const handleItemClick = (item: Movie | TVSeries) => {
    if (item.type === 'tv') {
      navigate(`/series/${item.id}`);
    } else {
      navigate(`/movie/${item.id}`);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <p className="mt-4 text-xl text-gray-300">Loading amazing content...</p>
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
            onClick={loadCategories}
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
      {/* SEO Component */}
      <SEO
        title="Watch 100,000+ Movies & TV Shows Online Free in 4K | MonsterMunchers"
        description="Stream 100,000+ movies and TV series in stunning 4K quality. No ads, no registration required. Watch the latest releases, classics, and exclusive content. AI-powered recommendations. Start streaming now!"
        keywords="watch movies online, free streaming, 100k movies, TV shows online, 4K streaming, no ads, HD movies, latest movies, classic films, TV series, binge watch, entertainment platform, MonsterMunchers, online cinema, movie streaming, watch free movies"
        type="website"
        canonical="https://monstermunchers.club"
        structuredData={[generateWebSiteStructuredData()]}
      />
      
      {/* Hero Section */}
      <div className="hero-section relative overflow-hidden min-h-screen -mx-4 sm:-mx-6 md:-mx-8 lg:-mx-12 xl:-mx-16 2xl:-mx-20 max-w-full z-0" style={{ isolation: 'isolate' }}>
        {/* Background */}
        <div
          ref={parallaxRef}
          className="absolute inset-0 movie-collection-bg parallax-bg"
          style={{
            transform: 'translateZ(0)',
            willChange: 'transform',
            backgroundColor: '#0f172a', // Dark blue fallback for instant LCP
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            filter: window.innerWidth < 768 || /Chrome/.test(navigator.userAgent)
              ? 'brightness(0.7) contrast(1.2) hue-rotate(220deg) saturate(0.9)'
              : 'brightness(0.4) contrast(1.1) hue-rotate(220deg) saturate(0.8)',
          }}
        ></div>
        
        {/* Overlays */}
        <div className="absolute inset-0 movie-poster-overlay"></div>
        <div className={`absolute inset-0 ${
          window.innerWidth < 768 || /Chrome/.test(navigator.userAgent)
            ? 'bg-gradient-to-br from-black/70 via-black/50 to-black/60'
            : 'bg-gradient-to-br from-black/90 via-black/75 to-black/85'
        }`}></div>
        <div className={`absolute inset-0 ${
          window.innerWidth < 768 || /Chrome/.test(navigator.userAgent)
            ? 'bg-gradient-to-t from-black/50 via-transparent to-black/30'
            : 'bg-gradient-to-t from-black/70 via-transparent to-black/50'
        }`}></div>
        
        {/* Floating particles */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-primary rounded-full animate-pulse opacity-60"></div>
          <div className="absolute top-1/3 right-1/3 w-3 h-3 bg-secondary rounded-full animate-bounce opacity-40" style={{animationDelay: '1s'}}></div>
          <div className="absolute bottom-1/4 left-1/3 w-1 h-1 bg-accent rounded-full animate-ping opacity-50" style={{animationDelay: '2s'}}></div>
          <div className="absolute top-1/2 right-1/4 w-2 h-2 bg-primary rounded-full animate-pulse opacity-30" style={{animationDelay: '3s'}}></div>
        </div>

        {/* Main Content with layout containment */}
        <div className="relative z-1 text-center py-20 mb-12 px-4" style={{
          contain: 'layout style',
          minHeight: '100vh'
        }}>
          {/* Logo */}
          <div className="mb-8">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <div className="relative w-28 h-28 md:w-36 md:h-36 lg:w-44 lg:h-44 logo-container">
                  {/* Skeleton loader for logo */}
                  <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-full animate-shimmer"></div>

                  <img
                    src="/logo512.webp"
                    alt="MonsterMunchers Logo"
                    className="w-full h-full logo-claw logo-animate relative z-10 transition-opacity duration-300"
                    style={{ opacity: '0' }}
                    loading="eager"
                    decoding="async"
                    onLoad={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.opacity = '1';
                      console.log('✅ Homepage logo loaded successfully');
                      // Hide skeleton
                      const skeleton = target.previousElementSibling as HTMLElement;
                      if (skeleton) skeleton.style.display = 'none';
                    }}
                    onError={(e) => {
                      console.error('❌ Homepage logo failed to load from /logo512.webp');
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const fallback = target.nextElementSibling as HTMLElement;
                      const skeleton = target.previousElementSibling as HTMLElement;
                      if (skeleton) skeleton.style.display = 'none';
                      if (fallback) fallback.style.display = 'block';
                    }}
                  />

                  {/* Enhanced fallback with proper dimensions */}
                  <div className="hidden absolute inset-0 flex items-center justify-center bg-gradient-to-r from-primary to-secondary rounded-full relative z-10">
                    <span className="text-4xl md:text-5xl lg:text-6xl font-bold text-white">MM</span>
                  </div>
                </div>
              </div>
            </div>

            {/* H1 Tag for SEO */}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
              Watch 100,000+ Movies & TV Shows in 4K
            </h1>

            <div className="flex items-center justify-center gap-4 mb-6">
              <div className="w-12 h-0.5 bg-gradient-to-r from-transparent to-primary animate-pulse"></div>
              <TextGenerateEffect
                words="🍿 STREAM • 🎬 WATCH • 🎭 ENJOY"
                className="text-2xl md:text-3xl font-bold text-white/80"
                duration={0.3}
                filter={true}
              />
              <div className="w-12 h-0.5 bg-gradient-to-l from-transparent to-primary animate-pulse" style={{animationDelay: '1s'}}></div>
            </div>
          </div>

          {/* Description */}
          <div className="max-w-4xl mx-auto mb-8">
            <TextGenerateEffect
              words="🚀 Launch into infinite entertainment with our premium streaming platform"
              className="text-xl md:text-2xl text-gray-300 leading-relaxed"
              duration={0.4}
              filter={true}
            />
            <TextGenerateEffect
              words="From blockbuster movies to binge-worthy series • 4K quality • Zero ads • Unlimited access"
              className="text-lg md:text-xl text-gray-400 mt-4"
              duration={0.5}
              filter={true}
            />
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-slide-up" style={{animationDelay: '0.6s'}}>
            <button 
              onClick={() => {
                // Scroll down to the content section
                const contentSection = document.querySelector('.content-section');
                if (contentSection) {
                  contentSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className="group relative px-8 py-4 bg-gradient-to-r from-primary to-secondary text-white font-bold rounded-2xl hover:scale-105 transition-all duration-300 shadow-2xl hover:shadow-primary/25"
            >
              <span className="relative z-10 flex items-center gap-2">
                <span className="text-2xl">🎬</span>
                Explore Movies
                <span className="text-2xl group-hover:translate-x-1 transition-transform">→</span>
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-secondary to-primary rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </button>

            <button 
              onClick={() => navigate('/search')}
              className="group relative px-8 py-4 bg-white/10 border-2 border-primary/50 text-white font-bold rounded-2xl hover:bg-primary/20 hover:border-primary transition-all duration-300 backdrop-blur-sm"
            >
              <span className="relative z-10 flex items-center gap-2">
                <span className="text-2xl">🔍</span>
                Search
                <span className="text-2xl group-hover:scale-110 transition-transform">🎯</span>
              </span>
            </button>

            <button 
              onClick={() => navigate('/ai-chatbot')}
              className="group relative px-8 py-4 bg-white/10 border-2 border-secondary/50 text-white font-bold rounded-2xl hover:bg-secondary/20 hover:border-secondary transition-all duration-300 backdrop-blur-sm"
            >
              <span className="relative z-10 flex items-center gap-2">
                <span className="text-2xl">🤖</span>
                AI Recommendations
                <span className="text-2xl group-hover:rotate-12 transition-transform">✨</span>
              </span>
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16 max-w-4xl mx-auto animate-fade-in" style={{animationDelay: '0.9s'}}>
            <div className="text-center">
              <CountUp
                from={0}
                to={100000}
                separator=","
                direction="up"
                duration={1}
                className="text-4xl md:text-5xl font-bold text-primary mb-2"
              />
              <span className="text-4xl md:text-5xl font-bold text-primary mb-2">+</span>
              <div className="text-gray-400">Movies & Series</div>
            </div>
            <div className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-secondary mb-2">4K</div>
              <div className="text-gray-400">Ultra HD Quality</div>
            </div>
            <div className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-accent mb-2 animate-pulse">24/7</div>
              <div className="text-gray-400">Always Available</div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center">
            <div className="w-1 h-3 bg-white/60 rounded-full mt-2 animate-pulse"></div>
          </div>
        </div>
      </div>

      {/* Content Sections */}
      <div className="content-section container mx-auto px-4 py-8">
        {/* Support Banner - Hero variant */}
        <SupportBanner variant="hero" />

        {/* Preload Status */}
        {preloadStatus && (
          <div className="mb-6">
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                <p className="text-blue-400 text-sm font-medium">{preloadStatus}</p>
              </div>
            </div>
          </div>
        )}

        {/* Continue Watching */}
        <ContinueWatching />

        {/* Halloween Spooktacular */}
        <HalloweenCarousel
          title="🎃 Halloween Spooktacular 🎃"
          movies={categories.horrorMovies}
          autoPlay={true}
          interval={6000}
        />

        {/* Trending Now */}
        <MovieCarousel title="🔥 Trending Now" content={categories.trending} cardSize="large" />

        {/* Top 10 Movies */}
        <MovieCarousel title="⭐ Top 10 Movies" content={categories.top10Movies} cardSize="medium" showNumbers={true} />

        {/* Top 10 Shows */}
        <MovieCarousel title="📺 Top 10 Shows" content={categories.top10Shows} cardSize="medium" showNumbers={true} />

        {/* Genre Sections */}
        <MovieCarousel title="💥 Action Movies" content={categories.actionMovies} cardSize="medium" />
        <MovieCarousel title="😂 Comedy Movies" content={categories.comedyMovies} cardSize="medium" />
        <MovieCarousel title="❤️ Romance Movies" content={categories.romanceMovies} cardSize="medium" />
        <MovieCarousel title="😱 More Horror" content={categories.horrorMovies.slice(5)} cardSize="medium" />
        <MovieCarousel title="🚀 Sci-Fi Movies" content={categories.sciFiMovies} cardSize="medium" />
        <MovieCarousel title="🎭 Drama Movies" content={categories.dramaMovies} cardSize="medium" />
        <MovieCarousel title="🔪 Thriller Movies" content={categories.thrillerMovies} cardSize="medium" />
      </div>
    </>
  );
};

export default HomePage;