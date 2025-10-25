import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Maximize2,
  Settings, Clock, Eye, RotateCw, Share2, Heart, BookOpen
} from 'lucide-react';

interface AdvancedVideoPlayerProps {
  videoUrl: string;
  title: string;
  poster?: string;
  onProgress?: (progress: number) => void;
  onComplete?: () => void;
  apiOrigin?: string;
}

/**
 * Advanced Video Player with SeekStreaming API Integration
 * Provides professional streaming controls and enhanced user experience
 */
export const AdvancedVideoPlayer: React.FC<AdvancedVideoPlayerProps> = ({
  videoUrl,
  title,
  poster,
  onProgress,
  onComplete,
  apiOrigin = 'monstermunchers.club'
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [watchTime, setWatchTime] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const watchTimeIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Send command to player iframe
  const sendCommand = useCallback((command: string, value?: number) => {
    if (!iframeRef.current || !isPlayerReady) return;

    const player = iframeRef.current;
    const playerOrigin = new URL(player.src).origin;

    player.contentWindow?.postMessage({
      command,
      value
    }, playerOrigin);
  }, [isPlayerReady]);

  // Handle messages from player
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!iframeRef.current) return;

      const playerOrigin = new URL(iframeRef.current.src).origin;
      if (event.origin !== playerOrigin) return;

      const data = event.data;

      // Player is ready
      if (data.playerStatus === 'Ready') {
        setIsPlayerReady(true);
        console.log('✅ Player is ready and connected');
      }

      // Current time updates
      if (data.currentTime !== undefined) {
        setCurrentTime(data.currentTime);
        const progress = duration > 0 ? (data.currentTime / duration) * 100 : 0;
        onProgress?.(progress);
      }

      // Player status changes
      if (data.isPlaying !== undefined) {
        setIsPlaying(data.isPlaying);
      }

      // Buffering status
      if (data.isBuffering !== undefined) {
        setIsBuffering(data.isBuffering);
      }

      // Duration update
      if (data.duration !== undefined) {
        setDuration(data.duration);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [duration, onProgress]);

  // Track watch time
  useEffect(() => {
    if (isPlaying) {
      watchTimeIntervalRef.current = setInterval(() => {
        setWatchTime(prev => prev + 1);
      }, 1000);
    } else {
      if (watchTimeIntervalRef.current) {
        clearInterval(watchTimeIntervalRef.current);
      }
    }
    return () => {
      if (watchTimeIntervalRef.current) {
        clearInterval(watchTimeIntervalRef.current);
      }
    };
  }, [isPlaying]);

  // Auto-hide controls
  useEffect(() => {
    if (isPlaying) {
      setShowControls(true);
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
  }, [isPlaying, currentTime]);

  // Control functions
  const togglePlay = () => {
    if (isPlaying) {
      sendCommand('pause');
    } else {
      sendCommand('play');
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      sendCommand('unmute');
      setVolume(volume > 0 ? volume : 1);
    } else {
      sendCommand('mute');
    }
    setIsMuted(!isMuted);
  };

  const handleVolumeChange = (newVolume: number) => {
    setVolume(newVolume);
    sendCommand('volume', newVolume);
    setIsMuted(newVolume === 0);
  };

  const handleSeek = (time: number) => {
    sendCommand('seek', time);
    setCurrentTime(time);
  };

  const skipForward = () => {
    const newTime = Math.min(currentTime + 10, duration);
    handleSeek(newTime);
  };

  const skipBackward = () => {
    const newTime = Math.max(currentTime - 10, 0);
    handleSeek(newTime);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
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

  const getPlayerUrl = () => {
    const url = new URL(videoUrl);
    url.searchParams.set('api', apiOrigin);
    return url.toString();
  };

  const shareVideo = () => {
    if (navigator.share) {
      navigator.share({
        title: title,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  const toggleFavorite = () => {
    setIsFavorite(!isFavorite);
    // TODO: Save to user's favorites
  };

  return (
    <div className="relative w-full bg-black rounded-lg overflow-hidden group">
      {/* Video Player Iframe */}
      <iframe
        ref={iframeRef}
        src={getPlayerUrl()}
        className="w-full aspect-video"
        title={title}
        allowFullScreen
        style={{ border: 'none' }}
      />

      {/* Loading Overlay */}
      {!isPlayerReady && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
            <p className="text-white">Loading player...</p>
          </div>
        </div>
      )}

      {/* Buffering Indicator */}
      {isBuffering && isPlayerReady && (
        <div className="absolute top-4 right-4">
          <div className="bg-red-600 text-white px-3 py-1 rounded-full text-sm flex items-center">
            <RotateCw className="w-4 h-4 mr-2 animate-spin" />
            Buffering...
          </div>
        </div>
      )}

      {/* Video Controls */}
      <div
        className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent p-4 transition-opacity duration-300 ${
          showControls || !isPlaying ? 'opacity-100' : 'opacity-0'
        }`}
        onMouseMove={() => setShowControls(true)}
      >
        {/* Progress Bar */}
        <div className="mb-4">
          <div className="relative">
            <div className="h-1 bg-gray-600 rounded-full overflow-hidden">
              <div
                className="h-full bg-red-600 transition-all duration-300"
                style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
              />
            </div>
            <input
              type="range"
              min="0"
              max={duration}
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value))}
              className="absolute inset-0 w-full opacity-0 cursor-pointer"
            />
          </div>
          <div className="flex justify-between text-xs text-gray-300 mt-1">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Control Buttons */}
        <div className="flex items-center justify-between">
          {/* Left Controls */}
          <div className="flex items-center space-x-4">
            <button
              onClick={togglePlay}
              className="text-white hover:text-red-500 transition-colors"
              disabled={!isPlayerReady}
            >
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
            </button>

            <button
              onClick={skipBackward}
              className="text-white hover:text-red-500 transition-colors"
              disabled={!isPlayerReady}
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={skipForward}
              className="text-white hover:text-red-500 transition-colors"
              disabled={!isPlayerReady}
            >
              <SkipForward className="w-5 h-5" />
            </button>

            {/* Volume Control */}
            <div className="flex items-center space-x-2">
              <button
                onClick={toggleMute}
                className="text-white hover:text-red-500 transition-colors"
              >
                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-20 h-1 bg-gray-600 rounded-full appearance-none cursor-pointer"
                style={{
                  background: `linear-gradient(to right, #dc2626 0%, #dc2626 ${volume * 100}%, #4b5563 ${volume * 100}%, #4b5563 100%)`
                }}
              />
            </div>

            {/* Time Display */}
            <div className="text-white text-sm">
              <Clock className="inline w-4 h-4 mr-1" />
              {formatTime(currentTime)} / {formatTime(duration)}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center space-x-4">
            {/* Watch Time */}
            <div className="text-white text-sm hidden sm:block">
              <Eye className="inline w-4 h-4 mr-1" />
              {Math.floor(watchTime / 60)}m
            </div>

            {/* Favorite Button */}
            <button
              onClick={toggleFavorite}
              className={`transition-colors ${isFavorite ? 'text-red-500' : 'text-white hover:text-red-500'}`}
            >
              <Heart className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            {/* Share Button */}
            <button
              onClick={shareVideo}
              className="text-white hover:text-red-500 transition-colors"
            >
              <Share2 className="w-5 h-5" />
            </button>

            {/* Settings */}
            <div className="relative">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="text-white hover:text-red-500 transition-colors"
              >
                <Settings className="w-5 h-5" />
              </button>

              {/* Settings Menu */}
              {showSettings && (
                <div className="absolute bottom-12 right-0 bg-gray-900 rounded-lg p-4 min-w-[200px]">
                  <h4 className="text-white font-semibold mb-3">Playback Speed</h4>
                  <div className="space-y-2">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map(rate => (
                      <button
                        key={rate}
                        onClick={() => {
                          setPlaybackRate(rate);
                          setShowSettings(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded transition-colors ${
                          playbackRate === rate
                            ? 'bg-red-600 text-white'
                            : 'text-gray-300 hover:bg-gray-700'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="text-white hover:text-red-500 transition-colors"
            >
              <Maximize2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Play Button Overlay */}
      {!isPlaying && isPlayerReady && (
        <div className="absolute inset-0 flex items-center justify-center">
          <button
            onClick={togglePlay}
            className="bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full p-6 transition-all duration-300 transform hover:scale-110"
          >
            <Play className="w-12 h-12 text-white" />
          </button>
        </div>
      )}

      {/* Title Overlay */}
      <div className="absolute top-4 left-4 right-4">
        <h3 className="text-white text-xl font-bold drop-shadow-lg truncate">{title}</h3>
      </div>
    </div>
  );
};

export default AdvancedVideoPlayer;