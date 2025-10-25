/**
 * Netflix VPN Banner Component
 * Specialized banner for Netflix users with PureVPN
 */

import React, { useState } from 'react';
import { affiliateService } from '../services/affiliateService';

interface NetflixVpnBannerProps {
  showCloseButton?: boolean;
  onClose?: () => void;
  className?: string;
}

const NetflixVpnBanner: React.FC<NetflixVpnBannerProps> = ({ 
  showCloseButton = true,
  onClose,
  className = ''
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const netflixOffers = affiliateService.getPureVpnOffers('netflix');

  const handleClose = () => {
    setIsVisible(false);
    onClose?.();
  };

  const handleOfferClick = (offerId: string, offerType: string) => {
    affiliateService.trackClick(offerId, offerType, 'netflix_banner');
  };

  if (!isVisible || netflixOffers.length === 0) return null;

  return (
    <div className={`bg-gradient-to-r from-red-900/90 to-blue-900/90 border border-red-500/30 rounded-xl p-4 ${className}`}>
      {showCloseButton && (
        <button
          onClick={handleClose}
          className="absolute top-2 right-2 text-white/70 hover:text-white transition-colors"
          aria-label="Close banner"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}

      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center">
            <svg className="w-7 h-7 text-red-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M5.398 0v.006c3.028 8.556 5.37 15.175 8.348 23.596 2.57.057 13.599.049 13.599.049V0H5.398zM24 8.633v15.31h-3.406V8.633H24z"/>
            </svg>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-white font-bold text-lg mb-2 flex items-center gap-2">
            <span className="text-red-400">NETFLIX</span>
            <span className="text-white">+</span>
            <span className="text-blue-400">PureVPN</span>
          </h3>
          <p className="text-red-200 text-sm mb-4">
            🎬 Access the complete US Netflix library and unblock geo-restricted content from anywhere in the world.
          </p>

          <div className="space-y-3">
            {netflixOffers.map((offer) => (
              <a
                key={offer.id}
                href={offer.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleOfferClick(offer.id, offer.type)}
                className="block bg-white/10 hover:bg-white/20 rounded-lg p-4 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-white font-bold text-lg">{offer.name}</span>
                      <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full font-bold">
                        NETFLIX OPTIMIZED
                      </span>
                      <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full font-bold">
                        {offer.discount}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-green-300 font-bold text-lg">{offer.price}</span>
                      <span className="text-gray-400 line-through">{offer.originalPrice}</span>
                      <div className="flex items-center gap-1">
                        <span className="text-yellow-400">⭐</span>
                        <span className="text-yellow-400 font-medium">{offer.rating}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex-shrink-0 ml-3">
                    <div className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors group-hover:scale-105">
                      Get Netflix Access →
                    </div>
                  </div>
                </div>
              </a>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-white/10">
            <div className="grid grid-cols-2 gap-4 text-xs text-red-200">
              <div className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                <span>Access US Netflix</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                <span>No Buffering</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                <span>10 Devices</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                <span>31-Day Guarantee</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NetflixVpnBanner;

