import React, { useState, useEffect, useRef } from 'react';
import VidLinkPlayer from './VidLinkPlayer';
import VidZeePlayer from './VidZeePlayer';

interface StreamingSource {
  name: string;
  url: string;
  provider: string;
}

interface EmbeddedVideoPlayerProps {
  sources: StreamingSource[];
  movieTitle: string;
  tmdbId?: string;
  type?: 'movie' | 'tv';
  season?: number;
  episode?: number;
}

const EmbeddedVideoPlayer: React.FC<EmbeddedVideoPlayerProps> = ({ 
  sources, 
  movieTitle, 
  tmdbId, 
  type = 'movie', 
  season, 
  episode 
}) => {
  const [currentSource, setCurrentSource] = useState<StreamingSource>(sources[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const keepAliveInterval = useRef<NodeJS.Timeout | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleSourceChange = (source: StreamingSource) => {
    setCurrentSource(source);
    setIsPlaying(false);
    setIsLoading(false);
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

  const handlePlay = () => {
    setIsPlaying(true);
    setIsLoading(true);
  };

  const handlePlayerReady = () => {
    console.log('📺 Player ready');
    setIsLoading(false);
  };


  const handlePlayerEvent = (event: any) => {
    console.log('📺 Player event:', event);
  };


  // Check if VidLink is available
  const vidLinkAvailable = tmdbId && sources.some(source => source.name === 'vidlink' && source.url);
  
  // Auto-select VidLink if available
  useEffect(() => {
    if (vidLinkAvailable) {
      const vidLinkSource = sources.find(source => source.name === 'vidlink');
      if (vidLinkSource) {
        setCurrentSource(vidLinkSource);
      }
    }
  }, [vidLinkAvailable, sources]);

  return (
    <div className="bg-black/20 rounded-2xl p-6 border border-white/10">
      <div className="mb-6">
        <h3 className="text-2xl font-bold text-white mb-4">Watch {movieTitle}</h3>
        
        {/* Source Selection Buttons */}
        <div className="flex flex-wrap gap-2 mb-6">
          {sources.map((source) => (
            <button
              key={source.name}
              onClick={() => handleSourceChange(source)}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors flex items-center gap-2 ${
                currentSource.name === source.name
                  ? 'bg-primary text-white'
                  : 'bg-white/10 text-gray-300 hover:bg-white/20'
              }`}
            >
              {source.name === 'vidzee' && (
                <span className="w-2 h-2 bg-green-400 rounded-full"></span>
              )}
              {source.name === 'alternative' && (
                <span className="w-2 h-2 bg-purple-400 rounded-full"></span>
              )}
              {source.name === 'vidlink' && (
                <span className="w-2 h-2 bg-yellow-400 rounded-full"></span>
              )}
              {source.name === 'movies111' && (
                <span className="w-2 h-2 bg-orange-400 rounded-full"></span>
              )}
              {source.provider}
              {source.name === 'vidzee' && (
                <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded">
                  Recommended
                </span>
              )}
              {source.name === 'alternative' && (
                <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-1 rounded">
                  4K Quality
                </span>
              )}
              {source.name === 'vidlink' && (
                <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded">
                  May have issues
                </span>
              )}
            </button>
          ))}
        </div>


        {/* Single Player Area */}
        <div className="relative bg-black rounded-xl overflow-hidden">
          {isLoading && (
            <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10">
              <div className="text-center">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4 mx-auto"></div>
                <p className="text-white text-lg">Loading {currentSource.provider}...</p>
              </div>
            </div>
          )}

          {currentSource.name === 'vidlink' && vidLinkAvailable ? (
            <VidLinkPlayer
              tmdbId={tmdbId!}
              type={type}
              season={season}
              episode={episode}
              title={movieTitle}
              onPlayerEvent={handlePlayerEvent}
              onPlayerReady={handlePlayerReady}
            />
          ) : currentSource.name === 'vidzee' || currentSource.name === 'alternative' ? (
            <VidZeePlayer
              movieId={currentSource.url.split('/').pop() || ''}
              type={type}
              season={season}
              episode={episode}
              title={movieTitle}
              onPlayerEvent={handlePlayerEvent}
              onPlayerReady={handlePlayerReady}
            />
          ) : (
            <div className="relative">
              {isPlaying ? (
                <iframe
                  src={currentSource.url}
                  title={`${movieTitle} - ${currentSource.provider}`}
                  className="w-full h-96 md:h-[500px]"
                  frameBorder="0"
                  allowFullScreen
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  sandbox={currentSource.name === 'movies111' ? undefined : "allow-scripts allow-same-origin allow-presentation allow-forms allow-popups-to-escape-sandbox"}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onLoad={() => setIsLoading(false)}
                  onError={() => setIsLoading(false)}
                />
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
                      Ready to watch on {currentSource.provider}
                    </h4>
                    <p className="text-gray-400 mb-4">
                      Click play to start streaming
                    </p>
                    <button
                      onClick={handlePlay}
                      className="px-8 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary/80 transition-colors flex items-center gap-2 mx-auto"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                      Play Now
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default EmbeddedVideoPlayer;

