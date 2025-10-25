/**
 * Admin Page
 * Administrative dashboard for analytics, settings, and site management
 */

import React, { useState, useEffect } from 'react';
import AnalyticsDashboard from '../components/AnalyticsDashboard';
import NginxStatsDashboard from '../components/NginxStatsDashboard';
import RealtimeStatsComponent from '../components/RealtimeStats';
import AdminAuth from '../components/AdminAuth';
import AdminSetup from '../components/AdminSetup';
import AdminSettings from '../components/AdminSettings';
import SEO from '../components/SEO';
import { adminAuthService } from '../services/adminAuthService';

const AdminPage: React.FC = () => {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<'realtime' | 'analytics' | 'nginx' | 'settings'>('realtime');

  useEffect(() => {
    // Check if admin account is set up
    if (!adminAuthService.isSetup()) {
      setNeedsSetup(true);
      return;
    }

    // Check if already authenticated
    if (adminAuthService.isAuthenticated()) {
      setIsAuthenticated(true);
    }
  }, []);

  const handleSetupComplete = () => {
    setNeedsSetup(false);
    setIsAuthenticated(true);
  };

  const handleAuthenticated = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    adminAuthService.logout();
    setIsAuthenticated(false);
  };

  // Show setup wizard if not configured
  if (needsSetup) {
    return <AdminSetup onSetupComplete={handleSetupComplete} />;
  }

  // Show login if not authenticated
  if (!isAuthenticated) {
    return <AdminAuth onAuthenticated={handleAuthenticated} />;
  }

  return (
    <>
      <SEO
        title="Admin Dashboard - MonsterMunchers"
        description="Administrative dashboard for MonsterMunchers streaming platform analytics and settings."
        keywords="admin, dashboard, analytics, settings"
      />

      <div className="min-h-screen bg-gradient-to-br from-dark to-dark-secondary" style={{marginTop: '80px'}}>
        <div className="container mx-auto px-4 py-8">
          <div className="mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">Admin Dashboard</h1>
              <p className="text-gray-400">Platform analytics and administrative controls</p>
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              Logout
            </button>
          </div>

          {/* Tab Navigation */}
          <div className="mb-8">
            <div className="flex space-x-1 bg-dark-secondary rounded-lg p-1">
              <button
                onClick={() => setActiveTab('realtime')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'realtime'
                    ? 'bg-primary text-white'
                    : 'text-gray-400 hover:text-white hover:bg-dark-tertiary'
                }`}
              >
                Live Stats
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'analytics'
                    ? 'bg-primary text-white'
                    : 'text-gray-400 hover:text-white hover:bg-dark-tertiary'
                }`}
              >
                Analytics
              </button>
              <button
                onClick={() => setActiveTab('nginx')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'nginx'
                    ? 'bg-primary text-white'
                    : 'text-gray-400 hover:text-white hover:bg-dark-tertiary'
                }`}
              >
                Server Stats
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'settings'
                    ? 'bg-primary text-white'
                    : 'text-gray-400 hover:text-white hover:bg-dark-tertiary'
                }`}
              >
                Settings
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="bg-dark-secondary rounded-lg p-6">
            {activeTab === 'realtime' && (
              <div>
                <h2 className="text-xl font-semibold text-white mb-6">Live Dashboard</h2>
                <RealtimeStatsComponent />
              </div>
            )}

            {activeTab === 'analytics' && (
              <div>
                <h2 className="text-xl font-semibold text-white mb-6">Analytics Dashboard</h2>
                <AnalyticsDashboard />
              </div>
            )}

            {activeTab === 'nginx' && (
              <div>
                <h2 className="text-xl font-semibold text-white mb-6">Nginx Server Statistics</h2>
                <NginxStatsDashboard />
              </div>
            )}

            {activeTab === 'settings' && (
              <div>
                <h2 className="text-xl font-semibold text-white mb-6">Settings</h2>
                <AdminSettings />
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default AdminPage;
