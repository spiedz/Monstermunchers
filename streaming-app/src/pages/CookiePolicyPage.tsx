import React from 'react';
import { Helmet } from 'react-helmet-async';

const CookiePolicyPage: React.FC = () => {
  return (
    <>
      <Helmet>
        <title>Cookie Policy - MonsterMunchers</title>
        <meta name="description" content="Learn about how MonsterMunchers uses cookies to improve your experience and comply with privacy regulations." />
        <meta name="robots" content="index, follow" />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-dark to-dark-secondary py-12" style={{marginTop: '80px'}}>
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-primary/20 rounded-2xl">
                <span className="text-4xl">🍪</span>
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Cookie Policy
            </h1>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              How we use cookies to enhance your experience
            </p>
            <p className="text-sm text-gray-400 mt-4">
              Last Updated: January 2025
            </p>
          </div>

          {/* Main Content */}
          <div className="space-y-8">
            {/* What Are Cookies */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-blue-500/20 rounded-xl">
                  <span className="text-blue-400 text-2xl">ℹ️</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">What Are Cookies?</h2>
                  <p className="text-gray-300 leading-relaxed">
                    Cookies are small text files that are placed on your device when you visit our website. They help us provide you with a better experience by remembering your preferences, analyzing site traffic, and improving our services.
                  </p>
                </div>
              </div>
            </div>

            {/* Types of Cookies */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-green-500/20 rounded-xl">
                  <span className="text-green-400 text-2xl">🔍</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Types of Cookies We Use</h2>
                </div>
              </div>
              
              <div className="space-y-6 ml-4">
                <div>
                  <h3 className="text-xl font-semibold text-white mb-2 flex items-center gap-2">
                    <span className="text-green-400">✓</span> Essential Cookies
                  </h3>
                  <p className="text-gray-300 ml-8">
                    Required for the website to function properly. These cannot be disabled and include authentication, security, and session management.
                  </p>
                  <div className="ml-8 mt-2 text-sm text-gray-400">
                    Examples: Login status, preferences, security tokens
                  </div>
                </div>

                <div>
                  <h3 className="text-xl font-semibold text-white mb-2 flex items-center gap-2">
                    <span className="text-blue-400">📊</span> Analytics Cookies
                  </h3>
                  <p className="text-gray-300 ml-8">
                    Help us understand how visitors use our site, which pages are most popular, and how we can improve the user experience.
                  </p>
                  <div className="ml-8 mt-2 text-sm text-gray-400">
                    Examples: Google Analytics, page views, session duration
                  </div>
                </div>

                <div>
                  <h3 className="text-xl font-semibold text-white mb-2 flex items-center gap-2">
                    <span className="text-purple-400">⚙️</span> Functional Cookies
                  </h3>
                  <p className="text-gray-300 ml-8">
                    Remember your preferences and settings to provide enhanced, personalized features.
                  </p>
                  <div className="ml-8 mt-2 text-sm text-gray-400">
                    Examples: Language preference, video player settings, theme choice
                  </div>
                </div>

                <div>
                  <h3 className="text-xl font-semibold text-white mb-2 flex items-center gap-2">
                    <span className="text-yellow-400">🎯</span> Marketing Cookies
                  </h3>
                  <p className="text-gray-300 ml-8">
                    Used to deliver relevant advertisements and track campaign effectiveness. These require your consent.
                  </p>
                  <div className="ml-8 mt-2 text-sm text-gray-400">
                    Examples: Affiliate tracking, ad personalization
                  </div>
                </div>
              </div>
            </div>

            {/* Third-Party Cookies */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-orange-500/20 rounded-xl">
                  <span className="text-orange-400 text-2xl">🔗</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Third-Party Cookies</h2>
                  <p className="text-gray-300 leading-relaxed mb-4">
                    We use services from trusted third parties that may set their own cookies:
                  </p>
                  <ul className="space-y-2 text-gray-300">
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span><strong>Google Analytics</strong> - Website traffic and user behavior analysis</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span><strong>Video Players</strong> - Embedded players (VidZee, VidKing, etc.) may use cookies</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span><strong>Affiliate Services</strong> - Track referrals and conversions (PureVPN, etc.)</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Managing Cookies */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-purple-500/20 rounded-xl">
                  <span className="text-purple-400 text-2xl">⚙️</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Managing Your Cookie Preferences</h2>
                  <p className="text-gray-300 leading-relaxed mb-4">
                    You have full control over cookies on our site:
                  </p>
                  
                  <div className="space-y-4">
                    <div className="bg-dark/50 border border-white/5 rounded-xl p-4">
                      <h3 className="text-lg font-semibold text-white mb-2">1. Browser Settings</h3>
                      <p className="text-gray-300 text-sm">
                        Most browsers allow you to control cookies through their settings. You can block all cookies, accept only first-party cookies, or delete cookies after browsing.
                      </p>
                    </div>

                    <div className="bg-dark/50 border border-white/5 rounded-xl p-4">
                      <h3 className="text-lg font-semibold text-white mb-2">2. Our Cookie Banner</h3>
                      <p className="text-gray-300 text-sm">
                        When you first visit our site, you'll see a cookie consent banner where you can choose which types of cookies to accept or reject.
                      </p>
                    </div>

                    <div className="bg-dark/50 border border-white/5 rounded-xl p-4">
                      <h3 className="text-lg font-semibold text-white mb-2">3. Update Preferences</h3>
                      <p className="text-gray-300 text-sm">
                        You can update your cookie preferences at any time by clearing your browser cookies and revisiting our site.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Local Storage */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-cyan-500/20 rounded-xl">
                  <span className="text-cyan-400 text-2xl">💾</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Local Storage & Session Storage</h2>
                  <p className="text-gray-300 leading-relaxed mb-4">
                    In addition to cookies, we use browser local storage and session storage for:
                  </p>
                  <ul className="space-y-2 text-gray-300">
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span><strong>Continue Watching</strong> - Track your watch progress without requiring an account</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span><strong>User Preferences</strong> - Remember your preferred video source and quality settings</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span><strong>Search History</strong> - Improve search suggestions based on your activity</span>
                    </li>
                  </ul>
                  <p className="text-gray-400 text-sm mt-4">
                    Note: Local storage data stays on your device and is not transmitted to our servers.
                  </p>
                </div>
              </div>
            </div>

            {/* Cookie Lifespan */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-pink-500/20 rounded-xl">
                  <span className="text-pink-400 text-2xl">⏱️</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Cookie Lifespan</h2>
                  <div className="space-y-3 text-gray-300">
                    <div>
                      <strong className="text-white">Session Cookies:</strong> Deleted when you close your browser
                    </div>
                    <div>
                      <strong className="text-white">Persistent Cookies:</strong> Remain until expiration (typically 1-12 months) or manual deletion
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Your Rights */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-red-500/20 rounded-xl">
                  <span className="text-red-400 text-2xl">⚖️</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Your Rights</h2>
                  <p className="text-gray-300 leading-relaxed mb-4">
                    Under privacy regulations (GDPR, CCPA, etc.), you have the right to:
                  </p>
                  <ul className="space-y-2 text-gray-300">
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-1">✓</span>
                      <span>Know what cookies we use and why</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-1">✓</span>
                      <span>Accept or reject non-essential cookies</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-1">✓</span>
                      <span>Withdraw consent at any time</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-1">✓</span>
                      <span>Request deletion of your data</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Contact */}
            <div className="bg-gradient-to-r from-primary/20 to-secondary/20 border border-white/10 rounded-2xl p-8">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-4">Questions About Cookies?</h2>
                <p className="text-gray-300 mb-6">
                  If you have any questions about our use of cookies, please contact us.
                </p>
                <a
                  href="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl font-semibold transition-colors"
                >
                  <span>📧</span>
                  Contact Us
                </a>
              </div>
            </div>

            {/* Related Links */}
            <div className="bg-dark-secondary/30 border border-white/5 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Related Pages</h3>
              <div className="flex flex-wrap gap-3">
                <a href="/privacy" className="text-primary hover:text-primary-dark transition-colors">Privacy Policy</a>
                <span className="text-gray-600">•</span>
                <a href="/terms" className="text-primary hover:text-primary-dark transition-colors">Terms of Service</a>
                <span className="text-gray-600">•</span>
                <a href="/dmca" className="text-primary hover:text-primary-dark transition-colors">DMCA Policy</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CookiePolicyPage;




















