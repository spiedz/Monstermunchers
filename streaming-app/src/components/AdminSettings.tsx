/**
 * Admin Settings Component
 * Comprehensive settings panel for site configuration and management
 */

import React, { useState, useEffect } from 'react';
import { adminAuthService } from '../services/adminAuthService';

interface SiteSettings {
  siteName: string;
  siteDescription: string;
  maintenanceMode: boolean;
  registrationEnabled: boolean;
  commentsEnabled: boolean;
  ratingsEnabled: boolean;
  analyticsEnabled: boolean;
  defaultVideoSource: string;
  maxContinueWatching: number;
  sessionTimeout: number;
  enablePWA: boolean;
  enableNotifications: boolean;
}

interface ContentSettings {
  tmdbApiKey: string;
  cacheExpiry: number;
  preloadEnabled: boolean;
  lazyLoadImages: boolean;
  imageQuality: 'low' | 'medium' | 'high';
}

interface PerformanceSettings {
  enableCaching: boolean;
  cacheStrategy: 'aggressive' | 'moderate' | 'minimal';
  compressionEnabled: boolean;
  minifyAssets: boolean;
  cdnEnabled: boolean;
}

const AdminSettings: React.FC = () => {
  const [activeSection, setActiveSection] = useState<'site' | 'content' | 'performance' | 'security' | 'advanced'>('site');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  // Site Settings State
  const [siteSettings, setSiteSettings] = useState<SiteSettings>({
    siteName: 'MonsterMunchers',
    siteDescription: 'Stream movies, TV shows, and anime in 4K quality',
    maintenanceMode: false,
    registrationEnabled: false,
    commentsEnabled: true,
    ratingsEnabled: true,
    analyticsEnabled: true,
    defaultVideoSource: 'vidzee',
    maxContinueWatching: 20,
    sessionTimeout: 30,
    enablePWA: true,
    enableNotifications: false,
  });

  // Content Settings State
  const [contentSettings, setContentSettings] = useState<ContentSettings>({
    tmdbApiKey: '87c9faf23ab25ddb9721b7f23f0c2579',
    cacheExpiry: 24,
    preloadEnabled: true,
    lazyLoadImages: true,
    imageQuality: 'high',
  });

  // Performance Settings State
  const [performanceSettings, setPerformanceSettings] = useState<PerformanceSettings>({
    enableCaching: true,
    cacheStrategy: 'moderate',
    compressionEnabled: true,
    minifyAssets: true,
    cdnEnabled: false,
  });

  // Load settings from localStorage on mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('admin_settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSiteSettings(parsed.siteSettings || siteSettings);
        setContentSettings(parsed.contentSettings || contentSettings);
        setPerformanceSettings(parsed.performanceSettings || performanceSettings);
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    }
  }, [siteSettings, contentSettings, performanceSettings]);

  const handleSaveSettings = async () => {
    setLoading(true);
    setSaved(false);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Save to localStorage
      const allSettings = {
        siteSettings,
        contentSettings,
        performanceSettings,
        lastUpdated: new Date().toISOString(),
      };
      localStorage.setItem('admin_settings', JSON.stringify(allSettings));

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('Failed to save settings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetSettings = () => {
    if (window.confirm('Are you sure you want to reset all settings to default? This action cannot be undone.')) {
      localStorage.removeItem('admin_settings');
      window.location.reload();
    }
  };

  const handleClearCache = () => {
    if (window.confirm('Are you sure you want to clear all cached data? This may temporarily slow down the site.')) {
      // Clear various caches
      localStorage.removeItem('tmdb_cache');
      localStorage.removeItem('video_preload_cache');
      localStorage.removeItem('analytics_cache');
      alert('Cache cleared successfully!');
    }
  };

  const handleClearWatchHistory = () => {
    if (window.confirm('Are you sure you want to clear all user watch history data? This action cannot be undone.')) {
      localStorage.removeItem('watch_progress');
      localStorage.removeItem('continue_watching');
      alert('Watch history cleared successfully!');
    }
  };

  const handleChangePassword = async () => {
    setPasswordError('');
    setPasswordSuccess(false);

    if (!newPassword || !confirmPassword || !currentPassword) {
      setPasswordError('All fields are required');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      return;
    }

    const result = await adminAuthService.changePassword(currentPassword, newPassword);

    if (result.success) {
      setPasswordSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordSuccess(false);
      }, 2000);
    } else {
      setPasswordError(result.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Section Navigation */}
      <div className="flex flex-wrap gap-2 bg-dark-secondary rounded-lg p-2">
        {[
          { id: 'site', label: 'Site Settings', icon: '⚙️' },
          { id: 'content', label: 'Content', icon: '🎬' },
          { id: 'performance', label: 'Performance', icon: '⚡' },
          { id: 'security', label: 'Security', icon: '🔒' },
          { id: 'advanced', label: 'Advanced', icon: '🔧' },
        ].map((section) => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id as any)}
            className={`flex-1 min-w-[120px] py-2 px-4 rounded-md text-sm font-medium transition-colors ${
              activeSection === section.id
                ? 'bg-primary text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <span className="mr-2">{section.icon}</span>
            {section.label}
          </button>
        ))}
      </div>

      {/* Save Button (Sticky) */}
      <div className="bg-gradient-to-r from-primary/20 to-secondary/20 border border-primary/30 rounded-xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {saved ? (
            <>
              <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              <span className="text-green-400 font-medium">Settings saved successfully!</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-gray-400">Make changes and click Save to apply</span>
            </>
          )}
        </div>
        <button
          onClick={handleSaveSettings}
          disabled={loading}
          className={`px-6 py-2 rounded-lg font-medium transition-all ${
            loading
              ? 'bg-gray-600 text-gray-300 cursor-not-allowed'
              : 'bg-primary hover:bg-primary/80 text-white shadow-lg hover:shadow-xl'
          }`}
        >
          {loading ? 'Saving...' : 'Save All Settings'}
        </button>
      </div>

      {/* Site Settings */}
      {activeSection === 'site' && (
        <div className="bg-white/5 rounded-xl p-6 space-y-6">
          <h3 className="text-xl font-bold text-white mb-4">Site Settings</h3>

          {/* Site Name */}
          <div>
            <label className="block text-white font-medium mb-2">
              Site Name
            </label>
            <input
              type="text"
              value={siteSettings.siteName}
              onChange={(e) => setSiteSettings({ ...siteSettings, siteName: e.target.value })}
              className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
            />
          </div>

          {/* Site Description */}
          <div>
            <label className="block text-white font-medium mb-2">
              Site Description
            </label>
            <textarea
              value={siteSettings.siteDescription}
              onChange={(e) => setSiteSettings({ ...siteSettings, siteDescription: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
            />
          </div>

          {/* Default Video Source */}
          <div>
            <label className="block text-white font-medium mb-2">
              Default Video Source
            </label>
            <select
              value={siteSettings.defaultVideoSource}
              onChange={(e) => setSiteSettings({ ...siteSettings, defaultVideoSource: e.target.value })}
              className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
            >
              <option value="vidzee">VidZee</option>
              <option value="vidking">VidKing</option>
              <option value="movies111">111Movies</option>
              <option value="vidlink">VidLink</option>
              <option value="mapple">Mapple</option>
            </select>
            <p className="text-gray-400 text-sm mt-1">Default video source for all users</p>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">Maintenance Mode</label>
                <button
                  onClick={() => setSiteSettings({ ...siteSettings, maintenanceMode: !siteSettings.maintenanceMode })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    siteSettings.maintenanceMode ? 'bg-red-600' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      siteSettings.maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Show maintenance page to visitors</p>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">Comments Enabled</label>
                <button
                  onClick={() => setSiteSettings({ ...siteSettings, commentsEnabled: !siteSettings.commentsEnabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    siteSettings.commentsEnabled ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      siteSettings.commentsEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Allow users to post comments</p>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">Ratings Enabled</label>
                <button
                  onClick={() => setSiteSettings({ ...siteSettings, ratingsEnabled: !siteSettings.ratingsEnabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    siteSettings.ratingsEnabled ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      siteSettings.ratingsEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Allow users to rate content</p>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">Analytics Tracking</label>
                <button
                  onClick={() => setSiteSettings({ ...siteSettings, analyticsEnabled: !siteSettings.analyticsEnabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    siteSettings.analyticsEnabled ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      siteSettings.analyticsEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Track user analytics and statistics</p>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">PWA Features</label>
                <button
                  onClick={() => setSiteSettings({ ...siteSettings, enablePWA: !siteSettings.enablePWA })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    siteSettings.enablePWA ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      siteSettings.enablePWA ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Enable Progressive Web App features</p>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">Push Notifications</label>
                <button
                  onClick={() => setSiteSettings({ ...siteSettings, enableNotifications: !siteSettings.enableNotifications })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    siteSettings.enableNotifications ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      siteSettings.enableNotifications ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Send push notifications to users</p>
            </div>
          </div>

          {/* Numeric Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-white font-medium mb-2">
                Max Continue Watching Items
              </label>
              <input
                type="number"
                min="5"
                max="50"
                value={siteSettings.maxContinueWatching}
                onChange={(e) => setSiteSettings({ ...siteSettings, maxContinueWatching: parseInt(e.target.value) })}
                className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
              />
              <p className="text-gray-400 text-sm mt-1">Maximum items in continue watching list</p>
            </div>

            <div>
              <label className="block text-white font-medium mb-2">
                Session Timeout (minutes)
              </label>
              <input
                type="number"
                min="5"
                max="120"
                value={siteSettings.sessionTimeout}
                onChange={(e) => setSiteSettings({ ...siteSettings, sessionTimeout: parseInt(e.target.value) })}
                className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
              />
              <p className="text-gray-400 text-sm mt-1">Session timeout for admin panel</p>
            </div>
          </div>
        </div>
      )}

      {/* Content Settings */}
      {activeSection === 'content' && (
        <div className="bg-white/5 rounded-xl p-6 space-y-6">
          <h3 className="text-xl font-bold text-white mb-4">Content Settings</h3>

          {/* TMDB API Key */}
          <div>
            <label className="block text-white font-medium mb-2">
              TMDB API Key
            </label>
            <input
              type="password"
              value={contentSettings.tmdbApiKey}
              onChange={(e) => setContentSettings({ ...contentSettings, tmdbApiKey: e.target.value })}
              className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary font-mono"
            />
            <p className="text-gray-400 text-sm mt-1">Your TMDB API key for fetching movie data</p>
          </div>

          {/* Cache Expiry */}
          <div>
            <label className="block text-white font-medium mb-2">
              Content Cache Expiry (hours)
            </label>
            <input
              type="number"
              min="1"
              max="168"
              value={contentSettings.cacheExpiry}
              onChange={(e) => setContentSettings({ ...contentSettings, cacheExpiry: parseInt(e.target.value) })}
              className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
            />
            <p className="text-gray-400 text-sm mt-1">How long to cache movie/series data</p>
          </div>

          {/* Image Quality */}
          <div>
            <label className="block text-white font-medium mb-2">
              Image Quality
            </label>
            <select
              value={contentSettings.imageQuality}
              onChange={(e) => setContentSettings({ ...contentSettings, imageQuality: e.target.value as any })}
              className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
            >
              <option value="low">Low (Faster Loading)</option>
              <option value="medium">Medium (Balanced)</option>
              <option value="high">High (Best Quality)</option>
            </select>
            <p className="text-gray-400 text-sm mt-1">Default image quality for posters and backdrops</p>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">Video Preloading</label>
                <button
                  onClick={() => setContentSettings({ ...contentSettings, preloadEnabled: !contentSettings.preloadEnabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    contentSettings.preloadEnabled ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      contentSettings.preloadEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Preload video sources for faster playback</p>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">Lazy Load Images</label>
                <button
                  onClick={() => setContentSettings({ ...contentSettings, lazyLoadImages: !contentSettings.lazyLoadImages })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    contentSettings.lazyLoadImages ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      contentSettings.lazyLoadImages ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Load images only when visible</p>
            </div>
          </div>
        </div>
      )}

      {/* Performance Settings */}
      {activeSection === 'performance' && (
        <div className="bg-white/5 rounded-xl p-6 space-y-6">
          <h3 className="text-xl font-bold text-white mb-4">Performance Settings</h3>

          {/* Cache Strategy */}
          <div>
            <label className="block text-white font-medium mb-2">
              Cache Strategy
            </label>
            <select
              value={performanceSettings.cacheStrategy}
              onChange={(e) => setPerformanceSettings({ ...performanceSettings, cacheStrategy: e.target.value as any })}
              className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
            >
              <option value="aggressive">Aggressive (Maximum Performance)</option>
              <option value="moderate">Moderate (Balanced)</option>
              <option value="minimal">Minimal (Fresh Data)</option>
            </select>
            <p className="text-gray-400 text-sm mt-1">How aggressively to cache data</p>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">Enable Caching</label>
                <button
                  onClick={() => setPerformanceSettings({ ...performanceSettings, enableCaching: !performanceSettings.enableCaching })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    performanceSettings.enableCaching ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      performanceSettings.enableCaching ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Cache API responses and assets</p>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">Compression</label>
                <button
                  onClick={() => setPerformanceSettings({ ...performanceSettings, compressionEnabled: !performanceSettings.compressionEnabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    performanceSettings.compressionEnabled ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      performanceSettings.compressionEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Compress responses with gzip/brotli</p>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">Minify Assets</label>
                <button
                  onClick={() => setPerformanceSettings({ ...performanceSettings, minifyAssets: !performanceSettings.minifyAssets })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    performanceSettings.minifyAssets ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      performanceSettings.minifyAssets ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Minify CSS/JS files</p>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-white font-medium">CDN Enabled</label>
                <button
                  onClick={() => setPerformanceSettings({ ...performanceSettings, cdnEnabled: !performanceSettings.cdnEnabled })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    performanceSettings.cdnEnabled ? 'bg-primary' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      performanceSettings.cdnEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
              <p className="text-gray-400 text-xs">Serve assets from CDN</p>
            </div>
          </div>
        </div>
      )}

      {/* Security Settings */}
      {activeSection === 'security' && (
        <div className="bg-white/5 rounded-xl p-6 space-y-6">
          <h3 className="text-xl font-bold text-white mb-4">Security Settings</h3>

          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-yellow-400 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <div>
                <p className="text-yellow-400 font-medium mb-1">Production Security Notice</p>
                <p className="text-yellow-300 text-sm">
                  For production deployment, implement proper authentication, use environment variables for sensitive data, and enable HTTPS.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-dark-secondary rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">Admin Password</h4>
              <p className="text-gray-400 text-sm mb-3">Change your admin panel password</p>
              <button 
                onClick={() => setShowPasswordModal(true)}
                className="px-4 py-2 bg-primary hover:bg-primary/80 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Change Password
              </button>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">Two-Factor Authentication</h4>
              <p className="text-gray-400 text-sm mb-3">Add extra layer of security to your admin account</p>
              <button className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors">
                Enable 2FA (Coming Soon)
              </button>
            </div>

            <div className="bg-dark-secondary rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">Login Activity</h4>
              <p className="text-gray-400 text-sm mb-3">View recent admin panel logins</p>
              <button className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors">
                View Activity Log
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Advanced Settings */}
      {activeSection === 'advanced' && (
        <div className="bg-white/5 rounded-xl p-6 space-y-6">
          <h3 className="text-xl font-bold text-white mb-4">Advanced Settings</h3>

          <div className="space-y-4">
            {/* Clear Cache */}
            <div className="bg-dark-secondary rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">Clear Application Cache</h4>
              <p className="text-gray-400 text-sm mb-3">
                Remove all cached data including TMDB responses, preloaded videos, and analytics data
              </p>
              <button
                onClick={handleClearCache}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Clear Cache
              </button>
            </div>

            {/* Clear Watch History */}
            <div className="bg-dark-secondary rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">Clear Watch History</h4>
              <p className="text-gray-400 text-sm mb-3">
                Remove all user watch progress and continue watching data
              </p>
              <button
                onClick={handleClearWatchHistory}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Clear Watch History
              </button>
            </div>

            {/* Reset Settings */}
            <div className="bg-dark-secondary rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">Reset All Settings</h4>
              <p className="text-gray-400 text-sm mb-3">
                Reset all settings to default values. This action cannot be undone.
              </p>
              <button
                onClick={handleResetSettings}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Reset to Default
              </button>
            </div>

            {/* Export/Import Settings */}
            <div className="bg-dark-secondary rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">Export/Import Settings</h4>
              <p className="text-gray-400 text-sm mb-3">
                Export your settings as JSON or import from a backup
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const allSettings = { siteSettings, contentSettings, performanceSettings };
                    const dataStr = JSON.stringify(allSettings, null, 2);
                    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
                    const exportFileDefaultName = `monstermunchers-settings-${new Date().toISOString().split('T')[0]}.json`;
                    
                    const linkElement = document.createElement('a');
                    linkElement.setAttribute('href', dataUri);
                    linkElement.setAttribute('download', exportFileDefaultName);
                    linkElement.click();
                  }}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Export Settings
                </button>
                <button
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.json';
                    input.onchange = (e) => {
                      const file = (e.target as HTMLInputElement).files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (e) => {
                          try {
                            const imported = JSON.parse(e.target?.result as string);
                            setSiteSettings(imported.siteSettings);
                            setContentSettings(imported.contentSettings);
                            setPerformanceSettings(imported.performanceSettings);
                            alert('Settings imported successfully!');
                          } catch (error) {
                            alert('Failed to import settings. Please check the file format.');
                          }
                        };
                        reader.readAsText(file);
                      }
                    };
                    input.click();
                  }}
                  className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Import Settings
                </button>
              </div>
            </div>

            {/* System Info */}
            <div className="bg-dark-secondary rounded-lg p-4">
              <h4 className="text-white font-medium mb-3">System Information</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-400">Version:</span>
                  <span className="text-white font-mono">1.0.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Environment:</span>
                  <span className="text-white font-mono">{process.env.NODE_ENV}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Build Date:</span>
                  <span className="text-white font-mono">{new Date().toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Local Storage:</span>
                  <span className="text-white font-mono">
                    {(() => {
                      try {
                        let total = 0;
                        for (let key in localStorage) {
                          if (localStorage.hasOwnProperty(key)) {
                            total += localStorage[key].length + key.length;
                          }
                        }
                        return `${(total / 1024).toFixed(2)} KB`;
                      } catch {
                        return 'N/A';
                      }
                    })()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-dark-secondary border border-white/10 rounded-2xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Change Password</h3>
              <button
                onClick={() => {
                  setShowPasswordModal(false);
                  setPasswordError('');
                  setPasswordSuccess(false);
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              {/* Current Password */}
              <div>
                <label className="block text-white font-medium mb-2">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
                  placeholder="Enter current password"
                />
              </div>

              {/* New Password */}
              <div>
                <label className="block text-white font-medium mb-2">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
                  placeholder="Enter new password"
                />
                <p className="text-gray-400 text-xs mt-1">
                  Must be at least 8 characters with uppercase, lowercase, and number
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-white font-medium mb-2">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-dark border border-white/10 rounded-lg text-white focus:outline-none focus:border-primary"
                  placeholder="Confirm new password"
                />
              </div>

              {/* Error Message */}
              {passwordError && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                  <p className="text-red-400 text-sm">{passwordError}</p>
                </div>
              )}

              {/* Success Message */}
              {passwordSuccess && (
                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
                  <p className="text-green-400 text-sm">Password changed successfully!</p>
                </div>
              )}

              {/* Buttons */}
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordError('');
                    setPasswordSuccess(false);
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmPassword('');
                  }}
                  className="flex-1 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleChangePassword}
                  disabled={passwordSuccess}
                  className="flex-1 py-2 bg-primary hover:bg-primary/80 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Change Password
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSettings;

