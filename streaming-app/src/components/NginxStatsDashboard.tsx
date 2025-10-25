/**
 * Nginx Stats Dashboard Component
 * Display real-time Nginx server statistics
 */

import React, { useState, useEffect } from 'react';
import { nginxStatsService, NginxStats } from '../services/nginxStatsService';
import StatisticsCharts from './StatisticsCharts';


const NginxStatsDashboard: React.FC = () => {
  console.log('🚀 NginxStatsDashboard component mounting/rendering');
  
  const [stats, setStats] = useState<NginxStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [activeTab, setActiveTab] = useState<'overview' | 'charts' | 'pages' | 'visitors' | 'hourly' | 'searches'>('overview');

  useEffect(() => {
    loadStats();
    
    // * Auto-refresh every 30 seconds when viewing today's stats
    const isToday = selectedDate === new Date().toISOString().split('T')[0];
    let refreshInterval: NodeJS.Timeout | null = null;
    
    if (isToday) {
      refreshInterval = setInterval(() => {
        console.log('🔄 Auto-refreshing live stats...');
        loadStats();
      }, 30000); // Refresh every 30 seconds
    }
    
    return () => {
      if (refreshInterval) {
        clearInterval(refreshInterval);
      }
    };
  }, [selectedDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const realStats = await nginxStatsService.getNginxStats(selectedDate);
      setStats(realStats);
    } catch (err) {
      setError('Failed to load server statistics');
      console.error('Error loading stats:', err);
    } finally {
      setLoading(false);
    }
  };

  // * TEMPORARY DEBUG: Show what data we're getting
  console.log('📊 NginxStatsDashboard render:', { loading, error, stats: stats ? 'loaded' : 'null', statsKeys: stats ? Object.keys(stats) : [] });

  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat().format(num);
  };

  const formatPercentage = (num: number, total: number): string => {
    if (total === 0) return '0%';
    return `${Math.round((num / total) * 100)}%`;
  };

  if (loading) {
    return (
      <div className="bg-white/5 rounded-xl p-6">
        <div className="text-center py-8">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading server statistics...</p>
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
            onClick={loadStats}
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
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-white text-2xl font-bold flex items-center gap-2">
            <svg className="w-6 h-6 text-green-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
            Nginx Server Statistics
          </h2>
          <button
            onClick={loadStats}
            className="bg-primary hover:bg-primary/80 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {/* Date Navigation */}
        <div className="flex items-center gap-2 bg-white/5 rounded-lg p-2">
          <button
            onClick={() => {
              const date = new Date(selectedDate);
              date.setDate(date.getDate() - 7);
              setSelectedDate(date.toISOString().split('T')[0]);
            }}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors"
            title="Previous Week"
          >
            « Week
          </button>
          <button
            onClick={() => {
              const date = new Date(selectedDate);
              date.setDate(date.getDate() - 1);
              setSelectedDate(date.toISOString().split('T')[0]);
            }}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors"
            title="Previous Day"
          >
            ‹ Day
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
            className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white text-center font-medium"
          />
          <button
            onClick={() => {
              const date = new Date(selectedDate);
              date.setDate(date.getDate() + 1);
              const today = new Date().toISOString().split('T')[0];
              const nextDate = date.toISOString().split('T')[0];
              if (nextDate <= today) {
                setSelectedDate(nextDate);
              }
            }}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Next Day"
            disabled={selectedDate >= new Date().toISOString().split('T')[0]}
          >
            Day ›
          </button>
          <button
            onClick={() => {
              const date = new Date(selectedDate);
              date.setDate(date.getDate() + 7);
              const today = new Date().toISOString().split('T')[0];
              const nextDate = date.toISOString().split('T')[0];
              if (nextDate <= today) {
                setSelectedDate(nextDate);
              }
            }}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Next Week"
            disabled={selectedDate >= new Date().toISOString().split('T')[0]}
          >
            Week »
          </button>
          <button
            onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
            className="px-3 py-2 bg-primary hover:bg-primary/80 text-white rounded-lg text-sm font-medium transition-colors"
            title="Today"
          >
            Today
          </button>
        </div>

        {/* Selected Date Info with Live Badge */}
        <div className="flex items-center gap-3 text-gray-400 text-sm">
          <span>
            Viewing stats for: <span className="text-white font-medium">{new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </span>
          {stats?.isLive && (
            <div className="flex items-center gap-1.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-2.5 py-1 rounded-full text-xs font-bold animate-pulse">
              <div className="w-2 h-2 bg-white rounded-full animate-ping absolute"></div>
              <div className="w-2 h-2 bg-white rounded-full relative"></div>
              <span>LIVE</span>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 mb-6 bg-white/10 rounded-lg p-1 overflow-x-auto">
        {[
          { id: 'charts', label: '📊 Charts', icon: '📊' },
          { id: 'overview', label: 'Overview' },
          { id: 'pages', label: 'Top Pages' },
          { id: 'visitors', label: 'Visitors' },
          { id: 'hourly', label: 'Hourly' },
          { id: 'searches', label: 'Searches' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-primary text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Charts Tab */}
      {activeTab === 'charts' && stats && (
        <StatisticsCharts stats={stats} />
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold text-white">{formatNumber(stats.totalRequests)}</div>
              <div className="text-gray-400 text-sm">Total Requests</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold text-green-400">{formatNumber(stats.uniqueVisitors)}</div>
              <div className="text-gray-400 text-sm">Unique Visitors</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold text-blue-400">{formatNumber(stats.pageViews)}</div>
              <div className="text-gray-400 text-sm">Page Views</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold text-purple-400">{formatNumber(stats.searchQueries)}</div>
              <div className="text-gray-400 text-sm">Search Queries</div>
            </div>
          </div>

          {/* Content Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-yellow-400">{formatNumber(stats.moviePages)}</div>
              <div className="text-gray-400 text-sm">Movie Pages</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-pink-400">{formatNumber(stats.seriesPages)}</div>
              <div className="text-gray-400 text-sm">Series Pages</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-cyan-400">{formatNumber(stats.homepageViews)}</div>
              <div className="text-gray-400 text-sm">Homepage Views</div>
            </div>
          </div>

          {/* Response Codes */}
          <div className="bg-white/10 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-3">HTTP Response Codes</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {(stats.responseCodes || []).map((code) => (
                <div key={code.code} className="text-center">
                  <div className={`text-lg font-bold ${
                    code.code === '200' ? 'text-green-400' :
                    code.code === '404' ? 'text-red-400' :
                    code.code === '304' ? 'text-blue-400' :
                    'text-yellow-400'
                  }`}>
                    {formatNumber(code.count)}
                  </div>
                  <div className="text-gray-400 text-sm">HTTP {code.code}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Top Pages Tab */}
      {activeTab === 'pages' && (
        <div className="space-y-4">
          <div className="bg-white/10 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-4">Most Visited Pages</h3>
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
                    {formatNumber(page.views)} views
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Visitors Tab */}
      {activeTab === 'visitors' && (
        <div className="space-y-4">
          <div className="bg-white/10 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-4">Top Visitors by IP</h3>
            <div className="space-y-2">
              {(stats.topVisitors || []).map((visitor, index) => (
                <div key={visitor.ip} className="flex items-center justify-between py-2 border-b border-white/10 last:border-b-0">
                  <div className="flex items-center gap-3">
                    <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {index + 1}
                    </div>
                    <div className="text-white font-medium font-mono text-sm">{visitor.ip}</div>
                  </div>
                  <div className="text-blue-400 font-medium">
                    {formatNumber(visitor.requests)} requests
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Hourly Tab */}
      {activeTab === 'hourly' && (
        <div className="space-y-4">
          <div className="bg-white/10 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-4">Hourly Traffic Breakdown</h3>
            <div className="grid grid-cols-6 md:grid-cols-12 gap-2">
              {(stats.hourlyBreakdown || []).map((hour) => (
                <div key={hour.hour} className="text-center">
                  <div className="text-white font-medium text-sm">{hour.hour}</div>
                  <div className="text-green-400 font-bold">{formatNumber(hour.requests)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Searches Tab */}
      {activeTab === 'searches' && (
        <div className="space-y-4">
          <div className="bg-white/10 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-4">Search Queries</h3>
            {(stats.searchQueriesList || []).length > 0 ? (
              <div className="space-y-2">
                {(stats.searchQueriesList || []).map((query, index) => (
                  <div key={query.query} className="flex items-center justify-between py-2 border-b border-white/10 last:border-b-0">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {index + 1}
                      </div>
                      <div className="text-white font-medium">{decodeURIComponent(query.query)}</div>
                    </div>
                    <div className="text-purple-400 font-medium">
                      {formatNumber(query.count)} searches
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400">No search queries found</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NginxStatsDashboard;