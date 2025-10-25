import React, { useState } from 'react';
import { SmartVideoPlayer } from '../components/SmartVideoPlayer';
import { AdvancedVideoPlayer } from '../components/AdvancedVideoPlayer';

/**
 * Enhanced Video Player Usage Examples
 * Shows how to integrate SeekStreaming API with different features
 */

export const EnhancedVideoExample: React.FC = () => {
  const [selectedPlayer, setSelectedPlayer] = useState<'smart' | 'advanced'>('smart');
  const [videoStats, setVideoStats] = useState({
    totalWatchTime: 0,
    sessionWatchTime: 0,
    bookmarksCount: 0,
    progress: 0
  });

  const sampleVideoUrl = "https://your-player-url.com/#videoId";
  const sampleTitle = "Example Movie Title";

  const handleProgress = (progress: number) => {
    setVideoStats(prev => ({ ...prev, progress }));
  };

  const handleWatchTimeUpdate = (watchTime: number) => {
    setVideoStats(prev => ({
      ...prev,
      sessionWatchTime: watchTime,
      totalWatchTime: prev.totalWatchTime + 1
    }));
  };

  const handleComplete = () => {
    console.log('🎬 Video completed!');
    // Trigger next episode, show recommendations, etc.
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-8 text-center">
          🎬 Enhanced Video Player Demo
        </h1>

        {/* Player Selection */}
        <div className="flex justify-center mb-8 space-x-4">
          <button
            onClick={() => setSelectedPlayer('smart')}
            className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
              selectedPlayer === 'smart'
                ? 'bg-red-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            🧠 Smart Player
          </button>
          <button
            onClick={() => setSelectedPlayer('advanced')}
            className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
              selectedPlayer === 'advanced'
                ? 'bg-red-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            ⚡ Advanced Player
          </button>
        </div>

        {/* Video Player */}
        <div className="mb-8">
          {selectedPlayer === 'smart' ? (
            <SmartVideoPlayer
              videoUrl={sampleVideoUrl}
              title={sampleTitle}
              poster="/movie-posters-collection.jpg"
              enableBookmarks={true}
              onProgress={handleProgress}
              onWatchTimeUpdate={handleWatchTimeUpdate}
              onComplete={handleComplete}
            />
          ) : (
            <AdvancedVideoPlayer
              videoUrl={sampleVideoUrl}
              title={sampleTitle}
              poster="/movie-posters-collection.jpg"
              onProgress={handleProgress}
              onComplete={handleComplete}
            />
          )}
        </div>

        {/* Video Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2">⏱️ Watch Time</h3>
            <p className="text-3xl font-bold text-red-500">
              {Math.floor(videoStats.sessionWatchTime / 60)}m
            </p>
            <p className="text-sm text-gray-400">Current session</p>
          </div>

          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2">📊 Progress</h3>
            <p className="text-3xl font-bold text-blue-500">
              {Math.round(videoStats.progress)}%
            </p>
            <p className="text-sm text-gray-400">Video completion</p>
          </div>

          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2">🔖 Bookmarks</h3>
            <p className="text-3xl font-bold text-yellow-500">
              {videoStats.bookmarksCount}
            </p>
            <p className="text-sm text-gray-400">Saved positions</p>
          </div>

          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-2">📈 Total Time</h3>
            <p className="text-3xl font-bold text-green-500">
              {Math.floor(videoStats.totalWatchTime / 60)}m
            </p>
            <p className="text-sm text-gray-400">All time</p>
          </div>
        </div>

        {/* Feature Comparison */}
        <div className="bg-gray-800 rounded-lg p-8">
          <h2 className="text-2xl font-bold mb-6">🚀 Feature Comparison</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Smart Player Features */}
            <div>
              <h3 className="text-xl font-semibold mb-4 text-green-500">🧠 Smart Player Features</h3>
              <ul className="space-y-2">
                <li className="flex items-center">
                  <span className="text-green-400 mr-2">✓</span>
                  Resume from last position
                </li>
                <li className="flex items-center">
                  <span className="text-green-400 mr-2">✓</span>
                  Bookmark management
                </li>
                <li className="flex items-center">
                  <span className="text-green-400 mr-2">✓</span>
                  Watch time analytics
                </li>
                <li className="flex items-center">
                  <span className="text-green-400 mr-2">✓</span>
                  Dark/Light theme toggle
                </li>
                <li className="flex items-center">
                  <span className="text-green-400 mr-2">✓</span>
                  Smart auto-hide controls
                </li>
                <li className="flex items-center">
                  <span className="text-green-400 mr-2">✓</span>
                  Session tracking
                </li>
              </ul>
            </div>

            {/* Advanced Player Features */}
            <div>
              <h3 className="text-xl font-semibold mb-4 text-blue-500">⚡ Advanced Player Features</h3>
              <ul className="space-y-2">
                <li className="flex items-center">
                  <span className="text-blue-400 mr-2">✓</span>
                  Professional UI design
                </li>
                <li className="flex items-center">
                  <span className="text-blue-400 mr-2">✓</span>
                  Advanced controls
                </li>
                <li className="flex items-center">
                  <span className="text-blue-400 mr-2">✓</span>
                  Volume control
                </li>
                <li className="flex items-center">
                  <span className="text-blue-400 mr-2">✓</span>
                  Fullscreen support
                </li>
                <li className="flex items-center">
                  <span className="text-blue-400 mr-2">✓</span>
                  Sharing capabilities
                </li>
                <li className="flex items-center">
                  <span className="text-blue-400 mr-2">✓</span>
                  Buffering indicators
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Integration Guide */}
        <div className="bg-gray-800 rounded-lg p-8 mt-8">
          <h2 className="text-2xl font-bold mb-6">📚 Integration Guide</h2>

          <div className="bg-gray-900 rounded-lg p-6 mb-6">
            <h3 className="text-lg font-semibold mb-3 text-red-500">Basic Usage</h3>
            <pre className="bg-black rounded p-4 overflow-x-auto">
              <code>
{`import { SmartVideoPlayer } from './components/SmartVideoPlayer';

<SmartVideoPlayer
  videoUrl="https://your-player.com/#videoId&api=monstermunchers.club"
  title="Your Movie Title"
  enableBookmarks={true}
  onProgress={(progress) => console.log('Progress:', progress)}
  onComplete={() => console.log('Video completed')}
/>`}
              </code>
            </pre>
          </div>

          <div className="bg-gray-900 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-3 text-blue-500">Advanced Usage</h3>
            <pre className="bg-black rounded p-4 overflow-x-auto">
              <code>
{`import { createSeekStreamingPlayer } from './services/seekStreamingPlayerService';

const player = createSeekStreamingPlayer(iframeElement, {
  onReady: () => console.log('Player ready'),
  onTimeUpdate: (time) => updateProgressBar(time),
  onBuffer: () => showBufferingIndicator(),
  onEnd: () => playNextVideo()
});

// Control the player
await player.play();
await player.seek(30); // Jump to 30 seconds
await player.setVolume(0.5);
await player.setBookmark('Favorite scene');`}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedVideoExample;