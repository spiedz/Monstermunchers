import React from 'react';

/**
 * Keyboard Shortcuts Hook
 * Provides video player keyboard controls
 *
 * Shortcuts:
 * - Space/K: Play/Pause
 * - F: Toggle Fullscreen
 * - M: Toggle Mute
 * - Arrow Left/J: Seek backward 10s
 * - Arrow Right/L: Seek forward 10s
 * - Arrow Up: Volume up
 * - Arrow Down: Volume down
 * - 0-9: Jump to 0%-90% of video
 * - Escape: Exit fullscreen
 */

import { useEffect, useRef } from 'react';

interface UseKeyboardShortcutsProps {
  videoElement?: HTMLVideoElement | HTMLIFrameElement | null;
  onPlayPause?: () => void;
  onFullscreen?: () => void;
  onMute?: () => void;
  onSeek?: (seconds: number) => void;
  onVolumeChange?: (delta: number) => void;
  onJumpToPercent?: (percent: number) => void;
  enabled?: boolean;
}

export const useKeyboardShortcuts = ({
  videoElement,
  onPlayPause,
  onFullscreen,
  onMute,
  onSeek,
  onVolumeChange,
  onJumpToPercent,
  enabled = true
}: UseKeyboardShortcutsProps = {}) => {
  const shortcutsEnabled = useRef(enabled);

  useEffect(() => {
    shortcutsEnabled.current = enabled;
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyPress = (event: KeyboardEvent) => {
      if (!shortcutsEnabled.current) return;

      // Don't trigger shortcuts if user is typing in an input
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      const video = videoElement as HTMLVideoElement;

      switch (key) {
        case ' ':
        case 'k':
          event.preventDefault();
          if (onPlayPause) {
            onPlayPause();
          } else if (video && 'play' in video) {
            if (video.paused) {
              video.play();
            } else {
              video.pause();
            }
          }
          break;

        case 'f':
          event.preventDefault();
          if (onFullscreen) {
            onFullscreen();
          } else {
            toggleFullscreen();
          }
          break;

        case 'm':
          event.preventDefault();
          if (onMute) {
            onMute();
          } else if (video && 'muted' in video) {
            video.muted = !video.muted;
          }
          break;

        case 'arrowleft':
        case 'j':
          event.preventDefault();
          if (onSeek) {
            onSeek(-10);
          } else if (video && 'currentTime' in video) {
            video.currentTime = Math.max(0, video.currentTime - 10);
          }
          break;

        case 'arrowright':
        case 'l':
          event.preventDefault();
          if (onSeek) {
            onSeek(10);
          } else if (video && 'currentTime' in video) {
            video.currentTime = Math.min(video.duration, video.currentTime + 10);
          }
          break;

        case 'arrowup':
          event.preventDefault();
          if (onVolumeChange) {
            onVolumeChange(0.1);
          } else if (video && 'volume' in video) {
            video.volume = Math.min(1, video.volume + 0.1);
          }
          break;

        case 'arrowdown':
          event.preventDefault();
          if (onVolumeChange) {
            onVolumeChange(-0.1);
          } else if (video && 'volume' in video) {
            video.volume = Math.max(0, video.volume - 0.1);
          }
          break;

        case 'escape':
          event.preventDefault();
          if (document.fullscreenElement) {
            document.exitFullscreen();
          }
          break;

        case '0':
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
        case '7':
        case '8':
        case '9':
          event.preventDefault();
          const percent = parseInt(key) * 10;
          if (onJumpToPercent) {
            onJumpToPercent(percent);
          } else if (video && 'duration' in video && video.duration) {
            video.currentTime = (video.duration * percent) / 100;
          }
          break;
      }
    };

    document.addEventListener('keydown', handleKeyPress);

    return () => {
      document.removeEventListener('keydown', handleKeyPress);
    };
  }, [videoElement, onPlayPause, onFullscreen, onMute, onSeek, onVolumeChange, onJumpToPercent, enabled]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error('Fullscreen error:', err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  return {
    enabled: shortcutsEnabled.current
  };
};

/**
 * Keyboard Shortcuts Help Component
 * Shows a list of available shortcuts
 */
export const KeyboardShortcutsHelp: React.FC<{ className?: string }> = ({ className = '' }) => {
  const shortcuts = [
    { keys: ['Space', 'K'], action: 'Play / Pause' },
    { keys: ['F'], action: 'Fullscreen' },
    { keys: ['M'], action: 'Mute / Unmute' },
    { keys: ['←', 'J'], action: 'Rewind 10s' },
    { keys: ['→', 'L'], action: 'Forward 10s' },
    { keys: ['↑'], action: 'Volume Up' },
    { keys: ['↓'], action: 'Volume Down' },
    { keys: ['0-9'], action: 'Jump to %' },
    { keys: ['Esc'], action: 'Exit Fullscreen' }
  ];

  return (
    <div className={`bg-gray-800/90 backdrop-blur-lg rounded-xl p-6 ${className}`}>
      <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.582l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.667-1.019 1 1 0 01-.285-1.05l1.738-5.42-1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" />
        </svg>
        Keyboard Shortcuts
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {shortcuts.map((shortcut, index) => (
          <div key={index} className="flex justify-between items-center">
            <div className="flex gap-1">
              {shortcut.keys.map((key, i) => (
                <span key={i}>
                  <kbd className="px-2 py-1 bg-gray-700 text-gray-200 rounded text-sm font-mono">
                    {key}
                  </kbd>
                  {i < shortcut.keys.length - 1 && <span className="text-gray-400 mx-1">/</span>}
                </span>
              ))}
            </div>
            <span className="text-gray-300 text-sm">{shortcut.action}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default useKeyboardShortcuts;
