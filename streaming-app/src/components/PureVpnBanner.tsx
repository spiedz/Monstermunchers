/**
 * PureVPN Image Banner Component
 * High-quality affiliate banner for better conversion rates
 * Supports desktop (leaderboard) and mobile (rectangle) banners with rotation
 */

import React, { useState, useEffect } from 'react';
import { affiliateService } from '../services/affiliateService';
import { analyticsService } from '../services/analyticsService';

interface PureVpnBannerProps {
  variant?: 'leaderboard' | 'banner2'; // * Support for multiple banner types
  className?: string;
  showOnMobile?: boolean;
}

const PureVpnBanner: React.FC<PureVpnBannerProps> = ({ 
  variant = 'leaderboard',
  className = '',
  showOnMobile = true // * Changed default to true now that we have mobile banners
}) => {
  const [isMobile, setIsMobile] = useState(false);
  const [mobileVariantIndex, setMobileVariantIndex] = useState(0);

  // * Detect mobile on mount and window resize
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // * Rotate mobile banners every 10 seconds
  useEffect(() => {
    if (!isMobile) return;
    
    const interval = setInterval(() => {
      setMobileVariantIndex((prev) => (prev + 1) % mobileBanners.length);
    }, 10000); // 10 seconds rotation
    
    return () => clearInterval(interval);
  }, [isMobile]);

  const handleBannerClick = (url: string, bannerType: string) => {
    // * Track affiliate click
    affiliateService.trackClick(`purevpn-banner-${bannerType}`, 'vpn', variant);
    analyticsService.trackVpnClick(
      `purevpn-banner-${bannerType}`,
      'PureVPN Banner Ad',
      variant,
      url
    );
  };

  // * Desktop banner configurations
  const desktopBanners = {
    leaderboard: {
      url: 'https://www.purevpn.com/order-now.php?aff=49387051&a_bid=5db33662',
      imageUrl: 'https://affiliates.purevpn.com/accounts/default1/6hb82wqa2l/5db33662.png',
      alt: 'PureVPN - Premium VPN for Streaming',
      width: 980,
      height: 120,
      type: 'leaderboard'
    },
    banner2: {
      url: 'https://www.purevpn.com/order-now.php?aff=49387051&a_bid=5db33662',
      imageUrl: 'https://affiliates.purevpn.com/accounts/default1/6hb82wqa2l/5db33662.png',
      alt: 'PureVPN - Secure Your Streaming',
      width: 980,
      height: 120,
      type: 'leaderboard-2'
    }
  };

  // * Mobile banner configurations (rotating)
  const mobileBanners = [
    {
      url: 'https://www.purevpn.com/order-now.php?aff=49387051&a_bid=a72f437b',
      imageUrl: 'https://affiliates.purevpn.com/accounts/default1/6hb82wqa2l/a72f437b.png',
      alt: 'PureVPN - Stream Securely',
      width: 336,
      height: 280,
      type: 'mobile-336x280'
    },
    {
      url: 'https://www.purevpn.com/unblock-streaming?aff=49387051&a_bid=b4fc0419',
      imageUrl: 'https://affiliates.purevpn.com/accounts/default1/6hb82wqa2l/b4fc0419.png',
      alt: 'PureVPN - Unblock Streaming',
      width: 300,
      height: 250,
      type: 'mobile-300x250-1'
    },
    {
      url: 'https://www.purevpn.com/unblock-streaming?aff=49387051&a_bid=b4fc0419',
      imageUrl: 'https://affiliates.purevpn.com/accounts/default1/6hb82wqa2l/b4fc0419.png',
      alt: 'PureVPN - Unblock Content',
      width: 300,
      height: 250,
      type: 'mobile-300x250-2'
    }
  ];

  // * Select appropriate banner
  const banner = isMobile 
    ? mobileBanners[mobileVariantIndex] 
    : desktopBanners[variant];

  if (!showOnMobile && isMobile) {
    return null;
  }

  return (
    <div className={className}>
      <div className="relative group">
        {/* * Label for transparency */}
        <div className="text-xs text-gray-500 text-center mb-2 font-medium">
          Sponsored
        </div>
        
        {/* * Banner Link */}
        <a
          href={banner.url}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={() => handleBannerClick(banner.url, banner.type)}
          className="block mx-auto max-w-full overflow-hidden rounded-lg shadow-lg hover:shadow-2xl transition-all duration-300"
          style={{ maxWidth: `${banner.width}px` }}
        >
          <img
            src={banner.imageUrl}
            alt={banner.alt}
            width={banner.width}
            height={banner.height}
            className="w-full h-auto transition-transform duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
        </a>

        {/* * Rotation indicator for mobile */}
        {isMobile && mobileBanners.length > 1 && (
          <div className="flex justify-center gap-1 mt-2">
            {mobileBanners.map((_, index) => (
              <div
                key={index}
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  index === mobileVariantIndex
                    ? 'bg-primary w-4'
                    : 'bg-gray-600'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PureVpnBanner;

