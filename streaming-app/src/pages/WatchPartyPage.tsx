import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { WatchPartyRoomManager } from '../components/WatchPartyRoomManager';
import { WatchPartyPlayer } from '../components/WatchPartyPlayer';
import { WatchPartyAnalytics } from '../components/WatchPartyAnalytics';
import { createWatchPartyService, WatchPartyRoom } from '../services/realWatchPartyService';
import {
  Users, Video, Clock, BarChart, Share2, Settings, LogOut,
  Home, ChevronLeft, Play, Pause, Eye, Heart, MessageCircle
} from 'lucide-react';

interface WatchPartyPageState {
  currentRoom: WatchPartyRoom | null;
  isInParty: boolean;
  showAnalytics: boolean;
  watchPartyService: any;
}

/**
 * Comprehensive Watch Party Page
 * Complete watch party experience with room management, synchronized player, and analytics
 */
export const WatchPartyPage: React.FC = () => {
  const { roomId } = useParams<{ roomId?: string }>();
  const navigate = useNavigate();

  const [state, setState] = useState<WatchPartyPageState>({
    currentRoom: null,
    isInParty: false,
    showAnalytics: false,
    watchPartyService: null
  });

  const [selectedVideo, setSelectedVideo] = useState({
    url: 'https://example-player.com/demo-video',
    title: 'Demo Movie - Watch Party Ready',
    poster: '/movie-posters-collection.jpg'
  });

  useEffect(() => {
    // If roomId is provided, attempt to join the room
    if (roomId) {
      joinExistingRoom(roomId);
    }

    return () => {
      cleanup();
    };
  }, [roomId]);

  const joinExistingRoom = async (id: string) => {
    try {
      const service = createWatchPartyService();
      await service.connect();
      const room = await service.joinRoom(id);

      setState(prev => ({
        ...prev,
        currentRoom: room,
        isInParty: true,
        watchPartyService: service
      }));

      setSelectedVideo({
        url: room.videoUrl,
        title: room.videoTitle,
        poster: '/movie-posters-collection.jpg'
      });
    } catch (error) {
      console.error('Failed to join room:', error);
      // Show error and redirect to create room
    }
  };

  const handleRoomCreated = (room: WatchPartyRoom) => {
    setState(prev => ({
      ...prev,
      currentRoom: room,
      isInParty: true
    }));

    setSelectedVideo({
      url: room.videoUrl,
      title: room.videoTitle,
      poster: '/movie-posters-collection.jpg'
    });
  };

  const handleRoomJoined = (room: WatchPartyRoom) => {
    setState(prev => ({
      ...prev,
      currentRoom: room,
      isInParty: true
    }));
  };

  const leaveWatchParty = async () => {
    if (state.watchPartyService) {
      await state.watchPartyService.leaveRoom();
    }

    setState({
      currentRoom: null,
      isInParty: false,
      showAnalytics: false,
      watchPartyService: null
    });

    navigate('/watchparty');
  };

  const toggleAnalytics = () => {
    setState(prev => ({ ...prev, showAnalytics: !prev.showAnalytics }));
  };

  const cleanup = () => {
    if (state.watchPartyService) {
      state.watchPartyService.destroy();
    }
  };

  const shareWatchParty = () => {
    if (!state.currentRoom) return;

    const shareUrl = `${window.location.origin}/watchparty/${state.currentRoom.id}`;
    const shareText = `Join my watch party for "${state.currentRoom.videoTitle}"! Room ID: ${state.currentRoom.id}`;

    if (navigator.share) {
      navigator.share({
        title: 'Watch Party Invitation',
        text: shareText,
        url: shareUrl
      });
    } else {
      navigator.clipboard.writeText(shareUrl);
      // Show success message
      alert('Watch party link copied to clipboard!');
    }
  };

  if (!state.isInParty) {
    // Show room creation/joining interface
    return (
      <div className="min-h-screen bg-gray-900 text-white p-8">
        <div className="max-w-6xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center">
              <button
                onClick={() => navigate('/')}
                className="mr-4 p-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <Home className="w-5 h-5" />
              </button>
              <h1 className="text-3xl font-bold flex items-center">
                <Users className="w-8 h-8 mr-3 text-red-500" />
                Watch Parties
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/')}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
              >
                Browse Movies
              </button>
              <button
                onClick={() => navigate('/')}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
              >
                Create Party
              </button>
            </div>
          </div>

          {/* Hero Section */}
          <div className="bg-gradient-to-br from-red-900/50 to-purple-900/50 rounded-lg p-8 mb-8">
            <div className="text-center">
              <h2 className="text-4xl font-bold mb-4">
                🎬 Host Watch Parties with Friends
              </h2>
              <p className="text-xl text-gray-300 mb-6 max-w-2xl mx-auto">
                Watch movies together in real-time. Chat, react, and enjoy a shared viewing experience
                with synchronized playback and instant messaging.
              </p>
              <div className="flex justify-center space-x-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-red-500">👥</div>
                  <p className="text-sm text-gray-400">Real-time Sync</p>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-500">💬</div>
                  <p className="text-sm text-gray-400">Live Chat</p>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-500">📊</div>
                  <p className="text-sm text-gray-400">Analytics</p>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-500">🎯</div>
                  <p className="text-sm text-gray-400">Easy Setup</p>
                </div>
              </div>
            </div>
          </div>

          {/* Room Manager */}
          <WatchPartyRoomManager
            videoUrl={selectedVideo.url}
            videoTitle={selectedVideo.title}
            onRoomCreated={handleRoomCreated}
            onRoomJoined={handleRoomJoined}
          />

          {/* How It Works */}
          <div className="mt-12">
            <h2 className="text-2xl font-bold text-center mb-8">How It Works</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-gray-800 rounded-lg p-6 text-center">
                <div className="text-3xl font-bold text-red-500 mb-4">1</div>
                <h3 className="text-lg font-semibold text-white mb-2">Create Room</h3>
                <p className="text-gray-400 text-sm">
                  Create a watch party room and invite friends with a simple shareable ID
                </p>
              </div>
              <div className="bg-gray-800 rounded-lg p-6 text-center">
                <div className="text-3xl font-bold text-blue-500 mb-4">2</div>
                <h3 className="text-lg font-semibold text-white mb-2">Join Party</h3>
                <p className="text-gray-400 text-sm">
                  Friends join using the room ID and everyone gets synchronized video playback
                </p>
              </div>
              <div className="bg-gray-800 rounded-lg p-6 text-center">
                <div className="text-3xl font-bold text-green-500 mb-4">3</div>
                <h3 className="text-lg font-semibold text-white mb-2">Watch Together</h3>
                <p className="text-gray-400 text-sm">
                  Enjoy real-time chat, reactions, and perfectly synchronized video playback
                </p>
              </div>
              <div className="bg-gray-800 rounded-lg p-6 text-center">
                <div className="text-3xl font-bold text-purple-500 mb-4">4</div>
                <h3 className="text-lg font-semibold text-white mb-2">Track Analytics</h3>
                <p className="text-gray-400 text-sm">
                  Monitor engagement, watch time, and party performance metrics
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show watch party player
  return (
    <div className="min-h-screen bg-gray-900">
      {/* Party Header */}
      <div className="bg-gray-800 border-b border-gray-700 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center">
            <button
              onClick={() => navigate('/watchparty')}
              className="mr-4 p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-white">
                {state.currentRoom?.videoTitle} - Watch Party
              </h1>
              <div className="flex items-center space-x-4 text-sm text-gray-400">
                <span className="flex items-center">
                  <Users className="w-4 h-4 mr-1" />
                  {state.currentRoom?.participantIds.length} participants
                </span>
                <span className="flex items-center">
                  <Clock className="w-4 h-4 mr-1" />
                  Room ID: {state.currentRoom?.id}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Analytics Toggle */}
            <button
              onClick={toggleAnalytics}
              className={`p-2 rounded-lg transition-colors ${
                state.showAnalytics
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
              }`}
              title="Analytics"
            >
              <BarChart className="w-5 h-5" />
            </button>

            {/* Share */}
            <button
              onClick={shareWatchParty}
              className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
              title="Share Watch Party"
            >
              <Share2 className="w-5 h-5 text-gray-300" />
            </button>

            {/* Settings */}
            <button
              className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
              title="Settings"
            >
              <Settings className="w-5 h-5 text-gray-300" />
            </button>

            {/* Leave Party */}
            <button
              onClick={leaveWatchParty}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors flex items-center"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Leave Party
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {state.showAnalytics ? (
        <div className="p-8">
          <WatchPartyAnalytics room={state.currentRoom} />
        </div>
      ) : (
        <WatchPartyPlayer
          room={state.currentRoom!}
          videoUrl={selectedVideo.url}
          title={selectedVideo.title}
          poster={selectedVideo.poster}
          onPartyEnd={leaveWatchParty}
        />
      )}
    </div>
  );
};

export default WatchPartyPage;