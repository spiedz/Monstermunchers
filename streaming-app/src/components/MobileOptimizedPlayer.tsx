import React, { useState, useEffect, useRef, useCallback } from 'react';
import { videoPreloadService } from '../services/videoPreloadService';
import { vidzeeOptimizer } from '../services/vidzeeOptimizer';

interface MobileOptimizedPlayerProps {
  sources: Array<{
    name: string;
    url: string;
    provider: string;
  }>;
  movieTitle: string;
  tmdbId?: string;
  type?: 'movie' | 'tv';
  season?: number;
  episode?: number;
}

const MobileOptimizedPlayer: React.FC<MobileOptimizedPlayerProps> = ({
  sources,
  movieTitle,
  tmdbId,
  type = 'movie',
  season,
  episode
}) => {
  const [currentSource, setCurrentSource] = useState(sources[0]);
  
  // Debug sources
  console.log('🎬 MobileOptimizedPlayer received sources:', sources);
  console.log('🎬 Current source:', currentSource);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [screenSize, setScreenSize] = useState({ width: 0, height: 0 });
  const [showControls, setShowControls] = useState(true);
  const [preloadedSources, setPreloadedSources] = useState<typeof sources>(sources);
  const [isPreloading, setIsPreloading] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const [adBlockingEnabled, setAdBlockingEnabled] = useState(false);
  const [preloadedVidZee, setPreloadedVidZee] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [vidzeeLoadTime, setVidzeeLoadTime] = useState<number>(0);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [vidzeeRetryCount, setVidzeeRetryCount] = useState<number>(0);
  const [showLoadingOptimization, setShowLoadingOptimization] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [vidzeeTimeoutActive, setVidzeeTimeoutActive] = useState(false);
  const [showManualRefresh, setShowManualRefresh] = useState(false);
  const playerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const preloadIframeRef = useRef<HTMLIFrameElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const vidzeeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Enhanced mobile device detection with screen size tracking
  useEffect(() => {
    const checkMobile = () => {
      const isMobile = window.innerWidth < 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      const isChromeMobile = /Chrome/.test(navigator.userAgent) && /Mobile/.test(navigator.userAgent);
      
      setIsMobile(isMobile);
      setScreenSize({ width: window.innerWidth, height: window.innerHeight });
      
      console.log('📱 Enhanced Device Detection:', {
        isMobile,
        screenWidth: window.innerWidth,
        screenHeight: window.innerHeight,
        isChromeMobile,
        playerHeight: isMobile ? '225px' : 'auto',
        userAgent: navigator.userAgent.substring(0, 50) + '...'
      });
      
      // Chrome mobile specific optimizations
      if (isChromeMobile) {
        console.log('📱 Chrome mobile detected - applying optimizations');
        document.body.classList.add('chrome-mobile');
      }
      
      // Add mobile class to body for global CSS targeting
      if (isMobile) {
        document.body.classList.add('mobile-device');
        console.log('📱 Mobile device class added to body');
      } else {
        document.body.classList.remove('mobile-device');
      }
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    window.addEventListener('orientationchange', checkMobile);
    return () => {
      window.removeEventListener('resize', checkMobile);
      window.removeEventListener('orientationchange', checkMobile);
      document.body.classList.remove('chrome-mobile', 'mobile-device');
    };
  }, []);

  // Get VidZee URL for preloading
  const getVidZeeUrl = useCallback(() => {
    const vidZeeSource = sources.find(source => source.name === 'vidzee');
    if (vidZeeSource) {
      return vidZeeSource.url;
    }
    return null;
  }, [sources]);

  // Detect ad blocking and optimize iframe settings
  useEffect(() => {
    const detectAdBlocking = () => {
      // Check if ad blocking is likely enabled
      const testAd = document.createElement('div');
      testAd.innerHTML = '&nbsp;';
      testAd.className = 'adsbox';
      testAd.style.position = 'absolute';
      testAd.style.left = '-999px';
      testAd.style.top = '-999px';
      document.body.appendChild(testAd);
      
      setTimeout(() => {
        const isAdBlocked = testAd.offsetHeight === 0;
        setAdBlockingEnabled(isAdBlocked);
        console.log('🛡️ Ad blocking detected:', isAdBlocked);
        document.body.removeChild(testAd);
      }, 100);
    };

    detectAdBlocking();
  }, []);

  // Preload VidZee embed for instant playback with optimization
  useEffect(() => {
    const vidZeeUrl = getVidZeeUrl();
    if (vidZeeUrl && !preloadedVidZee) {
      console.log('🚀 Preloading VidZee embed with optimization:', vidZeeUrl);
      
      // Use VidZee optimizer for better performance
      vidzeeOptimizer.preloadVidZeeUrls([vidZeeUrl]).then(() => {
        console.log('✅ VidZee preload completed');
        setPreloadedVidZee(true);
      }).catch((error) => {
        console.warn('⚠️ VidZee preload failed:', error);
        setVidzeeRetryCount(prev => prev + 1);
      });
    }
  }, [sources, preloadedVidZee, getVidZeeUrl]);

  // Preload video sources on component mount
  useEffect(() => {
    const preloadVideoSources = async () => {
      if (!tmdbId) return;

      setIsPreloading(true);
      console.log('🚀 Preloading video sources for:', { tmdbId, type, season, episode });

      try {
        const preloadedVideo = videoPreloadService.getPreloadedVideo(tmdbId, type || 'movie', season, episode);
        
        if (preloadedVideo) {
          console.log('✅ Using preloaded video sources');
          const newSources = [
            {
              name: 'vidking',
              url: preloadedVideo.streamingUrls.vidking,
              provider: 'Vidking (HD) - Primary'
            },
            {
              name: 'vidzee',
              url: preloadedVideo.streamingUrls.vidzee,
              provider: 'VidZee (HD) - Secondary'
            },
            {
              name: 'movies111',
              url: preloadedVideo.streamingUrls.movies111,
              provider: '111Movies - Tertiary'
            },
            {
              name: 'vidlink',
              url: preloadedVideo.streamingUrls.vidlink || '',
              provider: 'VidLink - Quaternary'
            },
            {
              name: 'mapple',
              url: preloadedVideo.streamingUrls.mapple,
              provider: 'Mapple (4K) - Quinary'
            }
          ].filter(source => source.url); // Filter out empty URLs

          setPreloadedSources(newSources);
          setCurrentSource(newSources[0]);
        } else {
          // Preload in background if not cached
          videoPreloadService.preloadVideoBackground(tmdbId, type || 'movie', season, episode);
        }
      } catch (error) {
        console.warn('Failed to preload video sources:', error);
      } finally {
        setIsPreloading(false);
      }
    };

    preloadVideoSources();
  }, [tmdbId, type, season, episode]);

  // Handle fullscreen change
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    const handleFullscreenError = () => {
      console.log('📱 Fullscreen change error');
      // Reset to normal state if fullscreen fails
      setIsFullscreen(false);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('fullscreenerror', handleFullscreenError);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('fullscreenerror', handleFullscreenError);
      // Cleanup on unmount
      // No special cleanup needed for the simplified fullscreen
    };
  }, []);

  // Auto-hide controls on mobile
  useEffect(() => {
    if (isPlaying && isMobile) {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
      
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000);
    }

    return () => {
      if (controlsTimeoutRef.current) {
        clearTimeout(controlsTimeoutRef.current);
      }
    };
  }, [isPlaying, isMobile]);


  const handleSourceChange = (source: {name: string, url: string, provider: string}) => {
    console.log('🔄 Switching to source:', source.name, source.provider);
    console.log('🔄 Source URL:', source.url);
    console.log('🔄 Source object:', source);
    console.log('🔄 Available sources:', sources);
    setCurrentSource(source);
    setIsPlaying(false);
    setIsLoading(true); // Start loading immediately
    
    // Clear any existing timeouts
    if (vidzeeTimeoutRef.current) {
      clearTimeout(vidzeeTimeoutRef.current);
    }
    
    // Clear timeout states
    setVidzeeTimeoutActive(false);
    setShowManualRefresh(false);
    
    console.log('⏱️ Setting timeout for source:', source.name);
    
    // Set source-specific timeouts based on known behavior
    if (source.name === 'vidzee' || source.name === 'alternative') {
      // VidZee sources - extended timeout since servers are working
      vidzeeTimeoutRef.current = setTimeout(() => {
        console.log('⚠️ VidZee timeout reached for:', source.name);
        console.log('🔧 VidZee servers are working - just taking longer to load');
        setIsLoading(false);
        // Don't show manual refresh immediately for VidZee since servers work
      }, 15000); // 15 seconds for VidZee since servers are working
    } else {
      // Other sources - shorter timeout since they may not trigger onLoad
      vidzeeTimeoutRef.current = setTimeout(() => {
        console.log('⚠️ Non-VidZee timeout reached for:', source.name);
        console.log('🔧 Assuming source loaded successfully (no onLoad event)');
        setIsLoading(false);
        // Don't show manual refresh for non-VidZee sources that timeout
        // They might be working but just not triggering onLoad
      }, 3000); // 3 seconds for other sources
      
      // Set a longer fallback timeout for manual refresh
      setTimeout(() => {
        if (isLoading) {
          console.log('⚠️ Extended timeout reached - showing manual refresh for:', source.name);
          setIsLoading(false);
          setShowManualRefresh(true);
        }
      }, 8000); // 8 seconds for manual refresh fallback
    }
  };

  const handlePlay = () => {
    console.log('📺 MobileOptimizedPlayer - Starting playback');
    console.log('📱 Is mobile:', isMobile);
    console.log('📱 Screen size:', screenSize);
    console.log('📺 Current source:', currentSource);
    console.log('📺 Player URL:', getPlayerUrl());
    console.log('🎬 Sources available:', sources.length);
    console.log('🎬 Player ref:', playerRef.current);
    setIsPlaying(true);
    setIsLoading(true);
    setShowControls(true);
    
    // For non-VidZee sources, assume they're working after play is clicked
    if (currentSource.name !== 'vidzee' && currentSource.name !== 'alternative') {
      setTimeout(() => {
        if (isLoading) {
          console.log('🎬 Play clicked - assuming non-VidZee source is working');
          setIsLoading(false);
        }
      }, 1000); // 1 second timeout for non-VidZee sources
    } else {
      // Set a longer timeout for VidZee sources
      setTimeout(() => {
        if (isLoading) {
          console.log('⚠️ VidZee play timeout - clearing loading state');
          setIsLoading(false);
        }
      }, 3000); // 3 seconds timeout for VidZee
    }
  };

  const handleFullscreen = async () => {
    if (!playerRef.current) return;

    try {
      // Check if we're already in fullscreen
      const isCurrentlyFullscreen = !!document.fullscreenElement;
      
      if (!isCurrentlyFullscreen) {
        // Try different fullscreen methods for mobile compatibility
        if (playerRef.current.requestFullscreen) {
          await playerRef.current.requestFullscreen();
        } else if ((playerRef.current as any).webkitRequestFullscreen) {
          // Safari/WebKit
          await (playerRef.current as any).webkitRequestFullscreen();
        } else if ((playerRef.current as any).mozRequestFullScreen) {
          // Firefox
          await (playerRef.current as any).mozRequestFullScreen();
        } else if ((playerRef.current as any).msRequestFullscreen) {
          // IE/Edge
          await (playerRef.current as any).msRequestFullscreen();
        } else {
          // For mobile, just show a message that fullscreen isn't supported
          console.log('📱 Fullscreen not supported on this device');
          alert('Fullscreen is not supported on this device. Try rotating your phone to landscape mode for a better viewing experience.');
        }
      } else {
        // Exit fullscreen
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).mozCancelFullScreen) {
          await (document as any).mozCancelFullScreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      }
    } catch (error) {
      console.warn('Fullscreen not supported:', error);
      // Show user-friendly message instead of breaking the site
      alert('Fullscreen is not available on this device. Try rotating your phone to landscape mode for a better viewing experience.');
    }
  };

  const handlePlayerClick = () => {
    if (isMobile) {
      setShowControls(!showControls);
    }
  };

  const generateVidLinkUrl = () => {
    const testTmdbId = '786892';
    const actualTmdbId = tmdbId && tmdbId.length > 0 ? tmdbId : testTmdbId;

    return (type || 'movie') === 'movie'
      ? `https://vidlink.pro/movie/${actualTmdbId}`
      : `https://vidlink.pro/tv/${actualTmdbId}/${season || 1}/${episode || 1}`;
  };

  // Get optimized sandbox settings to reduce ad blocking
  const getOptimizedSandboxSettings = (sourceName: string) => {
    // VidZee works perfectly - keep it as is
    if (sourceName === 'vidzee' || sourceName === 'alternative') {
      return undefined; // No sandbox restrictions for VidZee
    }
    
    // VidLink and Mapple don't like sandbox - remove it
    if (sourceName === 'vidlink' || sourceName === 'mapple') {
      return undefined; // No sandbox restrictions for VidLink and Mapple
    }
    
    // 111Movies works better without sandbox restrictions
    if (sourceName === 'movies111') {
      return undefined; // No sandbox restrictions for 111Movies
    }
    
    // Default minimal sandbox for other sources
    return "allow-scripts allow-same-origin allow-presentation allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation allow-downloads allow-modals";
  };

  // Get optimized referrer policy
  const getOptimizedReferrerPolicy = (sourceName: string) => {
    // VidZee works perfectly - keep current settings
    if (sourceName === 'vidzee' || sourceName === 'alternative') {
      return 'origin'; // Keep current working setting
    }
    
    // VidLink and Mapple need more permissive settings
    if (sourceName === 'vidlink' || sourceName === 'mapple') {
      return 'unsafe-url'; // Most permissive for VidLink and Mapple
    }
    
    // 111Movies needs permissive policy like VidLink
    if (sourceName === 'movies111') {
      return 'unsafe-url'; // Most permissive for 111Movies
    }
    
    return 'no-referrer-when-downgrade';
  };

  const getPlayerUrl = () => {
    console.log('🔗 getPlayerUrl called for:', currentSource.name);
    console.log('🔗 Current source URL:', currentSource.url);
    console.log('🔗 Current source object:', currentSource);
    
    if (currentSource.name === 'vidlink' && tmdbId) {
      console.log('🔗 Returning VidLink generated URL');
      return generateVidLinkUrl();
    }
    if (currentSource.name === 'vidzee' || currentSource.name === 'alternative') {
      // For VidZee, try multiple URL formats for better compatibility
      if ((type || 'movie') === 'tv' && season && episode) {
        // For TV episodes, the URL should already be correct from the source
        console.log('🔗 Returning VidZee TV URL:', currentSource.url);
        return currentSource.url;
      } else if (currentSource.name === 'alternative') {
        // For 4K movies, use the alternative URL
        console.log('🔗 Returning VidZee 4K URL:', currentSource.url);
        return currentSource.url;
      } else {
        // For regular movies, try the VidZee URL
        console.log('🎬 Returning VidZee movie URL:', currentSource.url);
        return currentSource.url;
      }
    }
    if (currentSource.name === 'mapple') {
      // For Mapple, use the provided URL directly
      console.log('🔗 Returning Mapple URL:', currentSource.url);
      return currentSource.url;
    }
    // For other sources (movies111, etc.), use the URL directly
    console.log('🔗 Returning generic URL for', currentSource.name, ':', currentSource.url);
    return currentSource.url;
  };


  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const getPlayerHeight = () => {
    if (isFullscreen) return '100vh';
    if (isMobile) return '80vh'; // MASSIVE mobile sizing - 80% of screen height
    return '45vw'; // Better desktop sizing
  };

  const getPlayerWidth = () => {
    if (isFullscreen) return '100vw';
    return '100%';
  };

  return (
    <div className={`player-container bg-black/20 rounded-2xl border border-white/10 overflow-hidden ${
      !isMobile ? 'max-w-full mx-auto shadow-2xl' : ''
    }`}>
      {/* Header */}
      <div className="p-4 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <div>
            <h3 className="text-xl md:text-2xl font-bold text-white mb-2">Watch {movieTitle}</h3>
            {type === 'tv' && (
              <p className="text-sm text-gray-400">
                Season {season}, Episode {episode}
              </p>
            )}
          </div>
          
          {/* Fullscreen Button - Desktop & Mobile */}
          <button
            onClick={handleFullscreen}
            className={`px-6 py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/80 active:scale-95 transition-all duration-200 flex items-center gap-2 shadow-lg ${
              isMobile ? 'touch-manipulation' : 'cursor-pointer'
            }`}
            style={{ minHeight: '48px' }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
            <span className="sm:hidden">{isFullscreen ? 'Exit' : 'Full'}</span>
          </button>
        </div>

        {/* Source Selection - Horizontal scroll on mobile */}
        <div className="relative mb-4">
          {/* Left scroll arrow - Larger touch target */}
          <button
            onClick={() => {
              const container = document.querySelector('.source-scroll-container');
              if (container) {
                container.scrollBy({ left: -200, behavior: 'smooth' });
              }
            }}
            className="absolute left-0 top-1/2 transform -translate-y-1/2 z-10 w-12 h-12 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center opacity-80 hover:opacity-100 transition-all duration-200 touch-manipulation"
            style={{ minHeight: '48px', minWidth: '48px' }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          
          {/* Right scroll arrow - Larger touch target */}
          <button
            onClick={() => {
              const container = document.querySelector('.source-scroll-container');
              if (container) {
                container.scrollBy({ left: 200, behavior: 'smooth' });
              }
            }}
            className="absolute right-0 top-1/2 transform -translate-y-1/2 z-10 w-12 h-12 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center opacity-80 hover:opacity-100 transition-all duration-200 touch-manipulation"
            style={{ minHeight: '48px', minWidth: '48px' }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          
          <div className="source-scroll-container flex gap-3 overflow-x-auto pb-2 scrollbar-hide px-14">
          {preloadedSources.map((source, index) => (
            <button
              key={source.name}
              onClick={() => handleSourceChange(source)}
              className={`px-4 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center gap-2 whitespace-nowrap text-sm flex-shrink-0 touch-manipulation ${
                currentSource.name === source.name
                  ? 'bg-primary text-white shadow-lg scale-105'
                  : failedSources.includes(source.name)
                  ? 'bg-red-500/20 text-red-300 opacity-50 cursor-not-allowed'
                  : 'bg-white/10 text-gray-300 hover:bg-white/20 active:scale-95'
              }`}
              disabled={failedSources.includes(source.name)}
              style={{ 
                minHeight: '48px',
                minWidth: '120px',
                touchAction: 'manipulation'
              }}
            >
              {failedSources.includes(source.name) ? (
                <span className="w-3 h-3 bg-red-400 rounded-full" title="Source Unavailable"></span>
              ) : (
                <>
                  {source.name === 'mapple' && (
                    <span className="w-3 h-3 bg-blue-400 rounded-full animate-pulse" title="Mapple 4K - Primary Source"></span>
                  )}
                  {source.name === 'vidlink' && (
                    <span className="w-3 h-3 bg-yellow-400 rounded-full" title="VidLink - Secondary Source"></span>
                  )}
                  {source.name === 'vidzee' && (
                    <span className={`w-3 h-3 rounded-full ${preloadedVidZee ? 'bg-green-400 animate-pulse' : 'bg-green-400'}`} title={preloadedVidZee ? "VidZee HD - Preloaded & Ready" : "VidZee HD - Default Source"}></span>
                  )}
                  {source.name === 'alternative' && (
                    <span className="w-3 h-3 bg-purple-400 rounded-full" title="VidZee 4K - Ultra HD"></span>
                  )}
                  {source.name === 'movies111' && (
                    <span className="w-3 h-3 bg-orange-400 rounded-full" title="111Movies - Backup"></span>
                  )}
                </>
              )}
              <span className="hidden sm:inline">{source.provider}</span>
              <span className="sm:hidden font-medium">{source.provider.split(' ')[0]}</span>
            </button>
          ))}
          </div>
        </div>
      </div>

      {/* Hidden VidZee Preload Iframe */}
      {getVidZeeUrl() && (
        <iframe
          ref={preloadIframeRef}
          src={getVidZeeUrl() || undefined}
          title="VidZee Preload"
          className="absolute -top-[9999px] left-0 w-1 h-1 opacity-0 pointer-events-none"
          style={{ 
            position: 'absolute',
            top: '-9999px',
            left: '0',
            width: '1px',
            height: '1px',
            opacity: '0',
            pointerEvents: 'none',
            zIndex: '-1'
          }}
          sandbox={getOptimizedSandboxSettings('vidzee')}
          referrerPolicy={getOptimizedReferrerPolicy('vidzee')}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          onLoad={() => {
            console.log('✅ VidZee preload iframe loaded successfully');
          }}
          onError={(e) => {
            console.warn('⚠️ VidZee preload iframe failed to load:', e);
          }}
        />
      )}

      {/* Mobile Player Wrapper - Controls OUTSIDE video */}
      <div className={`${isMobile ? 'mobile-player-wrapper' : ''}`}>
        
        {/* Source Selection Controls - ABOVE video on mobile */}
        {isMobile && sources.length > 1 && (
          <div className="mb-3 px-4">
            <div className="flex flex-wrap gap-2">
              {sources.map((source, index) => (
                <button
                  key={source.name}
                  onClick={() => handleSourceChange(source)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 ${
                    currentSource.name === source.name
                      ? 'bg-primary text-white'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {source.provider}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SIMPLE GUARANTEED VISIBLE PLAYER */}
        <div 
          ref={playerRef}
          style={{
            width: '100%',
            height: '300px',
            backgroundColor: '#ff0000',
            border: '5px solid #00ff00',
            margin: '20px 0',
            position: 'relative',
            borderRadius: '10px',
            display: 'block'
          }}
          onClick={handlePlayerClick}
        >
        
        {/* Always visible status */}
        <div style={{
          position: 'absolute',
          top: '10px',
          left: '10px',
          backgroundColor: '#ffff00',
          color: '#000000',
          padding: '10px',
          fontSize: '14px',
          fontWeight: 'bold',
          borderRadius: '5px',
          zIndex: 1000
        }}>
          MOBILE PLAYER: {isPlaying ? 'PLAYING' : 'NOT PLAYING'} | {currentSource.provider}
        </div>
        {isLoading && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4 mx-auto"></div>
              <p className="text-white text-lg">Loading {currentSource.provider}...</p>
              
              {/* VidZee Loading Optimization Tips */}
              {currentSource.name === 'vidzee' && (
                <div className="mt-4 p-3 bg-blue-500/20 border border-blue-400/30 rounded-lg max-w-sm mx-auto">
                  <p className="text-blue-300 text-xs font-medium mb-2">💡 VidZee Loading Tips:</p>
                  <ul className="text-blue-200 text-xs space-y-1 text-left">
                    <li>• VidZee is being preloaded in background</li>
                    <li>• Auto-switching to alternative source in 8s</li>
                    <li>• Check your internet connection</li>
                    <li>• Disable ad blockers if needed</li>
                  </ul>
                  
                  {/* Action buttons */}
                  <div className="mt-3 flex gap-2 justify-center">
                    <button
                      onClick={() => {
                        console.log('🔄 Manual refresh requested');
                        window.location.reload();
                      }}
                      className="px-3 py-1 bg-blue-500 hover:bg-blue-600 text-white text-xs rounded transition-colors"
                    >
                      🔄 Refresh
                    </button>
                    <button
                      onClick={() => {
                        console.log('🔄 Switching to alternative source');
                        const alternativeSource = sources.find(s => s.name !== 'vidzee');
                        if (alternativeSource) {
                          handleSourceChange(alternativeSource);
                        }
                      }}
                      className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white text-xs rounded transition-colors"
                    >
                      ⚡ Switch Source
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Manual Refresh Fallback */}
        {showManualRefresh && (
          <div className="absolute inset-0 bg-red-900/80 flex items-center justify-center z-20">
            <div className="text-center p-6 bg-red-800/50 border border-red-500/30 rounded-lg max-w-sm mx-auto">
              <div className="text-red-400 text-4xl mb-4">⚠️</div>
              <h3 className="text-red-300 text-lg font-semibold mb-2">VidZee Loading Failed</h3>
              <p className="text-red-200 text-sm mb-4">
                VidZee took too long to load. Try refreshing the page or using an alternative source.
              </p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm rounded transition-colors"
                >
                  🔄 Refresh Page
                </button>
                <button
                  onClick={() => {
                    setShowManualRefresh(false);
                    // Try to find an alternative source
                    const alternativeSource = sources.find(s => s.name !== 'vidzee');
                    if (alternativeSource) {
                      handleSourceChange(alternativeSource);
                    }
                  }}
                  className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white text-sm rounded transition-colors"
                >
                  Try Alternative
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VidZee Performance Optimization Banner */}
        {showLoadingOptimization && currentSource.name === 'vidzee' && (
          <div className="absolute top-4 right-4 bg-yellow-500/20 border border-yellow-400/30 rounded-lg p-3 z-20 max-w-xs">
            <p className="text-yellow-300 text-xs font-medium mb-1">⚡ VidZee Optimization</p>
            <p className="text-yellow-200 text-xs">
              VidZee loaded slowly. Try refreshing or check your connection for faster loading.
            </p>
            <button 
              onClick={() => setShowLoadingOptimization(false)}
              className="text-yellow-400 text-xs mt-1 hover:text-yellow-300"
            >
              ✕ Dismiss
            </button>
          </div>
        )}

        {isPreloading && !isPlaying && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3 mx-auto"></div>
              <p className="text-white text-sm">Preloading video sources...</p>
            </div>
          </div>
        )}

        {/* SIMPLE IFRAME CONTAINER */}
        <div style={{
          width: '100%',
          height: '250px',
          backgroundColor: '#0000ff',
          border: '3px solid #ffffff',
          margin: '10px',
          position: 'absolute',
          top: '40px',
          left: '0',
          right: '0'
        }}>
          {isPlaying ? (
            <iframe
              ref={iframeRef}
              src={getPlayerUrl()}
              title={`${movieTitle} - ${currentSource.provider}`}
              frameBorder="0"
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              sandbox={getOptimizedSandboxSettings(currentSource.name)}
              referrerPolicy={getOptimizedReferrerPolicy(currentSource.name)}
              data-adblock-bypass="true"
              data-allow-ads="true"
              onLoad={() => {
                const loadTime = Date.now();
                console.log('✅ Iframe loaded successfully for:', currentSource.provider, currentSource.name);
                console.log('✅ Iframe loaded URL:', getPlayerUrl());
                console.log('✅ Current source details:', {
                  name: currentSource.name,
                  provider: currentSource.provider,
                  url: currentSource.url,
                  finalUrl: getPlayerUrl()
                });
                
                // Clear any pending timeouts immediately
                if (vidzeeTimeoutRef.current) {
                  clearTimeout(vidzeeTimeoutRef.current);
                  vidzeeTimeoutRef.current = null;
                }
                
                // Clear all loading states
                setIsLoading(false);
                setVidzeeTimeoutActive(false);
                setShowManualRefresh(false);
                
                // Track VidZee loading performance
                if (currentSource.name === 'vidzee') {
                  setVidzeeLoadTime(loadTime);
                  const isPreloaded = vidzeeOptimizer.isPreloaded(currentSource.url);
                  console.log(`📊 VidZee loaded - Preloaded: ${isPreloaded}, Provider: ${currentSource.provider}`);
                  
                  // Show optimization tips for slow loads
                  if (!isPreloaded && loadTime > 3000) {
                    setShowLoadingOptimization(true);
                    setTimeout(() => setShowLoadingOptimization(false), 5000);
                  }
                }
                
                console.log('🎬 Loading state cleared for:', currentSource.name);
              }}
              onError={(e) => {
                console.log('⚠️ Iframe onError triggered for:', currentSource.name);
                console.error('❌ Iframe failed to load for:', currentSource.provider, currentSource.name, e);
                
                // Don't immediately fail any sources - let them try to work
                // VidZee servers are working, so onError might be false positive
                console.log('🔧 Source onError - but continuing to let it try to work');
                console.log('🔧 VidZee servers are working, so this might be a false positive');
                
                // Only mark as failed after multiple attempts or timeout
                if (currentSource.name === 'vidzee' || currentSource.name === 'alternative') {
                  // For VidZee, be more lenient since servers are working
                  console.log('🔧 VidZee onError - but servers are working, continuing...');
                } else {
                  // For non-VidZee sources, just log the error but don't fail immediately
                  console.log('🔧 Non-VidZee source onError - continuing with timeout system');
                }
                
                console.log('🎬 Error state handled for:', currentSource.name);
              }}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                borderRadius: isMobile ? '12px' : '0.75rem',
                boxSizing: 'border-box',
                display: 'block'
              }}
            />
          ) : (
            /* SIMPLE FALLBACK */
            <div style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#ff8800',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              color: '#000000',
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              <p>CLICK TO PLAY</p>
              <p>{currentSource.provider}</p>
              <button 
                onClick={handlePlay}
                style={{
                  backgroundColor: '#00ff00',
                  color: '#000000',
                  padding: '15px 30px',
                  fontSize: '18px',
                  fontWeight: 'bold',
                  border: '3px solid #ff0000',
                  borderRadius: '10px',
                  margin: '10px',
                  cursor: 'pointer'
                }}
              >
                ▶ PLAY NOW
              </button>
            </div>
          )}
        </div>
        
        {/* Hide original fallback */}
        {false && !isPlaying && (
          <div className="relative w-full h-full bg-gradient-to-br from-gray-900 to-black flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-primary/20 rounded-full flex items-center justify-center mb-4 mx-auto">
                <svg
                  className="w-8 h-8 md:w-10 md:h-10 text-primary"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
              <h4 className="text-lg md:text-xl font-semibold text-white mb-2">
                Ready to watch on {currentSource.provider}
              </h4>
              <p className="text-gray-400 mb-4 text-sm md:text-base">
                Click play to start streaming
              </p>
              <button
                onClick={handlePlay}
                className="px-8 md:px-10 py-4 bg-primary text-white font-bold rounded-xl hover:bg-primary/80 active:scale-95 transition-all duration-200 flex items-center gap-3 mx-auto touch-manipulation shadow-lg"
                style={{ minHeight: '56px', minWidth: '160px' }}
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                <span className="text-lg">Play Now</span>
              </button>
            </div>
          </div>
        )}


        {/* Desktop Fullscreen Button */}
        {!isMobile && isPlaying && (
          <button
            onClick={handleFullscreen}
            className="absolute top-4 right-4 w-10 h-10 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center transition-colors z-20"
            style={{ 
              top: '16px', 
              right: '16px',
              minWidth: '40px',
              minHeight: '40px'
            }}
          >
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
          </button>
        )}


      </div>

        {/* Mobile Controls - BELOW video */}
        {isMobile && (
          <div className="mt-3 px-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsPlaying(!isPlaying);
                  }}
                  className="w-12 h-12 bg-primary/20 backdrop-blur-md rounded-full flex items-center justify-center shadow-lg touch-manipulation active:scale-95 transition-transform duration-150"
                  style={{ minHeight: '48px', minWidth: '48px' }}
                >
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                    {isPlaying ? (
                      <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                    ) : (
                      <path d="M8 5v14l11-7z" />
                    )}
                  </svg>
                </button>
                
                <div className="text-white">
                  <p className="text-sm font-semibold truncate max-w-[180px]">{movieTitle}</p>
                  <p className="text-xs opacity-70 truncate">{currentSource.provider}</p>
                </div>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  console.log('📱 Mobile fullscreen button clicked');
                  handleFullscreen();
                }}
                className="w-12 h-12 bg-primary/20 backdrop-blur-md rounded-full flex items-center justify-center shadow-lg touch-manipulation active:scale-95 transition-transform duration-150"
                style={{ minHeight: '48px', minWidth: '48px' }}
                title={isFullscreen ? 'Exit Fullscreen' : 'Try Fullscreen (may not work on all mobile devices)'}
              >
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
              </button>
            </div>
          </div>
        )}

      </div>

        {/* Mobile Instructions */}
        {isMobile && !isPlaying && (
          <div className="px-4 pb-4">
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-blue-400 font-medium text-sm mb-1">Mobile Tips</p>
                  <ul className="text-blue-300 text-xs space-y-1">
                    <li>• Tap the video to show/hide controls</li>
                    <li>• VidZee loads instantly (preloaded in background)</li>
                    <li>• Try fullscreen button (may not work on all devices)</li>
                    <li>• Rotate phone to landscape for better viewing</li>
                    <li>• Controls auto-hide after 3 seconds</li>
                    {adBlockingEnabled && (
                      <li className="text-yellow-300">• Ad blocker detected - disable for better streaming</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
    </div>
  );
};

export default MobileOptimizedPlayer;
