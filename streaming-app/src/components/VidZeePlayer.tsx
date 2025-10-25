import React, { useState, useEffect, useRef } from 'react';


interface VidZeePlayerProps {
  movieId: string;
  type?: 'movie' | 'tv';
  season?: number;
  episode?: number;
  title: string;
  onPlayerEvent?: (event: any) => void;
  onPlayerReady?: () => void;
}

const VidZeePlayer: React.FC<VidZeePlayerProps> = ({
  movieId,
  type = 'movie',
  season,
  episode,
  title,
  onPlayerEvent,
  onPlayerReady
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const keepAliveInterval = useRef<NodeJS.Timeout | null>(null);

  // Generate VidZee URL based on type
  const generateVidZeeUrl = () => {
    console.log('📺 VidZee generateVidZeeUrl called with:', { movieId, type, season, episode });
    
    if (type === 'tv' && season && episode) {
      const url = `https://player.vidzee.wtf/embed/tv/${movieId}/${season}/${episode}`;
      console.log('📺 VidZee TV URL:', url);
      return url;
    } else if (type === 'movie') {
      const url = `https://player.vidzee.wtf/embed/movie/${movieId}`;
      console.log('📺 VidZee Movie URL:', url);
      return url;
    }
    const url = `https://player.vidzee.wtf/embed/movie/${movieId}`;
    console.log('📺 VidZee Default URL:', url);
    return url;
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

  // Set up message listener for VidZee events
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== 'https://vidzee.wtf') return; // Only accept messages from vidzee.wtf as per documentation
      
      if (event.data?.type === 'MEDIA_DATA') {
        const mediaData = event.data.data;
        console.log('📺 VidZee Media Data:', mediaData);
      }
      
      if (event.data?.type === 'PLAYER_EVENT') {
        // Handle player events
        const { event: eventType, currentTime, duration, mtmdbId, mediaType } = event.data.data;
        console.log(`📺 VidZee Player ${eventType} at ${currentTime}s of ${duration}s`);
        
        
        if (onPlayerEvent) {
          onPlayerEvent({
            type: eventType,
            currentTime,
            duration,
            mtmdbId,
            mediaType,
            season,
            episode
          });
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [movieId, type, season, episode, onPlayerEvent]);

  // Add timeout to detect if VidZee is taking too long to load
  useEffect(() => {
    if (isLoading) {
      const timeout = setTimeout(() => {
        console.log('📺 VidZee loading timeout - showing error');
        setIsLoading(false);
        setHasError(true);
      }, 10000); // 10 second timeout

      return () => clearTimeout(timeout);
    }
  }, [isLoading]);

  const handleIframeLoad = () => {
    console.log('📺 VidZee iframe loaded successfully');
    console.log('📺 VidZee URL:', generateVidZeeUrl());
    console.log('📺 VidZee - Movie being played should be:', title);
    console.log('📺 VidZee - Movie ID used:', movieId);
    setIsLoading(false);
    if (onPlayerReady) {
      onPlayerReady();
    }
  };

  const handleIframeError = (error: any) => {
    console.error('📺 VidZee iframe failed to load:', error);
    console.error('📺 VidZee URL that failed:', generateVidZeeUrl());
    console.error('📺 VidZee - Movie ID being used:', movieId);
    setIsLoading(false);
    setHasError(true);
  };


  return (
    <div className="relative">

      <div className="relative bg-black rounded-xl overflow-hidden">
        {isLoading && !hasError && (
          <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
              <p className="text-white text-lg">Loading VidZee Player...</p>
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
              <p className="text-white text-lg mb-2">VidZee Unavailable</p>
              <p className="text-gray-400 text-sm mb-4">This content is not available on VidZee</p>
              <button
                onClick={() => {
                  setHasError(false);
                  setIsLoading(true);
                  if (iframeRef.current) {
                    iframeRef.current.src = generateVidZeeUrl();
                  }
                }}
                className="px-4 py-2 bg-primary text-white text-sm rounded-lg hover:bg-primary/80 transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
        
        <iframe
          ref={iframeRef}
          src={generateVidZeeUrl()}
          title={`${title} - VidZee Player`}
          className="w-full h-96 md:h-[500px]"
          frameBorder="0"
          allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          referrerPolicy="origin"
          onLoad={handleIframeLoad}
          onError={handleIframeError}
        />
      </div>

    </div>
  );
};

export default VidZeePlayer;