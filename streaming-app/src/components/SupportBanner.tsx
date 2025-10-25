/**
 * Support Banner Component
 * Community-driven support message for MonsterMunchers
 */

import React from 'react';
import { Link } from 'react-router-dom';

interface SupportBannerProps {
  variant?: 'hero' | 'inline' | 'minimal';
  message?: string;
}

const SupportBanner: React.FC<SupportBannerProps> = ({ 
  variant = 'inline',
  message 
}) => {
  // * Hero variant - Large banner for homepage
  if (variant === 'hero') {
    return (
      <div className="bg-gradient-to-r from-pink-500/10 via-red-500/10 to-pink-500/10 border border-pink-500/20 rounded-2xl p-6 md:p-8 mb-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gradient-to-br from-pink-500 to-red-500 rounded-2xl flex items-center justify-center flex-shrink-0 animate-pulse">
              <span className="text-3xl">❤️</span>
            </div>
            <div className="text-center md:text-left">
              <h3 className="text-xl md:text-2xl font-bold text-white mb-2">
                Love MonsterMunchers?
              </h3>
              <p className="text-gray-300 text-sm md:text-base">
                {message || "Help us stay ad-light, fast, and community-powered! Your support keeps us building cool features for movie fans."}
              </p>
            </div>
          </div>
          <Link
            to="/donate"
            className="group relative px-8 py-4 bg-gradient-to-r from-pink-500 to-red-500 text-white font-bold rounded-xl hover:from-pink-600 hover:to-red-600 transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-pink-500/50 flex-shrink-0"
          >
            <span className="relative z-10 flex items-center gap-2">
              <span className="text-xl group-hover:scale-110 transition-transform">❤️</span>
              <span>Support Us</span>
            </span>
          </Link>
        </div>
      </div>
    );
  }

  // * Inline variant - For movie/series pages
  if (variant === 'inline') {
    return (
      <div className="bg-gradient-to-r from-pink-500/5 via-red-500/5 to-pink-500/5 border border-pink-500/20 rounded-xl p-4 my-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl animate-pulse">💖</span>
            <p className="text-gray-300 text-sm md:text-base">
              {message || "Enjoying this? Support MonsterMunchers so we can keep improving!"}
            </p>
          </div>
          <Link
            to="/donate"
            className="px-4 py-2 bg-gradient-to-r from-pink-500/80 to-red-500/80 hover:from-pink-500 hover:to-red-500 text-white font-semibold rounded-lg transition-all duration-300 text-sm whitespace-nowrap"
          >
            Support ❤️
          </Link>
        </div>
      </div>
    );
  }

  // * Minimal variant - For blog posts and footer
  return (
    <div className="text-center py-4">
      <p className="text-gray-400 text-sm mb-3">
        {message || "Enjoying this content? Support MonsterMunchers ❤️"}
      </p>
      <Link
        to="/donate"
        className="inline-flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-pink-500/20 to-red-500/20 hover:from-pink-500/30 hover:to-red-500/30 border border-pink-500/30 text-pink-300 font-medium rounded-lg transition-all duration-300"
      >
        <span className="animate-pulse">❤️</span>
        <span>Support Us</span>
      </Link>
    </div>
  );
};

export default SupportBanner;













