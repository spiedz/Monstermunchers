import React, { useState, useEffect } from 'react';
import { createWatchPartyService, WatchPartyRoom } from '../services/realWatchPartyService';
import { WatchPartyMovieSelector } from './WatchPartyMovieSelector';
import {
  Users, Settings, Lock, Unlock, Globe, Eye, EyeOff, Copy,
  Plus, X, Check, AlertCircle, UserPlus, Video, Play, Pause
} from 'lucide-react';

interface Movie {
  id: number;
  title: string;
  poster_path?: string;
  backdrop_path?: string;
  overview: string;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  media_type: 'movie' | 'tv';
}

interface WatchPartyRoomManagerProps {
  videoUrl: string;
  videoTitle: string;
  onRoomCreated?: (room: WatchPartyRoom) => void;
  onRoomJoined?: (room: WatchPartyRoom) => void;
}

/**
 * Watch Party Room Management Component
 * Handles creation, joining, and management of watch party rooms
 */
export const WatchPartyRoomManager: React.FC<WatchPartyRoomManagerProps> = ({
  videoUrl,
  videoTitle,
  onRoomCreated,
  onRoomJoined
}) => {
  const [watchPartyService] = useState(() => createWatchPartyService());
  const [activeTab, setActiveTab] = useState<'create' | 'join'>('create');
  const [rooms, setRooms] = useState<WatchPartyRoom[]>([]);
  const [publicRooms, setPublicRooms] = useState<WatchPartyRoom[]>([]);

  // Create room form state
  const [createRoomData, setCreateRoomData] = useState({
    maxParticipants: 8,
    isPublic: true,
    password: '',
    allowControl: true,
    allowChat: true,
    autoSync: true
  });

  // Join room form state
  const [joinRoomData, setJoinRoomData] = useState({
    roomId: '',
    password: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showRoomId, setShowRoomId] = useState<string | null>(null);
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [showMovieSelector, setShowMovieSelector] = useState(false);

  useEffect(() => {
    // Load public rooms on component mount
    loadPublicRooms();

    // Set up event listeners
    watchPartyService.on('roomCreated', (room: WatchPartyRoom) => {
      setSuccess('Watch party created successfully!');
      setShowRoomId(room.id);
      onRoomCreated?.(room);
    });

    watchPartyService.on('roomJoined', (room: WatchPartyRoom) => {
      setSuccess('Joined watch party successfully!');
      onRoomJoined?.(room);
    });

    watchPartyService.on('error', (error: any) => {
      setError(error.message || 'An error occurred');
    });

    return () => {
      watchPartyService.destroy();
    };
  }, []);

  const loadPublicRooms = async () => {
    try {
      // Get public rooms from real service
      const publicRoomsData = await watchPartyService.getPublicRooms();

      // Convert to proper format
      const mockPublicRooms: WatchPartyRoom[] = publicRoomsData.map(room => ({
        ...room,
        participantIds: [], // Will be populated when joining
        createdAt: new Date(room.createdAt),
        updatedAt: new Date(room.createdAt),
        settings: {
          allowControl: true,
          allowChat: true,
          autoSync: true,
          syncThreshold: 2
        }
      }));

      setPublicRooms(mockPublicRooms);
    } catch (error) {
      console.error('Failed to load public rooms:', error);
      // Fallback to empty array
      setPublicRooms([]);
    }
  };

  const handleMovieSelect = (movie: Movie) => {
    setSelectedMovie(movie);
    setShowMovieSelector(false);
  };

  const handleCreateRoom = async () => {
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await watchPartyService.connect();

      const roomVideoUrl = selectedMovie
        ? `https://monstermunchers.club/movie/${selectedMovie.id}`
        : videoUrl;

      const roomVideoTitle = selectedMovie?.title || videoTitle;

      const room = await watchPartyService.createRoom({
        videoUrl: roomVideoUrl,
        videoTitle: roomVideoTitle,
        ...createRoomData,
        password: createRoomData.isPublic ? undefined : createRoomData.password
      });

      setShowRoomId(room.id);
    } catch (error: any) {
      setError(error.message || 'Failed to create room');
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinRoom = async () => {
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await watchPartyService.connect();
      await watchPartyService.joinRoom(joinRoomData.roomId, joinRoomData.password);
    } catch (error: any) {
      setError(error.message || 'Failed to join room');
    } finally {
      setIsLoading(false);
    }
  };

  const copyRoomId = (roomId: string) => {
    navigator.clipboard.writeText(roomId);
    setSuccess('Room ID copied to clipboard!');
    setTimeout(() => setSuccess(null), 3000);
  };

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="bg-gray-900 rounded-lg p-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white flex items-center">
          <Users className="w-6 h-6 mr-2 text-red-500" />
          Watch Party Room
        </h2>
        <div className="flex space-x-2">
          <button
            onClick={() => setActiveTab('create')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'create'
                ? 'bg-red-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Create Room
          </button>
          <button
            onClick={() => setActiveTab('join')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'join'
                ? 'bg-red-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Join Room
          </button>
        </div>
      </div>

      {/* Movie Selection */}
      {!showMovieSelector ? (
        <div className="bg-gray-800 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              {selectedMovie ? (
                <>
                  <img
                    src={`https://image.tmdb.org/t/p/w92${selectedMovie.poster_path}`}
                    alt={selectedMovie.title}
                    className="w-12 h-18 object-cover rounded mr-3"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <div>
                    <h3 className="text-white font-semibold">{selectedMovie.title}</h3>
                    <p className="text-gray-400 text-sm">
                      {selectedMovie.media_type === 'movie' ? 'Movie' : 'TV Series'} • ⭐ {selectedMovie.vote_average.toFixed(1)}
                      {selectedMovie.runtime && ` • ⏱️ ${Math.floor(selectedMovie.runtime / 60)}h ${selectedMovie.runtime % 60}m`}
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <Video className="w-5 h-5 mr-2 text-blue-400" />
                  <div>
                    <h3 className="text-white font-semibold">{videoTitle}</h3>
                    <p className="text-gray-400 text-sm">Default video for watch party</p>
                  </div>
                </>
              )}
            </div>
            <button
              onClick={() => setShowMovieSelector(true)}
              className="px-3 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors"
            >
              {selectedMovie ? 'Change Movie' : 'Select Movie'}
            </button>
          </div>
        </div>
      ) : (
        <WatchPartyMovieSelector
          onMovieSelect={handleMovieSelect}
          selectedMovie={selectedMovie}
        />
      )}

      {/* Error and Success Messages */}
      {error && (
        <div className="bg-red-900/50 border border-red-500 rounded-lg p-4 mb-6 flex items-center">
          <AlertCircle className="w-5 h-5 text-red-400 mr-2" />
          <span className="text-red-400">{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-900/50 border border-green-500 rounded-lg p-4 mb-6 flex items-center">
          <Check className="w-5 h-5 text-green-400 mr-2" />
          <span className="text-green-400">{success}</span>
        </div>
      )}

      {/* Create Room Tab */}
      {activeTab === 'create' && (
        <div className="space-y-6">
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
              <Plus className="w-5 h-5 mr-2" />
              Create New Watch Party
            </h3>

            <div className="space-y-4">
              {/* Room Settings */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Max Participants
                </label>
                <select
                  value={createRoomData.maxParticipants}
                  onChange={(e) => setCreateRoomData(prev => ({ ...prev, maxParticipants: Number(e.target.value) }))}
                  className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  <option value={4}>4 participants</option>
                  <option value={6}>6 participants</option>
                  <option value={8}>8 participants</option>
                  <option value={10}>10 participants</option>
                </select>
              </div>

              {/* Privacy Settings */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Room Privacy
                </label>
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => setCreateRoomData(prev => ({ ...prev, isPublic: true }))}
                    className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                      createRoomData.isPublic
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 text-gray-300'
                    }`}
                  >
                    <Globe className="w-4 h-4 mr-2" />
                    Public
                  </button>
                  <button
                    onClick={() => setCreateRoomData(prev => ({ ...prev, isPublic: false }))}
                    className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                      !createRoomData.isPublic
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-700 text-gray-300'
                    }`}
                  >
                    <Lock className="w-4 h-4 mr-2" />
                    Private
                  </button>
                </div>
              </div>

              {/* Password for Private Rooms */}
              {!createRoomData.isPublic && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Room Password
                  </label>
                  <input
                    type="password"
                    value={createRoomData.password}
                    onChange={(e) => setCreateRoomData(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="Enter password for private room"
                    className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              )}

              {/* Room Controls */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Room Controls
                </label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={createRoomData.allowControl}
                      onChange={(e) => setCreateRoomData(prev => ({ ...prev, allowControl: e.target.checked }))}
                      className="mr-2"
                    />
                    <span className="text-gray-300">Allow participants to control playback</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={createRoomData.allowChat}
                      onChange={(e) => setCreateRoomData(prev => ({ ...prev, allowChat: e.target.checked }))}
                      className="mr-2"
                    />
                    <span className="text-gray-300">Enable chat functionality</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={createRoomData.autoSync}
                      onChange={(e) => setCreateRoomData(prev => ({ ...prev, autoSync: e.target.checked }))}
                      className="mr-2"
                    />
                    <span className="text-gray-300">Auto-sync playback (recommended)</span>
                  </label>
                </div>
              </div>
            </div>

            <button
              onClick={handleCreateRoom}
              disabled={isLoading || (!selectedMovie && !videoUrl)}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Creating Room...
                </>
              ) : (
                <>
                  <Users className="w-5 h-5 mr-2" />
                  Create Watch Party
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Join Room Tab */}
      {activeTab === 'join' && (
        <div className="space-y-6">
          {/* Join Existing Room */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
              <UserPlus className="w-5 h-5 mr-2" />
              Join Existing Room
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Room ID
                </label>
                <input
                  type="text"
                  value={joinRoomData.roomId}
                  onChange={(e) => setJoinRoomData(prev => ({ ...prev, roomId: e.target.value }))}
                  placeholder="Enter room ID (e.g., room_abc123)"
                  className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Password (if private)
                </label>
                <input
                  type="password"
                  value={joinRoomData.password}
                  onChange={(e) => setJoinRoomData(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="Enter room password"
                  className="w-full bg-gray-700 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <button
                onClick={handleJoinRoom}
                disabled={isLoading || !joinRoomData.roomId}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Joining...
                  </>
                ) : (
                  <>
                    <UserPlus className="w-5 h-5 mr-2" />
                    Join Room
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Public Rooms List */}
          <div className="bg-gray-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
              <Globe className="w-5 h-5 mr-2" />
              Public Rooms
            </h3>

            {publicRooms.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No public rooms available</p>
            ) : (
              <div className="space-y-3">
                {publicRooms.map((room) => (
                  <div key={room.id} className="bg-gray-700 rounded-lg p-4 hover:bg-gray-600 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="text-white font-semibold">{room.videoTitle}</h4>
                        <div className="flex items-center space-x-4 mt-2 text-sm text-gray-400">
                          <span className="flex items-center">
                            <Users className="w-4 h-4 mr-1" />
                            {room.participantIds.length}/{room.maxParticipants}
                          </span>
                          <span className="flex items-center">
                            {room.isPlaying ? <Play className="w-3 h-3 mr-1" /> : <Pause className="w-3 h-3 mr-1" />}
                            {formatTime(room.currentVideoTime)}
                          </span>
                          <span className="flex items-center">
                            <Globe className="w-3 h-3 mr-1" />
                            Public
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => copyRoomId(room.id)}
                          className="p-2 bg-gray-600 hover:bg-gray-500 rounded-lg transition-colors"
                          title="Copy Room ID"
                        >
                          <Copy className="w-4 h-4 text-white" />
                        </button>
                        <button
                          onClick={() => {
                            setJoinRoomData({ roomId: room.id, password: '' });
                            setActiveTab('join');
                          }}
                          className="p-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                          title="Join Room"
                        >
                          <UserPlus className="w-4 h-4 text-white" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Room ID Display */}
      {showRoomId && (
        <div className="bg-green-900/50 border border-green-500 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-green-400 mb-4">
            Watch Party Created Successfully!
          </h3>
          <div className="bg-black/50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-300 text-sm mb-1">Room ID:</p>
                <p className="text-white font-mono text-lg">{showRoomId}</p>
              </div>
              <button
                onClick={() => copyRoomId(showRoomId)}
                className="p-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
              >
                <Copy className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
          <p className="text-green-400 text-sm mt-4">
            Share this Room ID with friends to invite them to your watch party!
          </p>
        </div>
      )}
    </div>
  );
};

export default WatchPartyRoomManager;