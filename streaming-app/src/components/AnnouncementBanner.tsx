import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface AnnouncementBannerProps {
  message?: string;
  type?: 'info' | 'warning' | 'error' | 'success';
  duration?: number; // Auto-dismiss after this many milliseconds (0 = no auto-dismiss)
  showClose?: boolean;
  className?: string;
}

/**
 * Announcement Banner Component
 * Displays important announcements at the top of the page
 */
export const AnnouncementBanner: React.FC<AnnouncementBannerProps> = ({
  message = "Our MonsterMunchers source servers are currently being upgraded. There may be some decrease in performance for the next 24 hours. We apologize for the inconvenience.",
  type = 'warning',
  duration = 0,
  showClose = true,
  className = ""
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (duration > 0 && isVisible) {
      const timer = setTimeout(() => {
        handleClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, isVisible]);

  const handleClose = () => {
    setIsAnimating(true);
    setTimeout(() => {
      setIsVisible(false);
    }, 300);
  };

  if (!isVisible) return null;

  const getBackgroundStyle = () => {
    switch (type) {
      case 'warning':
        return 'bg-gradient-to-r from-amber-500 to-orange-600';
      case 'error':
        return 'bg-gradient-to-r from-red-500 to-red-600';
      case 'success':
        return 'bg-gradient-to-r from-green-500 to-green-600';
      case 'info':
      default:
        return 'bg-gradient-to-r from-blue-500 to-blue-600';
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'warning':
        return '⚠️';
      case 'error':
        return '❌';
      case 'success':
        return '✅';
      case 'info':
      default:
        return 'ℹ️';
    }
  };

  return (
    <div
      className={`relative w-full transition-all duration-300 ease-in-out ${
        isAnimating ? 'opacity-0 transform -translate-y-full' : 'opacity-100 transform translate-y-0'
      } ${className}`}
    >
      <div className={`${getBackgroundStyle()} shadow-lg`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-3 sm:py-4">
            <div className="flex items-center space-x-3">
              <span className="text-xl sm:text-2xl animate-pulse">{getIcon()}</span>
              <div className="flex-1">
                <p className="text-white text-sm sm:text-base font-medium leading-relaxed">
                  {message}
                </p>
              </div>
            </div>
            {showClose && (
              <button
                onClick={handleClose}
                className="ml-4 flex-shrink-0 inline-flex items-center justify-center p-1.5 rounded-md text-white hover:bg-white/20 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-transparent"
                aria-label="Dismiss announcement"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Add subtle border bottom for visual separation */}
      <div className="h-1 bg-gradient-to-r from-transparent via-gray-200 to-transparent opacity-50" />
    </div>
  );
};

/**
 * Server Upgrade Banner - Pre-configured for your specific announcement
 */
export const ServerUpgradeBanner: React.FC<{ className?: string }> = ({ className }) => {
  return (
    <AnnouncementBanner
      message="Our MonsterMunchers source servers are currently being upgraded. There may be some decrease in performance for the next 24 hours. We apologize for the inconvenience."
      type="warning"
      duration={0}
      showClose={true}
      className={className}
    />
  );
};

export default AnnouncementBanner;