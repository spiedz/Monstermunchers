import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const FloatingDonateButton: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    // Show button after user has scrolled down a bit (not immediately annoying)
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <Link
      to="/donate"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`fixed bottom-6 right-6 z-40 transition-all duration-500 ${
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0 pointer-events-none'
      }`}
      aria-label="Support MonsterMunchers"
    >
      <div className="group relative">
        {/* Main Button */}
        <div className="bg-gradient-to-r from-pink-500 via-red-500 to-pink-500 hover:from-pink-600 hover:via-red-600 hover:to-pink-600 text-white rounded-full shadow-lg hover:shadow-2xl transition-all duration-300 flex items-center gap-2 overflow-hidden">
          {/* Collapsed state - just heart icon */}
          <div className={`flex items-center justify-center transition-all duration-300 ${isHovered ? 'w-0 opacity-0' : 'w-14 h-14 opacity-100'}`}>
            <span className="text-2xl animate-pulse">❤️</span>
          </div>
          
          {/* Expanded state - heart + text */}
          <div className={`flex items-center gap-2 transition-all duration-300 ${isHovered ? 'px-5 py-3 opacity-100' : 'w-0 px-0 py-0 opacity-0'}`}>
            <span className="text-xl animate-pulse">❤️</span>
            <span className="font-semibold whitespace-nowrap">Support Us</span>
          </div>
        </div>

        {/* Glow effect */}
        <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-red-500 to-pink-500 rounded-full blur-xl opacity-50 group-hover:opacity-75 transition-opacity duration-300 -z-10"></div>
        
        {/* Pulse ring animation */}
        <div className="absolute inset-0 rounded-full border-2 border-pink-500 animate-ping opacity-20"></div>
      </div>
    </Link>
  );
};

export default FloatingDonateButton;















