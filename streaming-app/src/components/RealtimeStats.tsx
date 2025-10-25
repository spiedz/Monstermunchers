/**
 * Realtime Stats Component
 * Shows current active users and real-time metrics
 */

import React, { useState, useEffect } from 'react';
import { nginxStatsService, RealtimeStats as RealtimeStatsType } from '../services/nginxStatsService';

const RealtimeStatsComponent: React.FC = () => {
  const [stats, setStats] = useState<RealtimeStatsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadRealtimeStats();
    
    // Update every 10 seconds for real-time feel
    const interval = setInterval(loadRealtimeStats, 10000);
    
    return () => clearInterval(interval);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadRealtimeStats = async () => {
    try {
      const realStats = await nginxStatsService.getRealtimeStats();
      setStats(realStats);
      setError(null);
    } catch (err) {
      setError('Failed to load real-time stats');
      console.error('Error loading real-time stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat().format(num);
  };

  if (loading) {
    return (
      <div className="bg-white/5 rounded-xl p-6">
        <div className="text-center py-8">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading real-time stats...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white/5 rounded-xl p-6">
        <div className="text-center py-8">
          <div className="text-red-400 mb-4">⚠️</div>
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={loadRealtimeStats}
            className="bg-primary hover:bg-primary/80 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="bg-white/5 rounded-xl p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-white text-2xl font-bold flex items-center gap-2">
          <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
          <svg className="w-6 h-6 text-green-400" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
          </svg>
          Live Dashboard
        </h2>
        <div className="text-right">
          <div className="text-gray-400 text-sm">Last updated</div>
          <div className="text-white font-medium">{stats.lastUpdated}</div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white/10 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold text-green-400">{stats.activeUsers}</div>
              <div className="text-gray-400 text-sm">
                Active Now
                <span className="block text-xs text-gray-500">(last 5 min)</span>
              </div>
            </div>
            <div className="w-12 h-12 bg-green-400/20 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-green-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white/10 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold text-blue-400">{formatNumber(stats.requestsThisHour)}</div>
              <div className="text-gray-400 text-sm">Requests This Hour</div>
            </div>
            <div className="w-12 h-12 bg-blue-400/20 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white/10 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold text-purple-400">{stats.currentHour}:00</div>
              <div className="text-gray-400 text-sm">Current Hour</div>
            </div>
            <div className="w-12 h-12 bg-purple-400/20 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-purple-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm4.2 14.2L11 13V7h1.5v5.2l4.5 2.7-.8 1.3z"/>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Live Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Pages Right Now */}
        <div className="bg-white/10 rounded-lg p-4">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            Live Top Pages
          </h3>
          <div className="space-y-2">
            {(stats.topPages || []).map((page, index) => (
              <div key={page.path} className="flex items-center justify-between py-2 border-b border-white/10 last:border-b-0">
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {index + 1}
                  </div>
                  <div className="text-white font-medium font-mono text-sm">{page.path}</div>
                </div>
                <div className="text-green-400 font-medium">
                  {formatNumber(page.views)} now
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Searches */}
        <div className="bg-white/10 rounded-lg p-4">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
            Recent Searches
          </h3>
          <div className="space-y-2">
            {(stats.recentSearches || []).map((search, index) => (
              <div key={index} className="flex items-center justify-between py-2 border-b border-white/10 last:border-b-0">
                <div className="text-white font-medium">{search.query}</div>
                <div className="text-gray-400 text-sm">{search.timestamp}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Auto-refresh indicator */}
      <div className="mt-4 text-center">
        <div className="inline-flex items-center gap-2 text-gray-400 text-sm">
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
          Auto-refreshing every 10 seconds • Last updated: {stats.lastUpdated}
        </div>
      </div>
    </div>
  );
};

export default RealtimeStatsComponent;