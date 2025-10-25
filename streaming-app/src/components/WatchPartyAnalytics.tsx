import React, { useState, useEffect } from 'react';
import { BarChart, LineChart, TrendingUp, Users, Clock, Eye, Heart, MessageCircle } from 'lucide-react';

interface WatchPartyAnalytics {
  roomId: string;
  totalWatchTime: number;
  averageWatchTime: number;
  peakParticipants: number;
  messageCount: number;
  engagementRate: number;
  participantRetention: number;
  syncAccuracy: number;
  timeSeriesData: Array<{
    timestamp: Date;
    participants: number;
    messages: number;
    watchTime: number;
  }>;
  participantData: Array<{
    userId: string;
    username: string;
    joinTime: Date;
    leaveTime?: Date;
    watchTime: number;
    messagesSent: number;
    engagementScore: number;
  }>;
}

interface WatchPartyAnalyticsProps {
  room: any;
  className?: string;
}

/**
 * Watch Party Analytics Component
 * Displays comprehensive analytics for watch party engagement and performance
 */
export const WatchPartyAnalytics: React.FC<WatchPartyAnalyticsProps> = ({
  room,
  className = ''
}) => {
  const [analytics, setAnalytics] = useState<WatchPartyAnalytics>({
    roomId: room.id,
    totalWatchTime: 0,
    averageWatchTime: 0,
    peakParticipants: room.participantIds.length,
    messageCount: 0,
    engagementRate: 0,
    participantRetention: 0,
    syncAccuracy: 0,
    timeSeriesData: [],
    participantData: []
  });

  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'hour' | 'day' | 'week'>('hour');

  useEffect(() => {
    loadAnalytics();
  }, [room, timeRange]);

  const loadAnalytics = async () => {
    setIsLoading(true);
    try {
      // Simulate API call to fetch analytics
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Mock analytics data
      const mockAnalytics: WatchPartyAnalytics = {
        roomId: room.id,
        totalWatchTime: Math.floor(Math.random() * 3600) + 600, // 10-70 minutes
        averageWatchTime: Math.floor(Math.random() * 1800) + 300, // 5-35 minutes
        peakParticipants: Math.max(room.participantIds.length, Math.floor(Math.random() * 5) + 3),
        messageCount: Math.floor(Math.random() * 100) + 20,
        engagementRate: Math.floor(Math.random() * 30) + 70, // 70-100%
        participantRetention: Math.floor(Math.random() * 40) + 60, // 60-100%
        syncAccuracy: Math.floor(Math.random() * 10) + 90, // 90-100%
        timeSeriesData: generateTimeSeriesData(),
        participantData: generateParticipantData()
      };

      setAnalytics(mockAnalytics);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const generateTimeSeriesData = () => {
    const data = [];
    const now = new Date();
    const points = timeRange === 'hour' ? 12 : timeRange === 'day' ? 24 : 168;

    for (let i: number = points - 1; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - (i * (timeRange === 'hour' ? 5 * 60 * 1000 : timeRange === 'day' ? 60 * 60 * 1000 : 60 * 60 * 1000)));
      data.push({
        timestamp,
        participants: Math.floor(Math.random() * 10) + 1,
        messages: Math.floor(Math.random() * 20),
        watchTime: Math.floor(Math.random() * 300)
      });
    }

    return data;
  };

  const generateParticipantData = () => {
    return room.participantIds.map((id: string, index: number) => ({
      userId: id,
      username: `User${index + 1}`,
      joinTime: new Date(Date.now() - Math.random() * 3600000),
      watchTime: Math.floor(Math.random() * 1800) + 300,
      messagesSent: Math.floor(Math.random() * 30),
      engagementScore: Math.floor(Math.random() * 40) + 60
    }));
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatTimeSeries = (timestamp: Date): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const calculateEngagementMetrics = () => {
    const avgMessagesPerParticipant = analytics.participantData.length > 0
      ? analytics.messageCount / analytics.participantData.length
      : 0;

    const avgWatchTimePerParticipant = analytics.participantData.length > 0
      ? analytics.participantData.reduce((sum, p) => sum + p.watchTime, 0) / analytics.participantData.length
      : 0;

    return {
      avgMessagesPerParticipant,
      avgWatchTimePerParticipant
    };
  };

  const { avgMessagesPerParticipant, avgWatchTimePerParticipant } = calculateEngagementMetrics();

  if (isLoading) {
    return (
      <div className={`bg-gray-900 rounded-lg p-6 ${className}`}>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-gray-900 rounded-lg p-6 ${className}`}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white flex items-center">
          <BarChart className="w-6 h-6 mr-2 text-red-500" />
          Watch Party Analytics
        </h2>

        {/* Time Range Selector */}
        <div className="flex space-x-2">
          {(['hour', 'day', 'week'] as const).map((range: 'hour' | 'day' | 'week') => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                timeRange === range
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {range.charAt(0).toUpperCase() + range.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Total Watch Time */}
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <Clock className="w-5 h-5 text-blue-400" />
            <span className="text-xs text-gray-400">Total Time</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {formatTime(analytics.totalWatchTime)}
          </div>
          <p className="text-sm text-gray-400">Total watch time</p>
        </div>

        {/* Peak Participants */}
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <Users className="w-5 h-5 text-green-400" />
            <span className="text-xs text-gray-400">Peak Users</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {analytics.peakParticipants}
          </div>
          <p className="text-sm text-gray-400">Peak participants</p>
        </div>

        {/* Engagement Rate */}
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-5 h-5 text-purple-400" />
            <span className="text-xs text-gray-400">Engagement</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {analytics.engagementRate}%
          </div>
          <p className="text-sm text-gray-400">Engagement rate</p>
        </div>

        {/* Messages */}
        <div className="bg-gray-800 rounded-lg p-6">
          <div className="flex items-center justify-between mb-2">
            <MessageCircle className="w-5 h-5 text-yellow-400" />
            <span className="text-xs text-gray-400">Messages</span>
          </div>
          <div className="text-2xl font-bold text-white">
            {analytics.messageCount}
          </div>
          <p className="text-sm text-gray-400">Total messages</p>
        </div>
      </div>

      {/* Detailed Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Participant Performance */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <Users className="w-5 h-5 mr-2" />
            Participant Performance
          </h3>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-300">Avg Watch Time</span>
              <span className="text-white font-semibold">
                {formatTime(avgWatchTimePerParticipant)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-300">Avg Messages</span>
              <span className="text-white font-semibold">
                {avgMessagesPerParticipant.toFixed(1)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-300">Retention Rate</span>
              <span className="text-white font-semibold">
                {analytics.participantRetention}%
              </span>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-300">Sync Accuracy</span>
              <span className="text-white font-semibold">
                {analytics.syncAccuracy}%
              </span>
            </div>
          </div>
        </div>

        {/* Time Series Chart */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
            <LineChart className="w-5 h-5 mr-2" />
            Activity Timeline
          </h3>

          <div className="space-y-3">
            {analytics.timeSeriesData.slice(-5).map((data: any, index: number) => (
              <div key={index} className="flex items-center justify-between">
                <span className="text-gray-400 text-sm">
                  {formatTimeSeries(data.timestamp)}
                </span>
                <div className="flex space-x-4 text-sm">
                  <span className="text-blue-400">
                    <Users className="inline w-3 h-3 mr-1" />
                    {data.participants}
                  </span>
                  <span className="text-yellow-400">
                    <MessageCircle className="inline w-3 h-3 mr-1" />
                    {data.messages}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Participants */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
          <Heart className="w-5 h-5 mr-2" />
          Top Participants
        </h3>

        <div className="space-y-3">
          {analytics.participantData
            .sort((a: any, b: any) => b.engagementScore - a.engagementScore)
            .slice(0, 5)
            .map((participant: any, index: number) => (
              <div key={participant.userId} className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
                <div className="flex items-center">
                  <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center text-white text-sm font-bold mr-3">
                    {index + 1}
                  </div>
                  <div>
                    <div className="text-white font-medium">{participant.username}</div>
                    <div className="text-gray-400 text-xs">
                      {formatTime(participant.watchTime)} • {participant.messagesSent} messages
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-white font-bold">
                    {participant.engagementScore}%
                  </div>
                  <div className="text-gray-400 text-xs">Engagement</div>
                </div>
              </div>
            ))}
        </div>
      </div>

      {/* Export Options */}
      <div className="mt-6 flex justify-end space-x-4">
        <button className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors">
          Export CSV
        </button>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
          Share Report
        </button>
      </div>
    </div>
  );
};

export default WatchPartyAnalytics;