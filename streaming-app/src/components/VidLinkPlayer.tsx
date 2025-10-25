import React, { useState, useEffect, useRef } from 'react';

interface VidLinkPlayerProps {
  tmdbId: string;
  type: 'movie' | 'tv';
  season?: number;
  episode?: number;
  title: string;
  onPlayerEvent?: (event: any) => void;
  onPlayerReady?: () => void;
}


const VidLinkPlayer: React.FC<VidLinkPlayerProps> = ({
  tmdbId,
  type,
  season = 1,
  episode = 1,
  title,
  onPlayerEvent,
  onPlayerReady
}) => {
  const [isPlaying, setIsPlaying] = useState(true); // Auto-start playing
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [isPlayerLoaded, setIsPlayerLoaded] = useState(false);
  const [shouldLoadPlayer, setShouldLoadPlayer] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const keepAliveInterval = useRef<NodeJS.Timeout | null>(null);

  // Generate VidLink URL (basic format from docs)
  const generateVidLinkUrl = () => {
    // Use the actual TMDB ID provided, fallback to test ID only if invalid
    const testTmdbId = '786892'; // Known working ID from VidLink docs
    const actualTmdbId = tmdbId && tmdbId.length > 0 ? tmdbId : testTmdbId;
    
    console.log('📺 VidLink generateVidLinkUrl - Original tmdbId:', tmdbId);
    console.log('📺 VidLink generateVidLinkUrl - Using tmdbId:', actualTmdbId);
    console.log('📺 VidLink generateVidLinkUrl - Using fallback:', !tmdbId || tmdbId.length === 0);
    
    const baseUrl = type === 'movie' 
      ? `https://vidlink.pro/movie/${actualTmdbId}`
      : `https://vidlink.pro/tv/${actualTmdbId}/${season}/${episode}`;
    
    console.log('📺 VidLink generateVidLinkUrl - Generated URL:', baseUrl);
    console.log('📺 VidLink generateVidLinkUrl - Type:', type);
    return baseUrl;
  };

  // Keep video alive when tab is not visible
  const startKeepAlive = () => {
    if (keepAliveInterval.current) {
      clearInterval(keepAliveInterval.current);
    }
    
    keepAliveInterval.current = setInterval(() => {
      if (!isTabVisible && iframeRef.current) {
        // Send a small message to keep the iframe active
        try {
          iframeRef.current.contentWindow?.postMessage({ type: 'KEEP_ALIVE' }, '*');
        } catch (error) {
          // Ignore cross-origin errors
        }
      }
    }, 5000); // Send keep-alive every 5 seconds
  };

  const stopKeepAlive = () => {
    if (keepAliveInterval.current) {
      clearInterval(keepAliveInterval.current);
      keepAliveInterval.current = null;
    }
  };

  // Handle visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = !document.hidden;
      setIsTabVisible(isVisible);
      
      if (isVisible) {
        // Tab became visible - stop keep-alive
        stopKeepAlive();
      } else {
        // Tab became hidden - start keep-alive
        startKeepAlive();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      stopKeepAlive();
    };
  }, [isTabVisible]);


  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopKeepAlive();
    };
  }, []);

  // Set up message listener for VidLink events
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://vidlink.pro') return;
      
      if (event.data?.type === 'MEDIA_DATA') {
        const mediaData = event.data.data;
        console.log('📺 VidLink Media Data:', mediaData);
      }
      
      if (event.data?.type === 'PLAYER_EVENT') {
        // Handle player events
        const { event: eventType, currentTime, duration, mtmdbId, mediaType } = event.data.data;
        console.log(`📺 Player ${eventType} at ${currentTime}s of ${duration}s`);
        
        if (onPlayerEvent) {
          onPlayerEvent({
            type: eventType,
            currentTime,
            duration,
            tmdbId: mtmdbId,
            mediaType
          });
        }
        
        // Update playing state based on events
        if (eventType === 'play') {
          setIsPlaying(true);
        } else if (eventType === 'pause' || eventType === 'ended') {
          setIsPlaying(false);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [tmdbId, type, season, episode, onPlayerEvent]);

  // Add timeout to detect if VidLink is taking too long to load
  useEffect(() => {
    if (isLoading) {
      const timeout = setTimeout(() => {
        console.warn('📺 VidLink loading timeout - may be blocked or slow');
        console.warn('📺 VidLink URL that timed out:', generateVidLinkUrl());
        setIsLoading(false);
        setHasError(true);
      }, 5000); // 5 second timeout for faster debugging

      return () => clearTimeout(timeout);
    }
  }, [isLoading]);

  const handlePlay = () => {
    setShouldLoadPlayer(true);
    setIsPlaying(true);
  };

  const handleStop = () => {
    setIsPlaying(false);
  };

  const handleIframeLoad = () => {
    console.log('📺 VidLink iframe loaded successfully');
    console.log('📺 VidLink URL:', generateVidLinkUrl());
    console.log('📺 VidLink iframe content loaded');
    console.log('📺 VidLink - Movie being played should be:', title);
    console.log('📺 VidLink - TMDB ID used:', tmdbId);
    setIsLoading(false);
    setIsPlayerLoaded(true);
    if (onPlayerReady) {
      onPlayerReady();
    }
  };

  const handleIframeError = (error: any) => {
    console.error('📺 VidLink iframe failed to load:', error);
    console.error('📺 VidLink URL that failed:', generateVidLinkUrl());
    console.error('📺 TMDB ID being used:', tmdbId);
    setIsLoading(false);
    setHasError(true);
  };

  const handleRetry = () => {
    console.log('📺 Retrying VidLink...');
    setHasError(false);
    setIsLoading(true);
    setIsPlayerLoaded(false);
    setRetryCount(prev => prev + 1);
    
    // Force iframe reload
    if (iframeRef.current) {
      iframeRef.current.src = generateVidLinkUrl();
    }
  };

  const handleTestDirect = () => {
    const url = generateVidLinkUrl();
    console.log('📺 Opening VidLink in new tab:', url);
    window.open(url, '_blank');
  };

  const handleTestFetch = async () => {
    const url = generateVidLinkUrl();
    console.log('📺 Testing VidLink URL accessibility:', url);
    
    try {
      const response = await fetch(url, { 
        method: 'HEAD',
        mode: 'no-cors' // This will always succeed but won't give us the actual response
      });
      console.log('📺 VidLink URL fetch test completed (no-cors mode)');
    } catch (error) {
      console.error('📺 VidLink URL fetch test failed:', error);
    }
  };


  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-black/20 rounded-2xl p-6 border border-white/10">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-2xl font-bold text-white">Watch {title}</h3>
        </div>
        
        <div className="flex gap-2">
          {isPlayerLoaded && shouldLoadPlayer && (
            <>
              {isPlaying ? (
                <button
                  onClick={handleStop}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors"
                >
                  Pause Player
                </button>
              ) : (
                <button
                  onClick={handlePlay}
                  className="px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary/80 transition-colors"
                >
                  Resume Player
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="relative bg-black rounded-xl overflow-hidden vidlink-container" style={{ 
        position: 'relative',
        zIndex: 1,
        display: 'block',
        visibility: 'visible',
        opacity: 1
      }}>
        {shouldLoadPlayer ? (
          <div className="relative">
            {isLoading && !hasError && (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10">
                <div className="text-center">
                  <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
                  <p className="text-white text-lg">Loading VidLink Player...</p>
                  <p className="text-gray-400 text-sm mt-2">Preparing your streaming experience</p>
                </div>
              </div>
            )}
            
            {hasError && (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10">
                <div className="text-center">
                  <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mb-4 mx-auto">
                    <svg className="w-8 h-8 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                    </svg>
                  </div>
                  <p className="text-white text-lg mb-2">VidLink Unavailable</p>
                  <p className="text-gray-400 text-sm mb-2">
                    {retryCount > 0 ? `Retry attempt ${retryCount}/3` : 'This movie may not be available on VidLink'}
                  </p>
                  <p className="text-gray-500 text-xs mb-4">
                    Try switching to another source or check your internet connection
                  </p>
                  <div className="flex gap-2 justify-center">
                    <button
                      onClick={handleRetry}
                      disabled={retryCount >= 3}
                      className="px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-primary/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {retryCount >= 3 ? 'Max Retries' : 'Try Again'}
                    </button>
                    <button
                      onClick={handleTestDirect}
                      className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Test Direct
                    </button>
                    <button
                      onClick={handleTestFetch}
                      className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Test Fetch
                    </button>
                    <button
                      onClick={() => setHasError(false)}
                      className="px-4 py-2 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            )}
            <iframe
              ref={iframeRef}
              src={generateVidLinkUrl()}
              title={`${title} - VidLink Player`}
              className="w-full h-96 md:h-[500px]"
              frameBorder="0"
              allowFullScreen
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              onLoad={handleIframeLoad}
              onError={handleIframeError}
            />
          </div>
        ) : (
          <div className="relative h-96 md:h-[500px] bg-gradient-to-br from-gray-900 to-black flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 bg-primary/20 rounded-full flex items-center justify-center mb-4 mx-auto">
                <svg
                  className="w-8 h-8 text-primary"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
              <h4 className="text-xl font-semibold text-white mb-2">
                VidLink Player Ready
              </h4>
              <p className="text-gray-400 mb-4">
                High-quality streaming
              </p>
              <button
                onClick={handlePlay}
                className="px-8 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/80 transition-colors flex items-center gap-2 mx-auto"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Start Watching
              </button>
            </div>
          </div>
        )}

        {isPlayerLoaded && shouldLoadPlayer && (
          <div className="absolute top-4 right-4">
            <div className="bg-black/70 text-white px-3 py-2 rounded-lg text-sm">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isPlaying ? 'bg-green-400 animate-pulse' : 'bg-yellow-400'}`}></div>
                <span>{isPlaying ? 'Playing' : 'Paused'}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 text-center">
        <p className="text-gray-500 text-xs">
          High-quality streaming experience
        </p>
      </div>
    </div>
  );
};

export default VidLinkPlayer;
