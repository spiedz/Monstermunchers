import React, { useState, useEffect, useRef, useCallback } from 'react';
import { videoPreloadService } from '../services/videoPreloadService';
import { userPreferencesService } from '../services/userPreferencesService';
import { analyticsService } from '../services/analyticsService';
import { vidzeeOptimizer } from '../services/vidzeeOptimizer';

interface SimpleVideoPlayerProps {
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
  onPlayStart?: () => void;
}

const SimpleVideoPlayer: React.FC<SimpleVideoPlayerProps> = ({ 
  sources, 
  movieTitle, 
  tmdbId,
  type = 'movie',
  season,
  episode,
  onPlayStart
}) => {
  // * Debug logging
  if (process.env.NODE_ENV === 'development') {
    console.log('%c🎥 VIDEO PLAYER DEBUG', 'background: #ff6b6b; color: white; font-size: 16px; font-weight: bold; padding: 4px;');
    console.log('📺 SimpleVideoPlayer received sources:', sources);
    console.log('📺 SimpleVideoPlayer sources count:', sources?.length || 0);
    if (sources && sources.length > 0) {
      console.log('✅ SOURCES RECEIVED - Player should render!');
      console.table(sources.map(s => ({ Provider: s.provider, Name: s.name })));
    } else {
      console.error('❌ NO SOURCES - Player will show error!');
    }
  }
  
  // Initialize with user's preferred source or fallback to first available
  const [currentSource, setCurrentSource] = useState<{name: string; url: string; provider: string} | null>(() => {
    if (!sources || sources.length === 0) {
      console.error('❌ SimpleVideoPlayer: No sources provided!');
      return null;
    }
    const bestSource = userPreferencesService.getBestAvailableSource(sources);
    return bestSource || sources[0];
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [adBlockingEnabled, setAdBlockingEnabled] = useState(false);
  
  // * Check if running in PWA mode
  const [isPWA, setIsPWA] = useState(false);
  
  useEffect(() => {
    const checkPWAMode = () => {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                          (window.navigator as any).standalone ||
                          document.referrer.includes('android-app://');
      setIsPWA(isStandalone);
    };
    checkPWAMode();
  }, []);
  const [preloadedSources, setPreloadedSources] = useState<typeof sources>(sources);
  const [isPreloading, setIsPreloading] = useState(false);
  const [preloadedVidZee, setPreloadedVidZee] = useState(false);
    const [showLoadingOptimization, setShowLoadingOptimization] = useState(false);
  const [showManualRefresh, setShowManualRefresh] = useState(false);
  const [isInfiniteLoading, setIsInfiniteLoading] = useState(false);
  
  const playerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const vidzeeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const backgroundPreloadRef = useRef<HTMLIFrameElement | null>(null);

  // Enhanced mobile device detection with screen size tracking
  useEffect(() => {
    const checkMobile = () => {
      const width = window.innerWidth;
      const mobile = width < 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      setIsMobile(mobile);

      // Add mobile class to body for global CSS targeting
      if (mobile) {
        document.body.classList.add('mobile-device');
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
      document.body.classList.remove('mobile-device');
    };
  }, []);

  // SMART PRELOADING: Different strategy for mobile vs desktop
  // Mobile: Only preload VidKing (primary source) to avoid conflicts
  // Desktop: Preload all sources for instant switching
  useEffect(() => {
    if (!tmdbId || sources.length === 0) return;
    
    const preloadedIframes: HTMLIFrameElement[] = [];
    
    if (isMobile) {
      // MOBILE: Preload VidZee (default) and VidKing (fallback) with optimized settings
      const vidzeeSource = sources.find(s => s.name === 'vidzee');
      
      if (vidzeeSource) {
        if (process.env.NODE_ENV === 'development') {
          console.log('📱 MOBILE PRELOAD: Preloading VidZee (mobile default)');
        }
        
        const preloadIframe = document.createElement('iframe');
        preloadIframe.src = vidzeeSource.url;
        preloadIframe.style.position = 'fixed';
        preloadIframe.style.top = '-9999px';
        preloadIframe.style.left = '-9999px';
        preloadIframe.style.width = '640px';
        preloadIframe.style.height = '360px';
        preloadIframe.style.opacity = '0';
        preloadIframe.style.pointerEvents = 'none';
        preloadIframe.style.zIndex = '-9999';
        preloadIframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-orientation-lock allow-pointer-lock allow-top-navigation allow-top-navigation-by-user-activation');
        preloadIframe.setAttribute('loading', 'eager');
        
        preloadIframe.onload = () => {
          if (process.env.NODE_ENV === 'development') {
            console.log('✅ VidZee preloaded successfully on mobile');
          }
        };
        
        preloadIframe.onerror = () => {
          if (process.env.NODE_ENV === 'development') {
            console.warn('⚠️ VidZee preload failed on mobile');
          }
        };
        
        document.body.appendChild(preloadIframe);
        preloadedIframes.push(preloadIframe);
        backgroundPreloadRef.current = preloadIframe;
        
        if (process.env.NODE_ENV === 'development') {
          console.log('🎬 Preloading VidZee for mobile:', vidzeeSource.url);
        }
      }
      
      // Don't preload VidKing on mobile to avoid conflicts (like old builds)
      // VidKing will load on-demand when user switches to it
      if (process.env.NODE_ENV === 'development') {
        console.log('📱 MOBILE: Skipping VidKing preload to avoid conflicts (like old builds)');
      }
    } else {
      // DESKTOP: Preload all sources with staggered delays
      const sourcesToPreload = [
        sources.find(s => s.name === 'vidking'),
        sources.find(s => s.name === 'vidzee'),
        sources.find(s => s.name === 'movies111'),
        sources.find(s => s.name === 'vidlink'),
        sources.find(s => s.name === 'mapple')
      ].filter(Boolean);

      if (process.env.NODE_ENV === 'development') {
        console.log('🚀 DESKTOP PRELOAD: Starting background preload for', sourcesToPreload.length, 'sources');
      }

      sourcesToPreload.forEach((source, index) => {
        if (!source) return;
        
        const delay = index * 500; // Stagger creation
        
        setTimeout(() => {
          const preloadIframe = document.createElement('iframe');
          preloadIframe.src = source.url;
          preloadIframe.style.position = 'fixed';
          preloadIframe.style.top = '-9999px';
          preloadIframe.style.left = '-9999px';
          preloadIframe.style.width = '640px';
          preloadIframe.style.height = '360px';
          preloadIframe.style.opacity = '0';
          preloadIframe.style.pointerEvents = 'none';
          preloadIframe.style.zIndex = '-9999';
          preloadIframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
          preloadIframe.setAttribute('loading', 'eager');
          
          preloadIframe.onload = () => {
            if (process.env.NODE_ENV === 'development') {
              console.log(`✅ Preloaded ${source.name} successfully`);
            }
          };
          
          preloadIframe.onerror = () => {
            if (process.env.NODE_ENV === 'development') {
              console.warn(`⚠️ Failed to preload ${source.name}`);
            }
          };
          
          document.body.appendChild(preloadIframe);
          preloadedIframes.push(preloadIframe);

          if (process.env.NODE_ENV === 'development') {
            console.log(`🎬 Preloading ${source.name}:`, source.url);
          }
        }, delay);
      });

      backgroundPreloadRef.current = preloadedIframes[0] || null;
    }

    // Cleanup on unmount
    return () => {
      preloadedIframes.forEach(iframe => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      });
      backgroundPreloadRef.current = null;
    };
  }, [tmdbId, sources, isMobile]);

  // Ad blocking detection and popup prevention
  useEffect(() => {
    const detectAdBlocking = async () => {
      try {
        const testAd = document.createElement('div');
        testAd.innerHTML = '&nbsp;';
        testAd.className = 'adsbox';
        document.body.appendChild(testAd);
        
        setTimeout(() => {
          const isBlocked = testAd.offsetHeight === 0;
          setAdBlockingEnabled(isBlocked);
          console.log('🛡️ Ad blocking detected:', isBlocked);
          document.body.removeChild(testAd);
        }, 100);
      } catch (error) {
        console.log('🛡️ Ad blocking detection failed:', error);
      }
    };

    // GENTLE ad blocking - only for 111Movies and Movies111 (not VidKing/VidZee)
    const blockPopups = () => {
      if (!currentSource) return; // Guard against null
      
      // Only apply aggressive blocking for sources that actually show popups
      if (currentSource.name !== 'movies111' && currentSource.name !== '111movies') {
        return; // Don't interfere with VidKing/VidZee
      }

      // Store original functions to restore later
      const originalOpen = window.open;
      const originalFocus = window.focus;
      
      // Only override for problematic sources
      window.open = function(url, name, specs) {
        if (process.env.NODE_ENV === 'development') {
          console.log('🚫 Popup blocked for', currentSource.name, ':', url);
        }
        return null;
      };

      // Only block focus for 111Movies
      if (currentSource.name === 'movies111') {
        window.focus = function() {
          if (document.hasFocus()) {
            return originalFocus.call(window);
          } else {
            if (process.env.NODE_ENV === 'development') {
              console.log('🚫 Focus call blocked for', currentSource.name);
            }
            return;
          }
        };
      }

      // Mobile-specific ad blocking for Chrome mobile
      if (isMobile) {
        // Block mobile-specific ad patterns
        const blockMobileAds = () => {
          // Block mobile popup patterns
          const originalAlert = window.alert;
          window.alert = function(message) {
            if (process.env.NODE_ENV === 'development') {
              console.log('🚫 Mobile alert blocked:', message);
            }
            // Block alert-based ads on mobile
            return;
          };

          // Block mobile redirect patterns
          const originalLocation = window.location;
          Object.defineProperty(window, 'location', {
            get: function() {
              return originalLocation;
            },
            set: function(url) {
              if (typeof url === 'string' && (
                url.includes('doubleclick') ||
                url.includes('googleads') ||
                url.includes('popunder') ||
                url.includes('redirect')
              )) {
                if (process.env.NODE_ENV === 'development') {
                  console.log('🚫 Mobile redirect blocked:', url);
                }
                return;
              }
              originalLocation.href = url;
            }
          });

          // Block mobile touch events that might trigger ads
          document.addEventListener('touchstart', function(e) {
            const target = e.target as HTMLElement;
            if (target && (
              target.classList.contains('ad') ||
              target.id.includes('ad') ||
              target.className.toString().includes('popup') ||
              target.style.position === 'fixed' ||
              target.style.zIndex === '999999'
            )) {
              if (process.env.NODE_ENV === 'development') {
                console.log('🚫 Mobile touch ad blocked:', target);
              }
              e.preventDefault();
              e.stopPropagation();
              return false;
            }
          }, true);

          // Block mobile-specific ad injection
          const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
              if (mutation.type === 'childList') {
                mutation.addedNodes.forEach((node) => {
                  if (node.nodeType === Node.ELEMENT_NODE) {
                    const element = node as Element;
                    
                    // Remove mobile ad patterns - more comprehensive for 111Movies
                    if (element.tagName === 'DIV' && (
                      element.classList.contains('ad') ||
                      element.classList.contains('ads') ||
                      element.classList.contains('popup') ||
                      element.classList.contains('overlay') ||
                      element.classList.contains('banner') ||
                      (element as HTMLElement).style.position === 'fixed' ||
                      (element as HTMLElement).style.zIndex === '999999' ||
                      (element as HTMLElement).style.zIndex === '99999' ||
                      (element as HTMLElement).style.zIndex === '9999' ||
                      (element as HTMLElement).style.width === '100%' ||
                      (element as HTMLElement).style.height === '250px' ||
                      (element as HTMLElement).style.height === '300px'
                    )) {
                      if (process.env.NODE_ENV === 'development') {
                        console.log('🚫 Mobile ad element removed:', element);
                      }
                      element.remove();
                    }
                    
                    // Remove mobile ad iframes - more comprehensive
                    if (element.tagName === 'IFRAME' &&
                        (element.getAttribute('src')?.includes('doubleclick') ||
                         element.getAttribute('src')?.includes('googleads') ||
                         element.getAttribute('src')?.includes('googlesyndication') ||
                         element.getAttribute('src')?.includes('popunder') ||
                         element.getAttribute('src')?.includes('redirect') ||
                         element.getAttribute('src')?.includes('ads') ||
                         element.getAttribute('src')?.includes('popup'))) {
                      if (process.env.NODE_ENV === 'development') {
                        console.log('🚫 Mobile ad iframe removed:', element);
                      }
                      element.remove();
                    }
                  }
                });
              }
            });
          });

          observer.observe(document.body, {
            childList: true,
            subtree: true
          });
        };

        blockMobileAds();
      }

      // Enhanced 111Movies-specific ad blocking
      if (currentSource.name === 'movies111') {
        const block111MoviesAds = () => {
          // Override setTimeout to catch delayed ad injection
          const originalSetTimeout = window.setTimeout;
          window.setTimeout = function(callback: TimerHandler, delay?: number, ...args: any[]) {
            if (typeof callback === 'function') {
              const callbackString = callback.toString();
              if (callbackString.includes('open') || callbackString.includes('location') || callbackString.includes('alert')) {
                if (process.env.NODE_ENV === 'development') {
                  console.log('🚫 Delayed ad injection blocked');
                }
                return 0; // Return a dummy timeout ID
              }
            }
            return originalSetTimeout(callback, delay, ...args);
          } as typeof setTimeout;

          // Override setInterval for repeated ad attempts
          const originalSetInterval = window.setInterval;
          window.setInterval = function(callback: TimerHandler, delay?: number, ...args: any[]) {
            if (typeof callback === 'function') {
              const callbackString = callback.toString();
              if (callbackString.includes('open') || callbackString.includes('location') || callbackString.includes('alert')) {
                if (process.env.NODE_ENV === 'development') {
                  console.log('🚫 Interval ad injection blocked');
                }
                return 0; // Return a dummy interval ID
              }
            }
            return originalSetInterval(callback, delay, ...args);
          } as typeof setInterval;

          // Enhanced MutationObserver specifically for 111Movies patterns
          const aggressiveObserver = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
              if (mutation.type === 'childList') {
                mutation.addedNodes.forEach((node) => {
                  if (node.nodeType === Node.ELEMENT_NODE) {
                    const element = node as Element;

                    // More aggressive removal for 111Movies ads
                    if (element.tagName === 'DIV' || element.tagName === 'IFRAME') {
                      const style = (element as HTMLElement).style;
                      const src = element.getAttribute && element.getAttribute('src');

                      // Remove elements that match 111Movies ad patterns
                      if (
                        // Fixed position overlays
                        (style.position === 'fixed' && (style.top === '0px' || style.bottom === '0px')) ||
                        // High z-index overlays
                        (style.zIndex === '999999' || style.zIndex === '99999' || style.zIndex === '9999') ||
                        // Full width elements (likely banners)
                        (style.width === '100%' && (style.height === '250px' || style.height === '300px')) ||
                        // Ad iframes
                        (src && (src.includes('doubleclick') || src.includes('googleads') || src.includes('ads'))) ||
                        // Elements with suspicious onclick handlers
                        element.getAttribute('onclick')?.includes('window.open') ||
                        element.getAttribute('onclick')?.includes('location')
                      ) {
                        if (process.env.NODE_ENV === 'development') {
                          console.log('🚫 111Movies ad element removed:', element);
                        }
                        element.remove();
                      }
                    }
                  }
                });
              }
            });
          });

          aggressiveObserver.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style', 'onclick', 'src']
          });

          if (process.env.NODE_ENV === 'development') {
            console.log('🔥 Enhanced 111Movies ad blocking activated');
          }
        };

        block111MoviesAds();
      }

      // Add click event listener to intercept and block ad clicks
      document.addEventListener('click', function(e) {
        const target = e.target as HTMLElement;
        // Block clicks on elements that might be ads
        if (target && (
          target.classList.contains('ad') ||
          target.id.includes('ad') ||
          target.className.toString().includes('popup') ||
          (target as HTMLAnchorElement).href?.includes('doubleclick') ||
          (target as HTMLAnchorElement).href?.includes('googleads')
        )) {
          if (process.env.NODE_ENV === 'development') {
            console.log('🚫 Ad click blocked:', target);
          }
          e.preventDefault();
          e.stopPropagation();
          return false;
        }
      }, true); // Use capture phase
    };

    detectAdBlocking();
    blockPopups();
    
    // Add escape key handler to exit fullscreen
    const handleEscapeKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {
          // Ignore errors, browser might handle it automatically
        });
      }
    };
    
    document.addEventListener('keydown', handleEscapeKey);
    
    return () => {
      document.removeEventListener('keydown', handleEscapeKey);
    };
  }, []);

  // GENTLE ad blocking - For 111Movies AND VidKing on mobile
  useEffect(() => {
    if (!currentSource) return; // Guard against null
    
    // Apply blocking to sources that show popups
    if (currentSource.name !== 'movies111' && 
        currentSource.name !== '111movies' && 
        !(currentSource.name === 'vidking' && isMobile)) {
      return; // Don't interfere with VidKing/VidZee on desktop
    }

    console.log(`🛡️ Applying gentle ad blocking for ${currentSource.name}`);
    
    // Store original functions to restore later
    const originalOpen = window.open;
    
    // Block popups for problematic sources
    window.open = function(url, name, specs) {
      if (process.env.NODE_ENV === 'development') {
        console.log(`🚫 ${currentSource.name} popup blocked:`, url);
      }
      return null;
    };

    // Mobile-specific re-blocking - For 111Movies AND VidKing on mobile
    if (isMobile && (currentSource.name === 'movies111' || currentSource.name === 'vidking')) {
      console.log(`🛡️ Applying mobile-specific ad blocking for ${currentSource.name}`);
      
      // Block clicks that spawn new windows/tabs (only inside video player)
      const blockAdClicks = (e: Event) => {
        const target = e.target as HTMLElement;
        
        // Only block clicks inside the video player container
        const playerContainer = playerRef.current;
        if (!playerContainer || !playerContainer.contains(target)) {
          return; // Allow clicks outside player
        }
        
        // Block suspicious links only
        if (target && target.tagName === 'A') {
          const link = target as HTMLAnchorElement;
          if (link.target === '_blank' && (link.href.includes('doubleclick') || link.href.includes('googleads'))) {
            if (process.env.NODE_ENV === 'development') {
              console.log('🚫 Blocked suspicious ad link inside video player');
            }
            e.preventDefault();
            e.stopPropagation();
            return false;
          }
        }
      };
      
      document.addEventListener('click', blockAdClicks, true);
      
      return () => {
        document.removeEventListener('click', blockAdClicks, true);
        // Restore original window.open
        window.open = originalOpen;
      };
    }

    // Restore original functions when component unmounts or source changes
    return () => {
      window.open = originalOpen;
    };
  }, [currentSource, isMobile]);

  // * MonsterMunchers iframe API listener - for better player control
  useEffect(() => {
    if (currentSource?.name !== 'monstermunchers-filemoon') return;
    
    const handlePlayerMessage = (event: MessageEvent) => {
      // Verify origin for security
      if (!event.origin.includes('monstermunchers.xyz') && !event.origin.includes('seekstreaming.com')) {
        return;
      }
      
      const data = event.data;
      
      // Player is ready
      if (data.playerStatus === 'Ready') {
        if (process.env.NODE_ENV === 'development') {
          console.log('✅ MonsterMunchers player ready!');
        }
        setIsLoading(false);
        setIsPlaying(true);
        
        // Call onPlayStart callback
        if (onPlayStart) {
          onPlayStart();
        }
      }
      
      // Player time update
      if (data.currentTime !== undefined) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`⏱️ Player time: ${data.currentTime}s`);
        }
      }
      
      // Player duration
      if (data.duration !== undefined) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`📊 Video duration: ${data.duration}s`);
        }
      }
    };
    
    window.addEventListener('message', handlePlayerMessage);
    
    return () => {
      window.removeEventListener('message', handlePlayerMessage);
    };
  }, [currentSource, onPlayStart]);

  // Preloading and optimization
  useEffect(() => {
    if (!tmdbId) return;

    const initializePreloading = async () => {
      console.log('🚀 Initializing preloading for:', { tmdbId, type, season, episode });
      
      try {
        // Preload current video
        if (type === 'movie') {
          await videoPreloadService.preloadVideo(tmdbId, 'movie');
        } else if (type === 'tv' && season && episode) {
          await videoPreloadService.preloadVideo(tmdbId, 'tv', season, episode);
        }

        // Get preloaded sources
        const preloaded = videoPreloadService.getPreloadedVideo(tmdbId, type, season, episode);
        if (preloaded) {
          console.log('✅ Found preloaded sources:', preloaded);
          
          // Update sources with preloaded URLs
          const updatedSources = sources.map(source => {
            const preloadedUrl = preloaded.streamingUrls[source.name as keyof typeof preloaded.streamingUrls];
            return preloadedUrl ? { ...source, url: preloadedUrl } : source;
          });
          
          setPreloadedSources(updatedSources);
        }

        // Preload VidZee specifically for instant loading
        const vidzeeSource = sources.find(s => s.name === 'vidzee');
        if (vidzeeSource?.url) {
          console.log('🎬 Starting VidZee preload:', vidzeeSource.url);
          setIsPreloading(true);
          
          try {
            await vidzeeOptimizer.preloadVidZeeUrls([vidzeeSource.url]);
            setPreloadedVidZee(true);
            console.log('✅ VidZee preloaded successfully');
          } catch (error) {
            console.warn('⚠️ VidZee preload failed:', error);
          } finally {
            setIsPreloading(false);
          }
        }

        // Note: VidKing + all sources are now aggressively preloaded in background iframes (see lines 80-156)
        // This eliminates the 5-6 second wait when users click play on new movies
        // The preloaded iframes do the heavy lifting (source finding, player init, buffering) before play button is clicked

      } catch (error) {
        console.warn('⚠️ Preloading failed:', error);
        setIsPreloading(false);
      }
    };

    // Start preloading after a short delay
    const timeoutId = setTimeout(initializePreloading, 1000);
    
    return () => clearTimeout(timeoutId);
  }, [tmdbId, type, season, episode, sources]);

  // Sandbox and referrer policy optimization
  const getOptimizedSandboxSettings = useCallback((sourceName: string) => {
    switch (sourceName) {
      case 'monstermunchers-filemoon':
        // No sandbox for MonsterMunchers (our own content - full trust)
        return undefined;
      case 'vidking':
        // Production configuration for VidKing - exactly like working backup
        return 'allow-scripts allow-same-origin allow-presentation allow-forms';
      case 'vidzee':
        // Very permissive for VidZee to handle CORS and internal proxy issues
        return 'allow-scripts allow-same-origin allow-presentation allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads allow-modals allow-orientation-lock allow-pointer-lock allow-top-navigation allow-top-navigation-by-user-activation';
      case 'movies111':
        // No sandbox for 111Movies (they require it completely disabled)
        return undefined;
      case 'vidlink':
        // No sandbox for VidLink (they require it disabled)
        return undefined;
      case 'mapple':
        // No sandbox for Mapple (they require it disabled)
        return undefined;
      default:
        return 'allow-scripts allow-same-origin allow-forms allow-presentation';
    }
  }, [isMobile]);

  const getOptimizedReferrerPolicy = useCallback((sourceName: string) => {
    switch (sourceName) {
      case 'monstermunchers-filemoon':
        // No referrer restrictions for our own content
        return 'no-referrer-when-downgrade' as const;
      case 'vidking':
        // Standard referrer policy for Vidking (clean player)
        return 'no-referrer-when-downgrade' as const;
      case 'movies111':
      case 'mapple':
      case 'vidlink':
        // Most permissive for sources that require it
        return 'unsafe-url' as const;
      case 'vidzee':
        // Most permissive for VidZee to bypass CORS issues
        return 'unsafe-url' as const;
      default:
        return 'no-referrer-when-downgrade' as const;
    }
  }, []);

  // Enhanced player URL generation with optimization - MEMOIZED to prevent infinite re-renders
  const [memoizedPlayerUrl, setMemoizedPlayerUrl] = useState<string>('');
  const [lastSourceName, setLastSourceName] = useState<string>('');

  const getPlayerUrl = useCallback(() => {
    if (!currentSource) return ''; // Guard against null
    
    // Only regenerate URL if source has actually changed to prevent infinite re-renders
    if (currentSource.name === lastSourceName && memoizedPlayerUrl) {
      return memoizedPlayerUrl;
    }

    // Use preloaded sources if available
    const preloadedSource = preloadedSources.find(s => s.name === currentSource.name);
    const urlToUse = preloadedSource?.url || currentSource.url;
    
    let finalUrl = urlToUse;
    
    if (currentSource.name === 'monstermunchers-filemoon') {
      // * Enable iframe API for MonsterMunchers player (for better control and tracking)
      const hasHash = finalUrl.includes('#');
      const hasParams = finalUrl.includes('?');
      
      if (hasHash) {
        // URL format: https://domain.com/#videoId
        // Add API param after the hash: https://domain.com/#videoId&api=all
        finalUrl = `${finalUrl}&api=all`;
      } else if (hasParams) {
        // URL format: https://domain.com/v/videoId?param=value
        finalUrl = `${finalUrl}&api=all`;
      } else {
        // URL format: https://domain.com/v/videoId
        finalUrl = `${finalUrl}?api=all`;
      }
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🎬 MonsterMunchers player URL with API enabled:', finalUrl);
      }
    } else if (currentSource.name === 'vidking') {
      // * Optimize Vidking with autoPlay for instant playback (per Vidking docs)
      const hasParams = finalUrl.includes('?');
      finalUrl = `${finalUrl}${hasParams ? '&' : '?'}autoPlay=true`;
    } else if (currentSource.name === 'vidzee' || currentSource.name === 'alternative') {
      // Use VidZee optimizer for enhanced performance - but cache the result
      finalUrl = vidzeeOptimizer.optimizeVidZeeUrl(urlToUse);
    }
    
    // Cache the result to prevent constant regeneration
    setMemoizedPlayerUrl(finalUrl);
    setLastSourceName(currentSource.name);
    
    return finalUrl;
  }, [currentSource, preloadedSources, lastSourceName, memoizedPlayerUrl]);

  // Enhanced fullscreen handling for mobile
  const handleFullscreen = useCallback(async () => {
    if (process.env.NODE_ENV === 'development') {
      console.log('📱 Fullscreen button clicked');
    }
    
    // Prevent multiple rapid clicks
    const button = document.activeElement as HTMLElement;
    if (button) {
      button.blur();
    }
    
    // Exit fullscreen if already in fullscreen
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
        if (process.env.NODE_ENV === 'development') {
          console.log('✅ Fullscreen exited');
        }
        return;
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.log('❌ Exit fullscreen failed:', err);
        }
      }
    }
    
    // Enter fullscreen
    if (!document.fullscreenElement) {
      const element = playerRef.current;
      if (!element) return;
      
      try {
        // Try different fullscreen methods for better mobile support
        if (element.requestFullscreen) {
          await element.requestFullscreen();
        } else if ((element as any).webkitRequestFullscreen) {
          await (element as any).webkitRequestFullscreen();
        } else if ((element as any).mozRequestFullScreen) {
          await (element as any).mozRequestFullScreen();
        } else if ((element as any).msRequestFullscreen) {
          await (element as any).msRequestFullscreen();
        } else {
          // Fallback: try iframe fullscreen
          const iframe = iframeRef.current;
          if (iframe && (iframe as any).requestFullscreen) {
            await (iframe as any).requestFullscreen();
          } else {
            throw new Error('Fullscreen not supported');
          }
        }
        
        if (process.env.NODE_ENV === 'development') {
          console.log('✅ Fullscreen activated');
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.log('❌ Fullscreen failed:', err);
        }
        
        // Mobile-friendly fallback message
        if (isMobile) {
          alert('Tip: Rotate your device to landscape mode for a better viewing experience, or try the fullscreen button inside the video player.');
        } else {
          alert('Fullscreen not supported. Try using the fullscreen button inside the video player.');
        }
      }
    } else {
      // Exit fullscreen
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        } else if ((document as any).mozCancelFullScreen) {
          await (document as any).mozCancelFullScreen();
        } else if ((document as any).msExitFullscreen) {
          await (document as any).msExitFullscreen();
        }
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.log('❌ Exit fullscreen failed:', err);
        }
      }
    }
  }, [isMobile]);

  const handlePlayerClick = useCallback(() => {
    // Player click handler - simplified
  }, []);

  const handlePlay = () => {
    if (!currentSource) return; // Guard against null
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 Enhanced Play clicked for:', currentSource.provider);
    }
    
    setIsPlaying(true);
    setIsLoading(true);
    setShowManualRefresh(false);
    setShowLoadingOptimization(false);
    
    // Call onPlayStart callback if provided
    if (onPlayStart) {
      onPlayStart();
    }

    // Clear any existing timeouts
    if (vidzeeTimeoutRef.current) {
      clearTimeout(vidzeeTimeoutRef.current);
    }

        // Enhanced timeout system based on source - Give Vidking plenty of time on mobile
        const getTimeoutDuration = () => {
          switch (currentSource.name) {
            case 'vidking':
              return isMobile ? 25000 : 20000; // Give VidKing reasonable time on mobile (25s) - like old builds
            case 'vidzee':
            case 'alternative':
              return preloadedVidZee ? 15000 : 30000; // Much more time for VidZee CORS issues
            case 'movies111':
              return 12000; // 111Movies usually loads faster
            case 'mapple':
              return 15000; // Mapple moderate timeout
            case 'vidlink':
              return 15000; // VidLink moderate timeout
            default:
              return 18000; // Increased default timeout
          }
        };

    const timeoutDuration = getTimeoutDuration();

    // Set source-specific timeout
    vidzeeTimeoutRef.current = setTimeout(() => {
      if (isLoading) {
        if (process.env.NODE_ENV === 'development') {
          console.warn(`⚠️ ${currentSource.provider} loading timeout (${timeoutDuration}ms)`);
        }
        
        // Vidking mobile - Just show manual options, don't force stop
        if (currentSource.name === 'vidking' && isMobile) {
          if (process.env.NODE_ENV === 'development') {
            console.log('📱 Vidking mobile timeout - showing manual switch options');
          }
          setShowLoadingOptimization(true); // Show manual switch options but keep loading
        }
        // VidZee infinite loading detection and auto-fallback
        else if (currentSource.name === 'vidzee' || currentSource.name === 'alternative') {
          setIsInfiniteLoading(true);
          setIsLoading(false);
          setShowLoadingOptimization(true);
          setShowManualRefresh(true);
          
          // Auto-switch to 111Movies after VidZee timeout
          const fallbackSource = sources.find(s => s.name === 'movies111');
          if (fallbackSource && sources.length > 1) {
            if (process.env.NODE_ENV === 'development') {
              console.log('🔄 VidZee infinite loading detected, auto-switching to 111Movies');
            }
            setTimeout(() => {
              handleSourceChange(fallbackSource);
              setTimeout(() => handlePlay(), 1000);
            }, 2000); // Faster fallback for CORS/server errors
          }
        } else {
          setIsLoading(false);
          setShowLoadingOptimization(true);
        }
      }
    }, timeoutDuration);

    // Show optimization tips for slow sources
    if (currentSource.name === 'vidzee' && !preloadedVidZee) {
      setTimeout(() => {
        if (isLoading) {
          setShowLoadingOptimization(true);
        }
      }, 5000);
    }
  };

  const handleSourceChange = (source: typeof currentSource) => {
    if (!source || !currentSource) return; // Guard against null
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 Enhanced Source change to:', source.provider);
    }
    
    // Track source change analytics
    analyticsService.trackSourceChange(
      currentSource.name,
      source.name,
      'movie', // This would need to be passed as a prop
      'Movie Title' // This would need to be passed as a prop
    );
    
    // Save user's preferred source for future sessions
    userPreferencesService.savePreferredSource(source.name);
    
    // Clear any existing timeouts
    if (vidzeeTimeoutRef.current) {
      clearTimeout(vidzeeTimeoutRef.current);
    }
    
    setCurrentSource(source);
    setUserManuallySelectedSource(true); // Mark as manually selected to prevent auto-switching
    setIsPlaying(false);
    setIsLoading(false);
    setShowLoadingOptimization(false);
    setShowManualRefresh(false);
    setIsInfiniteLoading(false);
    
    // Reset retry count when switching sources
    // Note: VidZee retry functionality removed
    
    // Clear VidZee performance metrics if switching from VidZee
    if (currentSource.name === 'vidzee' || currentSource.name === 'alternative') {
      vidzeeOptimizer.getPerformanceMetrics(); // Just clear the metrics, don't log
    }
  };

  // Track if user has manually selected a source to prevent auto-switching
  const [userManuallySelectedSource, setUserManuallySelectedSource] = useState(false);
  
  // Reset manual selection flag when sources change (new movie/episode)
  useEffect(() => {
    setUserManuallySelectedSource(false);
  }, [sources]);
  
  // Update current source when sources change (e.g., new movie/episode)
  // Only auto-select best source if user hasn't manually chosen a source
  useEffect(() => {
    if (!currentSource) return; // Guard against null
    
    if (sources && sources.length > 0) {
      // Check if current source is still available
      const currentSourceStillAvailable = sources.find(s => s.name === currentSource.name);
      
      if (!currentSourceStillAvailable) {
        // Current source is no longer available, find a new one
        const bestSource = userPreferencesService.getBestAvailableSource(sources);
        if (bestSource) {
          setCurrentSource(bestSource);
          setUserManuallySelectedSource(false); // Reset manual selection flag
          if (process.env.NODE_ENV === 'development') {
            console.log('🎯 Current source no longer available, switching to:', bestSource.name);
          }
        }
      } else if (!userManuallySelectedSource) {
        // Only auto-switch to better source if user hasn't manually selected one
        const bestSource = userPreferencesService.getBestAvailableSource(sources);
        if (bestSource && bestSource.name !== currentSource.name) {
          setCurrentSource(bestSource);
          if (process.env.NODE_ENV === 'development') {
            console.log('🎯 Better source available, switching to:', bestSource.name);
          }
        }
      } else {
        // User has manually selected a source, respect their choice
        if (process.env.NODE_ENV === 'development') {
          console.log('🎯 User manually selected source, respecting choice:', currentSource.name);
        }
      }
    }
  }, [sources, currentSource, userManuallySelectedSource]);

  // * Show error if no sources provided
  if (!sources || sources.length === 0) {
    return (
      <div className="w-full max-w-4xl mx-auto p-8 bg-red-900/20 border border-red-500/50 rounded-lg text-center">
        <h3 className="text-xl font-bold text-red-400 mb-2">❌ No Video Sources Available</h3>
        <p className="text-gray-300">
          Unable to load video sources. This might be a temporary issue.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/80"
        >
          Reload Page
        </button>
      </div>
    );
  }

  if (!currentSource) {
    return (
      <div className="w-full max-w-4xl mx-auto p-8 bg-yellow-900/20 border border-yellow-500/50 rounded-lg text-center">
        <h3 className="text-xl font-bold text-yellow-400 mb-2">⚠️ No Source Selected</h3>
        <p className="text-gray-300">
          Please select a video source to continue.
        </p>
      </div>
    );
  }

  // * After this point, currentSource is guaranteed to be non-null
  // * We use non-null assertion (!) below to satisfy TypeScript

  return (
    <div className="w-full max-w-4xl mx-auto">
      
      {/* Source Selection - Above Player (Mobile) */}
      {isMobile && sources.length > 1 && (
        <div className="mb-3 px-4">
          <div className="flex flex-wrap gap-2">
            {sources.map((source) => {
              const isPreferred = userPreferencesService.getPreferredSource() === source.name;
              return (
                <button
                  key={source.name}
                  onClick={() => handleSourceChange(source)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 ${
                    currentSource!.name === source.name
                      ? 'bg-primary text-white'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {isPreferred && <span className="mr-1">⭐</span>}
                  {source.provider}
                  {(source.name === 'mapple' || source.name === 'vidlink') && (
                    <span className="ml-1 text-yellow-300 text-[10px] font-bold">(ADS)</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Source Selection - Above Player (Desktop) */}
      {!isMobile && sources.length > 1 && (
        <div className="mb-4">
          <div className="flex flex-wrap gap-3 justify-center">
            {sources.map((source) => {
              const isPreferred = userPreferencesService.getPreferredSource() === source.name;
              return (
                <button
                  key={source.name}
                  onClick={() => handleSourceChange(source)}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                    currentSource.name === source.name
                      ? 'bg-primary text-white shadow-lg'
                      : 'bg-white/10 text-white hover:bg-white/20 hover:scale-105'
                  }`}
                >
                  {isPreferred && <span className="mr-2">⭐</span>}
                  {source.provider}
                  {(source.name === 'mapple' || source.name === 'vidlink') && (
                    <span className="ml-2 text-yellow-300 text-xs font-bold">(ADS)</span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="text-center text-xs text-gray-400 mt-2">
            ⭐ = Your preferred source • Selections are saved automatically
          </p>
        </div>
      )}

      {/* Main Player Container */}
      <div 
        ref={playerRef}
        className={`relative bg-black rounded-xl overflow-hidden ${
          isFullscreen ? 'fixed inset-0 z-50' : 'mb-4'
        } ${isMobile ? 'mx-4' : 'mx-0'}`}
        style={{
          height: isMobile ? '225px' : '450px',
          aspectRatio: isMobile ? 'unset' : '16/9'
        }}
        onClick={handlePlayerClick}
      >
        {/* PWA Ad-Free Badge */}
        {isPWA && isPlaying && (
          <div className="absolute top-4 right-4 z-20 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-lg flex items-center gap-1.5 animate-fade-in">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <span>AD-FREE</span>
          </div>
        )}

        {/* Loading State - Less opaque for Vidking on mobile so user can see if video loads */}
        {isLoading && (
          <div className={`absolute inset-0 flex items-center justify-center z-10 ${
            isMobile && currentSource.name === 'vidking' ? 'bg-black/40' : 'bg-black/80'
          }`}>
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4 mx-auto"></div>
              <p className="text-white text-lg">Loading {currentSource.provider}...</p>
              {isMobile && currentSource.name === 'vidking' && (
                <p className="text-white/70 text-sm mt-2">Vidking is loading... This may take up to 25 seconds on mobile.</p>
              )}
            </div>
          </div>
        )}

        {isPlaying ? (
          /* Video Iframe */
          <iframe
            ref={iframeRef}
            src={getPlayerUrl()}
            title={`${movieTitle} - ${currentSource.provider}`}
            className="w-full h-full"
            frameBorder="0"
            allowFullScreen
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
            sandbox={getOptimizedSandboxSettings(currentSource.name)}
            referrerPolicy={getOptimizedReferrerPolicy(currentSource.name)}
            data-adblock-bypass="true"
            data-allow-ads="true"
            data-cors-bypass="true"
            data-proxy-bypass="true"
            data-allow-origin="*"
            onLoad={() => {
              if (process.env.NODE_ENV === 'development') {
                console.log('✅ Enhanced Iframe loaded:', currentSource.provider);
              }
              
              // Clear timeout
              if (vidzeeTimeoutRef.current) {
                clearTimeout(vidzeeTimeoutRef.current);
              }
              
              setIsLoading(false);
              setShowLoadingOptimization(false);
              setShowManualRefresh(false);
              
              if (currentSource.name === 'vidzee' || currentSource.name === 'alternative') {
                // VidZee retry functionality removed
              }

              // Minimal cleanup - only for obvious ads, not legitimate functionality
              if (currentSource.name === 'movies111') {
                setTimeout(() => {
                  if (process.env.NODE_ENV === 'development') {
                    console.log('🛡️ Applying minimal post-load cleanup for 111Movies');
                  }
                  
                  // Only block obvious popup ads, not legitimate functionality
                  const originalOpen = window.open;
                  window.open = function(url, name, specs) {
                    if (url && typeof url === 'string' && (url.includes('doubleclick') || url.includes('googleads') || url.includes('popunder'))) {
                      if (process.env.NODE_ENV === 'development') {
                        console.log('🚫 Blocked obvious ad popup:', url);
                      }
                      return null;
                    }
                    // Allow legitimate popups (like video controls)
                    return originalOpen.call(window, url, name, specs);
                  };
                  
                  // Restore original after 30 seconds
                  setTimeout(() => {
                    window.open = originalOpen;
                  }, 30000);
                }, 1000);
              }
            }}
            onError={(e) => {
              if (process.env.NODE_ENV === 'development') {
                console.log('❌ Enhanced Iframe onError:', currentSource.provider);
              }
              
              // VidZee CORS fallback: If VidZee fails, automatically try 111Movies
              if ((currentSource.name === 'vidzee' || currentSource.name === 'alternative') && sources.length > 1) {
                const fallbackSource = sources.find(s => s.name === 'movies111' || s.name !== currentSource.name);
                if (fallbackSource) {
                  if (process.env.NODE_ENV === 'development') {
                    console.log('🔄 VidZee CORS error detected, switching to fallback:', fallbackSource.provider);
                  }
                  setTimeout(() => {
                    handleSourceChange(fallbackSource);
                    // Auto-play the fallback source
                    setTimeout(() => handlePlay(), 1000);
                  }, 2000);
                }
              }
              
              // Don't set isLoading to false here - let the timeout system handle it
              // This prevents premature error states for sources that eventually load
            }}
            style={{
              border: 'none',
              borderRadius: '0.75rem',
              willChange: 'transform'
            }}
          />
        ) : (
          /* Play Button Area */
          <div className="relative w-full h-full bg-gradient-to-br from-gray-900 to-black flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 md:w-20 md:h-20 bg-primary/20 rounded-full flex items-center justify-center mb-4 mx-auto">
                <svg className="w-8 h-8 md:w-10 md:h-10 text-primary" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
              <h3 className="text-white text-lg md:text-xl font-bold mb-2">
                {movieTitle}
              </h3>
              <p className="text-gray-300 text-sm mb-6">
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

        {/* Mobile Controls - Below Video */}
        {isMobile && (
          <div className="mt-3 px-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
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
                 onClick={handleFullscreen}
                 onTouchStart={(e) => {
                   // Prevent double-tap zoom on mobile
                   e.preventDefault();
                 }}
                 className="w-12 h-12 bg-primary/20 backdrop-blur-md rounded-full flex items-center justify-center shadow-lg touch-manipulation active:scale-95 transition-transform duration-150"
                 style={{ 
                   minHeight: '48px', 
                   minWidth: '48px',
                   touchAction: 'manipulation', // Prevent double-tap zoom
                   userSelect: 'none' // Prevent text selection
                 }}
                 title="Fullscreen"
               >
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Desktop Source Selector */}
        {!isMobile && sources.length > 1 && (
          <div className="mt-4">
            <div className="flex flex-wrap gap-2 justify-center">
              {sources.map((source) => (
                <button
                  key={source.name}
                  onClick={() => handleSourceChange(source)}
                   className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                     currentSource.name === source.name
                       ? 'bg-primary text-white'
                       : 'bg-white/10 text-white hover:bg-white/20'
                   }`}
                 >
                   {source.provider}
                   {(source.name === 'mapple' || source.name === 'vidlink') && (
                     <span className="ml-1 text-yellow-300 text-xs font-bold">(ADS)</span>
                   )}
                 </button>
              ))}
            </div>
          </div>
        )}

        {/* VidZee Infinite Loading Notice */}
        {isInfiniteLoading && (currentSource.name === 'vidzee' || currentSource.name === 'alternative') && (
          <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-red-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.732 15.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <div>
                <p className="text-red-400 font-medium text-sm mb-1">VidZee Server Infrastructure Down</p>
                <p className="text-red-300 text-xs mb-2">
                  VidZee proxy servers (ng-proxy.vidsrcproxy.workers.dev) are returning 500 errors and CORS blocks. This is a VidZee infrastructure issue. Switching to 111Movies in 2 seconds...
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const fallbackSource = sources.find(s => s.name === 'movies111') || sources.find(s => s.name === 'mapple');
                      if (fallbackSource) {
                        handleSourceChange(fallbackSource);
                        setTimeout(() => handlePlay(), 500);
                      }
                    }}
                    className="px-3 py-1 bg-green-500/20 hover:bg-green-500/30 text-green-300 text-xs rounded-md transition-colors"
                  >
                    Switch to 111Movies
                  </button>
                  <button
                    onClick={() => {
                      setIsInfiniteLoading(false);
                      setIsPlaying(false);
                      setTimeout(() => handlePlay(), 500);
                    }}
                    className="px-3 py-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-xs rounded-md transition-colors"
                  >
                    Retry VidZee
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Vidking Mobile Loading Notice - Only show after timeout */}
        {isMobile && currentSource.name === 'vidking' && showLoadingOptimization && !isPlaying && (
          <div className="mt-4 bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-grow">
                  <p className="text-blue-400 font-medium text-sm mb-1">⏳ Vidking HD - Initializing Player...</p>
                  <p className="text-blue-300 text-xs mb-3">
                    Vidking is fetching the HD stream and initializing the HLS player. This normally takes 10-15 seconds. Worth the wait for premium quality! Or try another source below.
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    {sources.filter(s => s.name !== 'vidking').map(source => (
                      <button
                        key={source.name}
                        onClick={() => {
                          handleSourceChange(source);
                          setTimeout(() => handlePlay(), 500);
                        }}
                        className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs rounded-lg transition-colors"
                      >
                        Try {source.name === 'vidzee' ? 'VidZee' : source.name === 'movies111' ? '111Movies' : source.name === 'vidlink' ? 'VidLink' : 'Mapple'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Loading Optimization Notice */}
        {showLoadingOptimization && !isInfiniteLoading && !isMobile && (
          <div className="mt-4 bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-blue-400 mt-0.5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-blue-400 font-medium text-sm mb-1">{currentSource.name === 'vidking' ? 'Vidking HD - Initializing...' : currentSource.name === 'vidzee' ? 'VidZee Server Status' : 'Loading Optimization'}</p>
                <p className="text-blue-300 text-xs">
                  {currentSource.name === 'vidking'
                    ? 'Fetching HD stream sources and initializing HLS player. This takes 10-15 seconds - almost ready!'
                    : currentSource.name === 'vidzee' 
                    ? 'VidZee is experiencing server issues (CORS/proxy errors). Consider switching to 111Movies for better reliability.'
                    : `${currentSource.provider} is taking longer than usual. This is normal - the video will load soon.`
                  }
                </p>
                {showManualRefresh && (
                  <button
                    onClick={() => {
                      setIsPlaying(false);
                      setTimeout(() => handlePlay(), 500);
                    }}
                    className="mt-2 px-3 py-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 text-xs rounded-md transition-colors"
                  >
                    Try Again
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 111Movies Enhanced Ad Blocking Notice */}
        {currentSource.name === 'movies111' && (
          <div className="mt-4 bg-green-500/10 border border-green-500/20 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-green-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-green-400 font-medium text-sm mb-1">Enhanced 111Movies Ad Blocking</p>
                <p className="text-green-300 text-xs">
                  🔥 <strong>Aggressive Protection:</strong> window.open/setTimeout/setInterval overrides, MutationObserver for dynamic injection, CSS filtering for mobile ad patterns, fixed position overlay blocking, high z-index removal, suspicious onclick handler blocking, and comprehensive iframe ad removal.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Source-specific notices */}
        {(currentSource.name === 'vidzee' || currentSource.name === 'alternative') && (
          <div className="mt-4 bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-blue-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-blue-400 font-medium text-sm mb-1">VidZee Optimization</p>
                <p className="text-blue-300 text-xs">
                  VidZee may take longer to load due to internal proxy issues. If it doesn't work, try switching to Mapple or 111Movies.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Mapple/VidLink Ad Warning */}
        {(currentSource.name === 'mapple' || currentSource.name === 'vidlink') && (
          <div className="mt-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-yellow-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.732 15.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <div>
                <p className="text-yellow-400 font-medium text-sm mb-1">{currentSource.provider} - Ad Warning</p>
                <p className="text-yellow-300 text-xs">
                  This source may show popup ads despite enhanced blocking. We've implemented aggressive popup prevention, but some ads may still appear. Consider using VidZee or 111Movies for a cleaner experience.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* VidKing Mobile Loading Notice */}
        {currentSource.name === 'vidking' && isMobile && (
          <div className="mt-4 bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-blue-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <div>
                <p className="text-blue-400 font-medium text-sm mb-1">VidKing - Mobile Compatible</p>
                <p className="text-blue-300 text-xs">
                  VidKing is loading with mobile-compatible settings (like old builds). This may take up to 25 seconds. If it doesn't load, try VidZee instead.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* VidZee Mobile Default Notice */}
        {currentSource.name === 'vidzee' && isMobile && (
          <div className="mt-4 bg-green-500/10 border border-green-500/20 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-green-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <p className="text-green-400 font-medium text-sm mb-1">VidZee - Mobile Default</p>
                <p className="text-green-300 text-xs">
                  VidZee is the default source on mobile for optimal performance. If you experience issues, you can switch to other sources below.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 111Movies Notice */}
        {currentSource.name === 'movies111' && (
          <div className="mt-4 bg-green-500/10 border border-green-500/20 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-green-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <div>
                <p className="text-green-400 font-medium text-sm mb-1">111Movies - Mobile-Optimized Ad Blocking</p>
                <p className="text-green-300 text-xs">
                  Mobile-enhanced protection: window.open override, focus control, dynamic link blocking, click interception, mobile touch event blocking, alert blocking, and mobile-specific CSS filtering. Optimized for mobile Chrome.
                </p>
              </div>
            </div>
          </div>
        )}


        {/* Ad Blocking Notice */}
        {adBlockingEnabled && (
          <div className="mt-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-yellow-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.732 15.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              <div>
                <p className="text-yellow-400 font-medium text-sm mb-1">Ad Blocker Detected</p>
                <p className="text-yellow-300 text-xs">
                  Some video sources work better with ad blockers disabled. If you experience issues, try disabling your ad blocker for this site.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Instructions */}
        {isMobile && !isPlaying && (
          <div className="mt-4">
            <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-blue-400 font-medium text-sm mb-1">Mobile Tips</p>
                   <ul className="text-blue-300 text-xs space-y-1">
                     <li>• Tap the video to show/hide controls</li>
                     {preloadedVidZee && <li>• VidZee loads instantly (preloaded in background)</li>}
                     <li>• Enhanced fullscreen button (single tap should work)</li>
                     <li>• Rotate phone to landscape for better viewing</li>
                     <li>• If fullscreen fails, try the player's internal fullscreen button</li>
                    {adBlockingEnabled && (
                      <li className="text-yellow-300">• Ad blocker detected - disable for better streaming</li>
                    )}
                    {isPreloading && (
                      <li className="text-green-300">• Optimizing video sources in background...</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VidZee Preload iframe - Hidden - REMOVED to prevent infinite re-renders */}
        {/* This was causing constant URL regeneration with new timestamps */}
      </div>
    </div>
  );
};

export default SimpleVideoPlayer;