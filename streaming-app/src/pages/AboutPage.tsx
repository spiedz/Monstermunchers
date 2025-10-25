import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';

const AboutPage: React.FC = () => {
  return (
    <>
      <SEO
        title="About MonsterMunchers - Free Streaming Platform"
        description="Learn about MonsterMunchers, your ultimate destination for streaming movies, TV series, and anime. Discover our mission, features, and how we make entertainment accessible."
        keywords="about monstermunchers, streaming platform, free movies, about us, mission"
      />

      <div className="min-h-screen py-12 px-4">
        <div className="container mx-auto max-w-6xl">
          {/* Hero Section */}
          <div className="text-center mb-16">
            <div className="flex justify-center mb-6">
              <img
                src="/logo512.webp"
                alt="MonsterMunchers Logo"
                className="w-24 h-24 animate-pulse block"
                loading="eager"
                onLoad={(e) => {
                  console.log('✅ About page logo loaded successfully');
                }}
                onError={(e) => {
                  console.error('❌ About page logo failed to load from /logo512.webp');
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                }}
              />
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
              Welcome to{' '}
              <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
                MonsterMunchers
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto">
              Your ultimate destination for streaming movies, TV series, and anime - completely free!
            </p>
          </div>

          {/* Mission Statement */}
          <div className="bg-gradient-to-br from-primary/10 to-secondary/10 rounded-2xl p-8 md:p-12 border border-primary/20 mb-12">
            <h2 className="text-3xl font-bold text-white mb-6 text-center">Our Mission</h2>
            <p className="text-lg text-gray-300 text-center max-w-3xl mx-auto leading-relaxed">
              We believe entertainment should be accessible to everyone. MonsterMunchers aggregates content from 
              multiple streaming sources, bringing you the best movies, TV shows, and anime in one convenient platform - 
              no subscription required.
            </p>
          </div>

          {/* What We Offer */}
          <div className="mb-16">
            <h2 className="text-3xl font-bold text-white mb-8 text-center">What We Offer</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Feature 1 */}
              <div className="bg-dark-secondary rounded-xl p-6 border border-white/10 hover:border-primary/30 transition-all duration-300 group">
                <div className="w-14 h-14 bg-primary/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">Massive Library</h3>
                <p className="text-gray-400">
                  Access thousands of movies, TV series, and anime titles from various genres and eras.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="bg-dark-secondary rounded-xl p-6 border border-white/10 hover:border-secondary/30 transition-all duration-300 group">
                <div className="w-14 h-14 bg-secondary/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">Multiple Sources</h3>
                <p className="text-gray-400">
                  We aggregate content from multiple streaming platforms, so if one source is down, you have alternatives.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="bg-dark-secondary rounded-xl p-6 border border-white/10 hover:border-accent/30 transition-all duration-300 group">
                <div className="w-14 h-14 bg-accent/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">Mobile Optimized</h3>
                <p className="text-gray-400">
                  Enjoy seamless streaming on any device - desktop, tablet, or smartphone.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="bg-dark-secondary rounded-xl p-6 border border-white/10 hover:border-primary/30 transition-all duration-300 group">
                <div className="w-14 h-14 bg-primary/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">AI Recommendations</h3>
                <p className="text-gray-400">
                  Get personalized content suggestions powered by AI based on your viewing preferences.
                </p>
              </div>

              {/* Feature 5 */}
              <div className="bg-dark-secondary rounded-xl p-6 border border-white/10 hover:border-secondary/30 transition-all duration-300 group">
                <div className="w-14 h-14 bg-secondary/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">Watch Progress</h3>
                <p className="text-gray-400">
                  Your watch history and progress are tracked locally, so you can pick up right where you left off.
                </p>
              </div>

              {/* Feature 6 */}
              <div className="bg-dark-secondary rounded-xl p-6 border border-white/10 hover:border-accent/30 transition-all duration-300 group">
                <div className="w-14 h-14 bg-accent/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <svg className="w-8 h-8 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">100% Free</h3>
                <p className="text-gray-400">
                  No subscription fees, no hidden costs. Enjoy unlimited streaming completely free.
                </p>
              </div>
            </div>
          </div>

          {/* How It Works */}
          <div className="mb-16 bg-dark-secondary rounded-2xl p-8 md:p-12 border border-white/10">
            <h2 className="text-3xl font-bold text-white mb-8 text-center">How It Works</h2>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-bold text-primary">1</span>
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">Browse & Search</h3>
                <p className="text-gray-400">
                  Explore our vast library or use the search to find exactly what you want to watch.
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-bold text-secondary">2</span>
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">Choose Source</h3>
                <p className="text-gray-400">
                  Select from multiple streaming sources. If one doesn't work, try another!
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl font-bold text-accent">3</span>
                </div>
                <h3 className="text-xl font-semibold text-white mb-3">Enjoy Streaming</h3>
                <p className="text-gray-400">
                  Watch in HD quality, track your progress, and enjoy unlimited entertainment!
                </p>
              </div>
            </div>
          </div>

          {/* Important Note */}
          <div className="mb-16 bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-8">
            <div className="flex items-start gap-4">
              <svg className="w-8 h-8 text-yellow-400 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <h3 className="text-xl font-semibold text-yellow-200 mb-3">Important Disclaimer</h3>
                <p className="text-yellow-100 mb-4">
                  MonsterMunchers is a content aggregation platform. We do not host, upload, or store any video content on our servers. 
                  All streaming links direct to third-party websites, and we are not responsible for their content or availability.
                </p>
                <p className="text-yellow-100">
                  We respect intellectual property rights and comply with DMCA. If you believe your copyright has been infringed, 
                  please refer to our{' '}
                  <Link to="/dmca" className="text-yellow-300 hover:underline font-semibold">
                    DMCA Policy
                  </Link>.
                </p>
              </div>
            </div>
          </div>

          {/* Community */}
          <div className="mb-16 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-2xl p-8 md:p-12 border border-primary/30">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-white mb-4">Join Our Community</h2>
              <p className="text-xl text-gray-300 mb-6 max-w-2xl mx-auto">
                Connect with fellow movie and TV enthusiasts, get updates on new features, and receive instant support.
              </p>
              <a
                href="https://discord.gg/E8FBMQgpZ8"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 bg-primary hover:bg-primary/80 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-300 transform hover:scale-105"
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                </svg>
                Join Our Discord
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="grid md:grid-cols-4 gap-4">
            <Link to="/films" className="bg-dark-secondary hover:bg-dark-tertiary border border-white/10 hover:border-primary/30 rounded-xl p-6 text-center transition-all duration-300 group">
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">🎬</div>
              <h3 className="text-white font-semibold">Browse Movies</h3>
            </Link>
            <Link to="/series" className="bg-dark-secondary hover:bg-dark-tertiary border border-white/10 hover:border-secondary/30 rounded-xl p-6 text-center transition-all duration-300 group">
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">📺</div>
              <h3 className="text-white font-semibold">TV Series</h3>
            </Link>
            <Link to="/anime" className="bg-dark-secondary hover:bg-dark-tertiary border border-white/10 hover:border-accent/30 rounded-xl p-6 text-center transition-all duration-300 group">
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">🎌</div>
              <h3 className="text-white font-semibold">Anime</h3>
            </Link>
            <Link to="/contact" className="bg-dark-secondary hover:bg-dark-tertiary border border-white/10 hover:border-primary/30 rounded-xl p-6 text-center transition-all duration-300 group">
              <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">📧</div>
              <h3 className="text-white font-semibold">Contact Us</h3>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default AboutPage;













