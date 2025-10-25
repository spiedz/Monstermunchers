/**
 * Analytics Dashboard Component
 * Display analytics data for reviews, engagement, and conversions
 */

import React, { useState, useEffect } from 'react';
import { analyticsService, ReviewAnalytics, SessionData } from '../services/analyticsService';

interface AnalyticsDashboardProps {
  className?: string;
}

const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ className = '' }) => {
  const [reviewAnalytics, setReviewAnalytics] = useState<ReviewAnalytics | null>(null);
  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'reviews' | 'engagement' | 'conversions'>('overview');

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = () => {
    setLoading(true);
    try {
      const analytics = analyticsService.exportAnalytics();
      setReviewAnalytics(analytics.review_analytics);
      setSessionData(analytics.session);
    } catch (error) {
      console.error('Failed to load analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat().format(num);
  };

  const formatPercentage = (num: number, total: number): string => {
    if (total === 0) return '0%';
    return `${Math.round((num / total) * 100)}%`;
  };

  const getEngagementScore = (): number => {
    if (!reviewAnalytics) return 0;
    const { likes, dislikes, helpful_votes } = reviewAnalytics.review_engagement;
    const totalInteractions = likes + dislikes + helpful_votes;
    return reviewAnalytics.total_reviews > 0 ? Math.round((totalInteractions / reviewAnalytics.total_reviews) * 100) : 0;
  };

  if (loading) {
    return (
      <div className={`bg-white/5 rounded-xl p-6 ${className}`}>
        <div className="text-center py-8">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white/5 rounded-xl p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-white text-2xl font-bold flex items-center gap-2">
          <svg className="w-6 h-6 text-blue-400" fill="currentColor" viewBox="0 0 24 24">
            <path d="M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z"/>
          </svg>
          Analytics Dashboard
        </h2>
        <button
          onClick={loadAnalytics}
          className="bg-primary hover:bg-primary/80 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 mb-6 bg-white/10 rounded-lg p-1">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'reviews', label: 'Reviews' },
          { id: 'engagement', label: 'Engagement' },
          { id: 'conversions', label: 'Conversions' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-primary text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold text-white">{formatNumber(reviewAnalytics?.total_reviews || 0)}</div>
              <div className="text-gray-400 text-sm">Total Reviews</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold text-white">{reviewAnalytics?.average_rating.toFixed(1) || '0.0'}</div>
              <div className="text-gray-400 text-sm">Average Rating</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold text-white">{formatNumber(reviewAnalytics?.review_engagement.total_interactions || 0)}</div>
              <div className="text-gray-400 text-sm">Total Interactions</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-2xl font-bold text-white">{getEngagementScore()}%</div>
              <div className="text-gray-400 text-sm">Engagement Score</div>
            </div>
          </div>

          {/* Session Info */}
          {sessionData && (
            <div className="bg-white/10 rounded-lg p-4">
              <h3 className="text-white font-semibold mb-3">Current Session</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <div className="text-gray-400">Device</div>
                  <div className="text-white capitalize">{sessionData.device_type}</div>
                </div>
                <div>
                  <div className="text-gray-400">Browser</div>
                  <div className="text-white">{sessionData.browser}</div>
                </div>
                <div>
                  <div className="text-gray-400">Page Views</div>
                  <div className="text-white">{sessionData.page_views}</div>
                </div>
                <div>
                  <div className="text-gray-400">Events</div>
                  <div className="text-white">{sessionData.events}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reviews Tab */}
      {activeTab === 'reviews' && reviewAnalytics && (
        <div className="space-y-6">
          {/* Review Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-white">{formatNumber(reviewAnalytics.total_reviews)}</div>
              <div className="text-gray-400 text-sm">Reviews Written</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-white">{formatNumber(reviewAnalytics.total_ratings)}</div>
              <div className="text-gray-400 text-sm">Ratings Submitted</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-white">{reviewAnalytics.average_rating.toFixed(1)}</div>
              <div className="text-gray-400 text-sm">Average Rating</div>
            </div>
          </div>

          {/* Top Reviewed Movies */}
          <div className="bg-white/10 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-3">Top Reviewed Movies</h3>
            {reviewAnalytics.top_reviewed_movies.length > 0 ? (
              <div className="space-y-2">
                {reviewAnalytics.top_reviewed_movies.slice(0, 5).map((movie: any, index: number) => (
                  <div key={movie.movie_id} className="flex items-center justify-between py-2 border-b border-white/10 last:border-b-0">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <div className="text-white font-medium">{movie.movie_title}</div>
                        <div className="text-gray-400 text-sm">{movie.review_count} reviews</div>
                      </div>
                    </div>
                    <div className="text-yellow-400 font-medium">
                      {movie.average_rating.toFixed(1)}★
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400">No reviewed movies yet</p>
            )}
          </div>
        </div>
      )}

      {/* Engagement Tab */}
      {activeTab === 'engagement' && reviewAnalytics && (
        <div className="space-y-6">
          {/* Engagement Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-green-400">{formatNumber(reviewAnalytics.review_engagement.likes)}</div>
              <div className="text-gray-400 text-sm">Likes</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-red-400">{formatNumber(reviewAnalytics.review_engagement.dislikes)}</div>
              <div className="text-gray-400 text-sm">Dislikes</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-blue-400">{formatNumber(reviewAnalytics.review_engagement.helpful_votes)}</div>
              <div className="text-gray-400 text-sm">Helpful Votes</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-white">{getEngagementScore()}%</div>
              <div className="text-gray-400 text-sm">Engagement Rate</div>
            </div>
          </div>

          {/* User Behavior */}
          <div className="bg-white/10 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-3">User Behavior</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-gray-400">Review Writes</div>
                <div className="text-white font-medium">{reviewAnalytics.user_behavior.review_writes}</div>
              </div>
              <div>
                <div className="text-gray-400">Review Edits</div>
                <div className="text-white font-medium">{reviewAnalytics.user_behavior.review_edits}</div>
              </div>
              <div>
                <div className="text-gray-400">Rating Submissions</div>
                <div className="text-white font-medium">{reviewAnalytics.user_behavior.rating_submissions}</div>
              </div>
              <div>
                <div className="text-gray-400">Like Actions</div>
                <div className="text-white font-medium">{reviewAnalytics.user_behavior.like_actions}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conversions Tab */}
      {activeTab === 'conversions' && reviewAnalytics && (
        <div className="space-y-6">
          {/* Conversion Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-purple-400">{formatNumber(reviewAnalytics.conversion_metrics.vpn_clicks)}</div>
              <div className="text-gray-400 text-sm">VPN Clicks</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-orange-400">{formatNumber(reviewAnalytics.conversion_metrics.vpn_conversions)}</div>
              <div className="text-gray-400 text-sm">VPN Conversions</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-cyan-400">{formatNumber(reviewAnalytics.conversion_metrics.streaming_source_changes)}</div>
              <div className="text-gray-400 text-sm">Source Changes</div>
            </div>
            <div className="bg-white/10 rounded-lg p-4">
              <div className="text-xl font-bold text-pink-400">{formatNumber(reviewAnalytics.conversion_metrics.continue_watching_usage)}</div>
              <div className="text-gray-400 text-sm">Continue Watching</div>
            </div>
          </div>

          {/* Conversion Rate */}
          <div className="bg-white/10 rounded-lg p-4">
            <h3 className="text-white font-semibold mb-3">Conversion Rates</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">VPN Conversion Rate</span>
                <span className="text-white font-medium">
                  {formatPercentage(
                    reviewAnalytics.conversion_metrics.vpn_conversions,
                    reviewAnalytics.conversion_metrics.vpn_clicks
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Engagement Rate</span>
                <span className="text-white font-medium">{getEngagementScore()}%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Export Data */}
      <div className="mt-6 pt-6 border-t border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-white font-semibold">Export Data</h3>
            <p className="text-gray-400 text-sm">Download analytics data for external analysis</p>
          </div>
          <button
            onClick={() => {
              const data = analyticsService.exportAnalytics();
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `analytics-${new Date().toISOString().split('T')[0]}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            Export JSON
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
