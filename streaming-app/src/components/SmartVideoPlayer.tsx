import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createSeekStreamingPlayer, SeekStreamingPlayerService } from '../services/seekStreamingPlayerService';
import {
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Maximize2,
  Settings, Clock, Eye, RotateCw, Share2, Heart, BookOpen, Moon, Sun
} from 'lucide-react';

interface SmartVideoPlayerProps {
  videoUrl: string;
  title: string;
  poster?: string;
  autoPlay?: boolean;
  startTime?: number;
  enableBookmarks?: boolean;
  onProgress?: (progress: number) => void;
  onComplete?: () => void;
  onWatchTimeUpdate?: (watchTime: number) => void;
}

/**
 * Smart Video Player with Advanced SeekStreaming API Features
 * Includes resume, bookmarks, analytics, and professional controls
 */
export const SmartVideoPlayer: React.FC<SmartVideoPlayerProps> = ({
  videoUrl,
  title,
  poster,
  autoPlay = false,
  startTime = 0,
  enableBookmarks = true,
  onProgress,
  onComplete,
  onWatchTimeUpdate
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showBookmarksMenu, setShowBookmarksMenu] = useState(false);
  const [bookmarks, setBookmarks] = useState<Array<{name: string, time: number}>>([]);
  const [watchTime, setWatchTime] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const playerRef = useRef<SeekStreamingPlayerService | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize player
  useEffect(() => {
    if (iframeRef.current) {
      playerRef.current = createSeekStreamingPlayer(iframeRef.current, {
        onReady: () => {
          console.log('🎬 Smart player initialized');
          if (startTime > 0) {
            playerRef.current?.seek(startTime);
          }
          if (autoPlay) {
            playerRef.current?.play();
          }
        },
        onPlay: () => {
          setIsPlaying(true);
          playerRef.current?.startWatchSession();
        },
        onPause: () => {
          setIsPlaying(false);
          playerRef.current?.endWatchSession();
        },
        onTimeUpdate: (time) => {
          setCurrentTime(time);
          setWatchTime(playerRef.current?.trackWatchTime() || 0);
          onWatchTimeUpdate?.(playerRef.current?.trackWatchTime() || 0);
          const progress = duration > 0 ? (time / duration) * 100 : 0;
          onProgress?.(progress);
          playerRef.current?.savePosition();
        },
        onMute: () => setIsMuted(true),
        onUnmute: () => setIsMuted(false),
        onBuffer: () => setIsBuffering(true),
        onBufferEnd: () => setIsBuffering(false),
        onEnd: () => {
          onComplete?.();
          setIsPlaying(false);
        }
      });

      // Load existing bookmarks
      loadBookmarks();
    }

    return () => {
      playerRef.current?.destroy();
    };
  }, [videoUrl, startTime, autoPlay, onProgress, onComplete, onWatchTimeUpdate]);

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

  const loadBookmarks = () => {
    // Load bookmarks from localStorage
    const stored = localStorage.getItem('bookmarks');
    if (stored) {
      try {
        setBookmarks(JSON.parse(stored));
      } catch (error) {
        console.error('Failed to load bookmarks:', error);
      }
    }
  };

  const saveBookmarks = (newBookmarks: Array<{name: string, time: number}>) => {
    setBookmarks(newBookmarks);
    localStorage.setItem('bookmarks', JSON.stringify(newBookmarks));
  };

  // Control functions
  const togglePlay = async () => {
    await playerRef.current?.togglePlay();
  };

  const toggleMute = async () => {
    await playerRef.current?.toggleMute();
  };

  const handleVolumeChange = async (newVolume: number) => {
    setVolume(newVolume);
    await playerRef.current?.setVolume(newVolume);
  };

  const handleSeek = async (time: number) => {
    await playerRef.current?.seek(time);
  };

  const skipForward = async () => {
    await playerRef.current?.seekForward(10);
  };

  const skipBackward = async () => {
    await playerRef.current?.seekBackward(10);
  };

  const addBookmark = async () => {
    if (!playerRef.current) return;

    const bookmarkName = prompt('Enter bookmark name:');
    if (bookmarkName) {
      await playerRef.current.setBookmark(bookmarkName);
      loadBookmarks(); // Reload bookmarks
    }
  };

  const jumpToBookmark = async (time: number) => {
    await playerRef.current?.jumpToChapter(time);
    setShowBookmarksMenu(false);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  const formatTime = (seconds: number) => {
    return playerRef.current?.formatTime(seconds) || '0:00';
  };

  const getPlayerUrl = () => {
    const url = new URL(videoUrl);
    url.searchParams.set('api', 'monstermunchers.club');
    return url.toString();
  };

  const shareVideo = () => {
    if (navigator.share) {
      navigator.share({
        title: title,
        text: `Watch ${title} on MonsterMunchers`,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  const toggleFavorite = () => {
    setIsFavorite(!isFavorite);
    // TODO: Save to user's favorites in backend
  };

  return (
    <div className={`relative w-full rounded-lg overflow-hidden group ${isDarkMode ? 'bg-black' : 'bg-gray-900'}`}>
      {/* Video Player Iframe */}
      <iframe
        ref={iframeRef}
        src={getPlayerUrl()}
        className="w-full aspect-video"
        title={title}
        allowFullScreen
        style={{ border: 'none' }}
      />

      {/* Buffering Indicator */}
      {isBuffering && (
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
          showControls ? 'opacity-100' : 'opacity-0'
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
            {/* Bookmark indicators */}
            {bookmarks.map((bookmark, index) => (
              <div
                key={index}
                className="absolute top-0 w-1 h-1 bg-yellow-400 rounded-full"
                style={{ left: `${(bookmark.time / duration) * 100}%` }}
                title={bookmark.name}
              />
            ))}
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
            >
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
            </button>

            <button
              onClick={skipBackward}
              className="text-white hover:text-red-500 transition-colors"
            >
              <SkipBack className="w-5 h-5" />
            </button>

            <button
              onClick={skipForward}
              className="text-white hover:text-red-500 transition-colors"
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

            {/* Bookmark Button */}
            {enableBookmarks && (
              <div className="relative">
                <button
                  onClick={() => setShowBookmarksMenu(!showBookmarksMenu)}
                  className="text-white hover:text-red-500 transition-colors"
                >
                  <BookOpen className="w-5 h-5" />
                </button>

                {/* Bookmarks Menu */}
                {showBookmarksMenu && (
                  <div className="absolute bottom-12 right-0 bg-gray-900 rounded-lg p-4 min-w-[200px] max-h-60 overflow-y-auto">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-white font-semibold">Bookmarks</h4>
                      <button
                        onClick={addBookmark}
                        className="text-red-500 hover:text-red-400 text-sm"
                      >
                        + Add
                      </button>
                    </div>
                    {bookmarks.length === 0 ? (
                      <p className="text-gray-400 text-sm">No bookmarks yet</p>
                    ) : (
                      <div className="space-y-2">
                        {bookmarks.map((bookmark, index) => (
                          <button
                            key={index}
                            onClick={() => jumpToBookmark(bookmark.time)}
                            className="w-full text-left text-gray-300 hover:text-white text-sm py-1"
                          >
                            {bookmark.name} - {formatTime(bookmark.time)}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Theme Toggle */}
            <button
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="text-white hover:text-red-500 transition-colors"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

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
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="text-white hover:text-red-500 transition-colors"
            >
              <Settings className="w-5 h-5" />
            </button>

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
      {!isPlaying && (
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

export default SmartVideoPlayer;