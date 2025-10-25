import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createSeekStreamingPlayer, SeekStreamingPlayerService } from '../services/seekStreamingPlayerService';
import { createWatchPartyService, WatchPartyRoom, WatchPartyMessage, WatchPartyEvent } from '../services/realWatchPartyService';
import {
  Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Maximize2,
  Users, MessageCircle, Settings, Clock, Eye, RotateCw, Share2,
  Heart, Send, X, UserPlus, Mic, MicOff, Camera, CameraOff
} from 'lucide-react';

interface WatchPartyPlayerProps {
  room: WatchPartyRoom;
  videoUrl: string;
  title: string;
  poster?: string;
  onPartyEnd?: () => void;
  onParticipantUpdate?: (participants: number) => void;
}

/**
 * Synchronized Video Player for Watch Parties
 * Integrates with SeekStreaming API and real-time synchronization
 */
export const WatchPartyPlayer: React.FC<WatchPartyPlayerProps> = ({
  room,
  videoUrl,
  title,
  poster,
  onPartyEnd,
  onParticipantUpdate
}) => {
  // Player state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [showControls, setShowControls] = useState(true);

  // Watch party state
  const [participants, setParticipants] = useState<string[]>(room.participantIds);
  const [messages, setMessages] = useState<WatchPartyMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isHost, setIsHost] = useState(false);
  const [hasControl, setHasControl] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'syncing' | 'out-of-sync'>('synced');

  // UI state
  const [showChat, setShowChat] = useState(true);
  const [showParticipants, setShowParticipants] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Refs
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const playerRef = useRef<SeekStreamingPlayerService | null>(null);
  const watchPartyRef = useRef<any>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize services
  useEffect(() => {
    initializeWatchParty();
    initializePlayer();

    return () => {
      cleanup();
    };
  }, [room]);

  const initializeWatchParty = async () => {
    try {
      watchPartyRef.current = createWatchPartyService();
      await watchPartyRef.current.connect();

      // Check if current user is host
      const currentUserId = getCurrentUserId();
      setIsHost(room.hostId === currentUserId);
      setHasControl(room.settings.allowControl || room.hostId === currentUserId);

      // Set up event listeners
      watchPartyRef.current.on('syncEvent', handleSyncEvent);
      watchPartyRef.current.on('messageReceived', handleMessageReceived);
      watchPartyRef.current.on('participantJoined', handleParticipantJoined);
      watchPartyRef.current.on('participantLeft', handleParticipantLeft);
      watchPartyRef.current.on('connected', () => setIsConnected(true));
      watchPartyRef.current.on('disconnected', () => setIsConnected(false));

      setIsConnected(true);
      setParticipants(room.participantIds);
      onParticipantUpdate?.(room.participantIds.length);
    } catch (error) {
      console.error('Failed to initialize watch party:', error);
    }
  };

  const initializePlayer = () => {
    if (iframeRef.current) {
      playerRef.current = createSeekStreamingPlayer(iframeRef.current, {
        onReady: () => {
          console.log('🎬 Watch party player ready');
          // Sync with room state
          if (room.currentVideoTime > 0) {
            playerRef.current?.seek(room.currentVideoTime);
          }
          if (room.isPlaying) {
            playerRef.current?.play();
          }
        },
        onPlay: () => {
          setIsPlaying(true);
          // Broadcast play event if has control
          if (hasControl) {
            watchPartyRef.current?.play();
          }
        },
        onPause: () => {
          setIsPlaying(false);
          // Broadcast pause event if has control
          if (hasControl) {
            watchPartyRef.current?.pause();
          }
        },
        onTimeUpdate: (time) => {
          setCurrentTime(time);
          // Check sync status
          const timeDiff = Math.abs(time - room.currentVideoTime);
          if (timeDiff > room.settings.syncThreshold) {
            setSyncStatus('out-of-sync');
          } else {
            setSyncStatus('synced');
          }
        },
        onMute: () => setIsMuted(true),
        onUnmute: () => setIsMuted(false),
        onBuffer: () => setIsBuffering(true),
        onBufferEnd: () => setIsBuffering(false),
        onEnd: () => {
          // Handle video end in watch party
          handleVideoEnd();
        }
      });
    }
  };

  // Handle sync events from other participants
  const handleSyncEvent = useCallback((event: WatchPartyEvent) => {
    // Ignore events from current user
    if (event.userId === getCurrentUserId()) return;

    // Don't sync if user doesn't have control
    if (!hasControl) return;

    setSyncStatus('syncing');

    switch (event.type) {
      case 'play':
        playerRef.current?.play();
        break;
      case 'pause':
        playerRef.current?.pause();
        break;
      case 'seek':
        playerRef.current?.seek(event.data.time);
        break;
      case 'volume':
        setVolume(event.data.volume);
        playerRef.current?.setVolume(event.data.volume);
        break;
    }

    // Reset sync status after a short delay
    setTimeout(() => setSyncStatus('synced'), 1000);
  }, [hasControl]);

  // Handle new messages
  const handleMessageReceived = useCallback((message: WatchPartyMessage) => {
    setMessages(prev => [...prev, message]);
    // Auto-scroll chat to bottom
    if (chatContainerRef.current) {
      setTimeout(() => {
        chatContainerRef.current?.scrollTo({
          top: chatContainerRef.current.scrollHeight,
          behavior: 'smooth'
        });
      }, 100);
    }
  }, []);

  // Handle participant joining
  const handleParticipantJoined = useCallback((participant: any) => {
    setParticipants(prev => [...prev, participant.id]);
    onParticipantUpdate?.(participants.length + 1);
  }, [participants.length, onParticipantUpdate]);

  // Handle participant leaving
  const handleParticipantLeft = useCallback((participantId: string) => {
    setParticipants(prev => prev.filter(id => id !== participantId));
    onParticipantUpdate?.(participants.length - 1);
  }, [participants.length, onParticipantUpdate]);

  // Handle video end
  const handleVideoEnd = () => {
    // Send system message
    const systemMessage: WatchPartyMessage = {
      id: 'system_' + Date.now(),
      roomId: room.id,
      userId: 'system',
      username: 'System',
      content: 'Video ended! What should we watch next?',
      timestamp: new Date(),
      type: 'system'
    };

    setMessages(prev => [...prev, systemMessage]);
  };

  // Control functions
  const togglePlay = async () => {
    if (hasControl) {
      await playerRef.current?.togglePlay();
    }
  };

  const toggleMute = async () => {
    await playerRef.current?.toggleMute();
    setIsMuted(!isMuted);
  };

  const handleVolumeChange = async (newVolume: number) => {
    setVolume(newVolume);
    await playerRef.current?.setVolume(newVolume);
  };

  const handleSeek = async (time: number) => {
    if (hasControl) {
      await playerRef.current?.seek(time);
    }
  };

  const skipForward = async () => {
    if (hasControl) {
      await playerRef.current?.seekForward(10);
    }
  };

  const skipBackward = async () => {
    if (hasControl) {
      await playerRef.current?.seekBackward(10);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !watchPartyRef.current) return;

    await watchPartyRef.current.sendMessage(newMessage);
    setNewMessage('');
  };

  const sendEmoji = (emoji: string) => {
    if (watchPartyRef.current) {
      watchPartyRef.current.sendMessage(emoji, 'emoji');
    }
  };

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

  // Utility functions
  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getCurrentUserId = (): string => {
    return localStorage.getItem('userId') || 'user_' + Math.random().toString(36).substr(2, 9);
  };

  const getPlayerUrl = (): string => {
    const url = new URL(videoUrl);
    url.searchParams.set('api', 'monstermunchers.club');
    return url.toString();
  };

  const cleanup = () => {
    playerRef.current?.destroy();
    watchPartyRef.current?.destroy();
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

  return (
    <div className="relative w-full bg-black rounded-lg overflow-hidden group">
      <div className="flex">
        {/* Video Player Section */}
        <div className="flex-1">
          {/* Video Player Iframe */}
          <iframe
            ref={iframeRef}
            src={getPlayerUrl()}
            className="w-full aspect-video"
            title={title}
            allowFullScreen
            style={{ border: 'none' }}
          />

          {/* Sync Status Indicator */}
          <div className="absolute top-4 left-4">
            <div className={`px-3 py-1 rounded-full text-xs font-medium flex items-center ${
              syncStatus === 'synced'
                ? 'bg-green-600 text-white'
                : syncStatus === 'syncing'
                ? 'bg-yellow-600 text-white'
                : 'bg-red-600 text-white'
            }`}>
              <div className={`w-2 h-2 rounded-full mr-2 ${
                syncStatus === 'synced'
                  ? 'bg-green-400'
                  : syncStatus === 'syncing'
                  ? 'bg-yellow-400 animate-pulse'
                  : 'bg-red-400'
              }`} />
              {syncStatus === 'synced' ? 'Synced' : syncStatus === 'syncing' ? 'Syncing...' : 'Out of Sync'}
            </div>
          </div>

          {/* Watch Party Status */}
          <div className="absolute top-4 right-4">
            <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center">
              <Users className="w-3 h-3 mr-1" />
              {participants.length}/{room.maxParticipants}
            </div>
          </div>

          {/* Buffering Indicator */}
          {isBuffering && (
            <div className="absolute top-16 right-4">
              <div className="bg-red-600 text-white px-3 py-1 rounded-full text-sm flex items-center">
                <RotateCw className="w-4 h-4 mr-2 animate-spin" />
                Buffering...
              </div>
            </div>
          )}

          {/* Connection Status */}
          {!isConnected && (
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2">
              <div className="bg-orange-600 text-white px-3 py-1 rounded-full text-sm flex items-center">
                <div className="w-2 h-2 bg-orange-400 rounded-full mr-2 animate-pulse" />
                Reconnecting...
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
                <input
                  type="range"
                  min="0"
                  max={duration}
                  value={currentTime}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  className="absolute inset-0 w-full opacity-0 cursor-pointer"
                  disabled={!hasControl}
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
                  disabled={!hasControl}
                  className={`transition-colors ${
                    hasControl
                      ? 'text-white hover:text-red-500'
                      : 'text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                </button>

                <button
                  onClick={skipBackward}
                  disabled={!hasControl}
                  className={`transition-colors ${
                    hasControl
                      ? 'text-white hover:text-red-500'
                      : 'text-gray-500 cursor-not-allowed'
                  }`}
                >
                  <SkipBack className="w-5 h-5" />
                </button>

                <button
                  onClick={skipForward}
                  disabled={!hasControl}
                  className={`transition-colors ${
                    hasControl
                      ? 'text-white hover:text-red-500'
                      : 'text-gray-500 cursor-not-allowed'
                  }`}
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
                {/* Watch Party Controls */}
                <button
                  onClick={() => setShowParticipants(!showParticipants)}
                  className="text-white hover:text-red-500 transition-colors"
                >
                  <Users className="w-5 h-5" />
                </button>

                <button
                  onClick={() => setShowChat(!showChat)}
                  className="text-white hover:text-red-500 transition-colors"
                >
                  <MessageCircle className="w-5 h-5" />
                </button>

                {/* Host/Control Status */}
                {isHost && (
                  <div className="text-green-400 text-xs">
                    <span className="flex items-center">
                      <div className="w-2 h-2 bg-green-400 rounded-full mr-1" />
                      Host
                    </span>
                  </div>
                )}

                {hasControl && !isHost && (
                  <div className="text-blue-400 text-xs">
                    <span className="flex items-center">
                      <div className="w-2 h-2 bg-blue-400 rounded-full mr-1" />
                      Control
                    </span>
                  </div>
                )}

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

          {/* Title Overlay */}
          <div className="absolute top-4 left-4 right-4">
            <h3 className="text-white text-xl font-bold drop-shadow-lg truncate">
              {title} - Watch Party
            </h3>
          </div>
        </div>

        {/* Chat Sidebar */}
        {showChat && (
          <div className="w-80 bg-gray-900 border-l border-gray-700 flex flex-col">
            {/* Chat Header */}
            <div className="bg-gray-800 p-4 border-b border-gray-700">
              <div className="flex items-center justify-between">
                <h3 className="text-white font-semibold flex items-center">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Chat
                </h3>
                <button
                  onClick={() => setShowChat(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={chatContainerRef}
              className="flex-1 overflow-y-auto p-4 space-y-3"
              style={{ maxHeight: '400px' }}
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`${
                    message.type === 'system'
                      ? 'text-center'
                      : message.userId === getCurrentUserId()
                      ? 'text-right'
                      : 'text-left'
                  }`}
                >
                  {message.type === 'system' ? (
                    <div className="bg-yellow-900/30 text-yellow-400 text-xs px-3 py-1 rounded-full">
                      {message.content}
                    </div>
                  ) : (
                    <div>
                      <div className={`text-xs text-gray-500 mb-1 ${
                        message.userId === getCurrentUserId() ? 'text-right' : 'text-left'
                      }`}>
                        {message.username}
                      </div>
                      <div
                        className={`inline-block px-3 py-2 rounded-lg text-sm ${
                          message.userId === getCurrentUserId()
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-700 text-white'
                        }`}
                      >
                        {message.content}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Chat Input */}
            {room.settings.allowChat && (
              <div className="p-4 border-t border-gray-700">
                {/* Emoji Reactions */}
                <div className="flex space-x-2 mb-3">
                  {['👍', '❤️', '😂', '😮', '😢', '🎉', '👏', '🔥'].map(emoji => (
                    <button
                      key={emoji}
                      onClick={() => sendEmoji(emoji)}
                      className="text-xl hover:scale-125 transition-transform"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                {/* Message Input */}
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    placeholder="Type a message..."
                    className="flex-1 bg-gray-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!newMessage.trim()}
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default WatchPartyPlayer;