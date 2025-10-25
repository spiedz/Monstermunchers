import React from 'react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gradient-to-t from-dark-secondary to-dark border-t border-white/10 mt-16">
      <div className="container mx-auto px-4 py-12" style={{ contain: 'layout' }}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Section */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <div className="relative w-10 h-10 flex-shrink-0">
                <img
                  src="/logo512.webp"
                  alt="MonsterMunchers Logo"
                  className="absolute inset-0 w-10 h-10 rounded-lg object-cover"
                  loading="eager"
                  style={{ backgroundColor: '#1f2937' }}
                  onLoad={(e) => {
                    console.log('✅ Footer logo loaded successfully');
                  }}
                  onError={(e) => {
                    console.error('❌ Footer logo failed to load from /logo512.webp');
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const fallback = target.nextElementSibling as HTMLElement;
                    if (fallback) fallback.style.display = 'flex';
                  }}
                />
                {/* Fallback logo - always rendered but hidden behind main image */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center">
                  <span className="text-white font-bold text-xl">M</span>
                </div>
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">MonsterMunchers</h3>
                <p className="text-sm text-gray-400">Stream Everything</p>
              </div>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed mb-4">
              Your ultimate destination for movies, TV series, and entertainment. 
              Discover, stream, and enjoy the best content with our AI-powered recommendations.
            </p>
            <div className="flex gap-3">
              <a 
                href="https://discord.com/invite/E8FBMQgpZ8"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 bg-white/10 hover:bg-[#5865F2]/20 rounded-lg flex items-center justify-center transition-all duration-300 group"
                aria-label="Join our Discord Community"
              >
                <svg className="w-5 h-5 text-gray-400 group-hover:text-[#5865F2] transition-colors" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold text-lg mb-4">Quick Links</h4>
            <ul className="space-y-3">
              <li>
                <Link 
                  to="/" 
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  Home
                </Link>
              </li>
              <li>
                <Link 
                  to="/films" 
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  Movies
                </Link>
              </li>
              <li>
                <Link 
                  to="/series" 
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  TV Series
                </Link>
              </li>
              <li>
                <Link 
                  to="/anime" 
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  Anime
                </Link>
              </li>
              <li>
                <Link
                  to="/ai-chatbot"
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  AI Assistant
                </Link>
              </li>
            </ul>
          </div>

          {/* Support Section */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-lg">Support</h3>
            <ul className="space-y-3">
              <li>
                <Link 
                  to="/contact"
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  Contact Us
                </Link>
              </li>
              <li>
                <Link 
                  to="/help"
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  Help & FAQ
                </Link>
              </li>
              <li>
                <a
                  href="https://discord.com/invite/E8FBMQgpZ8"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  Discord Community
                </a>
              </li>
              <li>
                <Link 
                  to="/donate"
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  ❤️ Support Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Features */}
          <div>
            <h4 className="text-white font-semibold text-lg mb-4">Features</h4>
            <ul className="space-y-3">
              <li className="text-gray-400 text-sm flex items-center gap-2">
                <span className="w-1 h-1 bg-primary rounded-full"></span>
                AI Recommendations
              </li>
              <li className="text-gray-400 text-sm flex items-center gap-2">
                <span className="w-1 h-1 bg-primary rounded-full"></span>
                Multi-Source Streaming
              </li>
              <li className="text-gray-400 text-sm flex items-center gap-2">
                <span className="w-1 h-1 bg-primary rounded-full"></span>
                Watch Progress Tracking
              </li>
              <li className="text-gray-400 text-sm flex items-center gap-2">
                <span className="w-1 h-1 bg-primary rounded-full"></span>
                Mobile Optimized
              </li>
              <li className="text-gray-400 text-sm flex items-center gap-2">
                <span className="w-1 h-1 bg-primary rounded-full"></span>
                HD & 4K Quality
              </li>
            </ul>
          </div>

          {/* Legal & Info */}
          <div>
            <h4 className="text-white font-semibold text-lg mb-4">Legal</h4>
            <ul className="space-y-3">
              <li>
                <button 
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  Help Center
                </button>
              </li>
              <li>
                <Link 
                  to="/dmca" 
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  DMCA Policy
                </Link>
              </li>
              <li>
                <Link 
                  to="/privacy" 
                  className="text-gray-400 hover:text-primary transition-colors text-sm flex items-center gap-2 group"
                >
                  <span className="w-1 h-1 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></span>
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="border-t border-white/10 mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-gray-400 text-sm">
              © {currentYear} MonsterMunchers. All rights reserved.
            </div>
            <div className="flex items-center gap-6 text-sm text-gray-400">
              <span className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                All systems operational
              </span>
              <span>Made with ❤️ for movie lovers</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
