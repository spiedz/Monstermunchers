/**
 * VPN Affiliate Banner Component
 * Displays VPN offers for secure streaming
 */

import React, { useState } from 'react';
import { affiliateService } from '../services/affiliateService';
import { analyticsService } from '../services/analyticsService';

interface VpnAffiliateBannerProps {
  context?: 'player' | 'sidebar' | 'footer' | 'modal' | 'trial' | 'netflix';
  showCloseButton?: boolean;
  onClose?: () => void;
}

const VpnAffiliateBanner: React.FC<VpnAffiliateBannerProps> = ({ 
  context = 'sidebar',
  showCloseButton = true,
  onClose 
}) => {
  const [isVisible, setIsVisible] = useState(true);
  
  // Get context-specific PureVPN offers
  const getContextSpecificOffers = () => {
    switch (context) {
      case 'player':
        return affiliateService.getPureVpnOffers('streaming');
      case 'sidebar':
        return affiliateService.getPureVpnOffers('trial');
      case 'footer':
        return affiliateService.getPureVpnOffers('general');
      case 'modal':
        return affiliateService.getPureVpnOffers('netflix');
      default:
        return affiliateService.getPureVpnOffers('streaming');
    }
  };
  
  const vpnOffers = getContextSpecificOffers().slice(0, 2); // Show top 2 VPN offers

  const handleClose = () => {
    setIsVisible(false);
    onClose?.();
  };

  const handleOfferClick = (offerId: string, offerType: string) => {
    affiliateService.trackClick(offerId, offerType, context);
    
    // Track analytics
    const offer = vpnOffers.find(o => o.id === offerId);
    if (offer) {
      analyticsService.trackVpnClick(offerId, offer.name, context || 'general', offer.url);
    }
  };

  if (!isVisible || vpnOffers.length === 0) return null;

  const getBannerStyle = () => {
    switch (context) {
      case 'player':
        return 'bg-gradient-to-r from-blue-900/90 to-purple-900/90 border border-blue-500/30 rounded-lg p-4 mb-4';
      case 'sidebar':
        return 'bg-gradient-to-br from-blue-900/80 to-purple-900/80 border border-blue-500/20 rounded-xl p-4 mb-6';
      case 'footer':
        return 'bg-gradient-to-r from-gray-800/90 to-blue-900/90 border border-gray-600/30 rounded-lg p-4';
      case 'modal':
        return 'bg-gradient-to-br from-blue-900 to-purple-900 border border-blue-400/50 rounded-xl p-6';
      default:
        return 'bg-gradient-to-r from-blue-900/90 to-purple-900/90 border border-blue-500/30 rounded-lg p-4';
    }
  };

  return (
    <div className={`${getBannerStyle()} relative`}>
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
          <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center">
            <svg className="w-6 h-6 text-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-white font-semibold text-sm mb-1">
            🛡️ PureVPN - Secure Streaming Made Easy
          </h3>
          <p className="text-blue-200 text-xs mb-3">
            {context === 'player' ? 'Stream securely with PureVPN\'s dedicated streaming servers. No buffering, no geo-restrictions.' :
             context === 'trial' ? 'Try PureVPN risk-free with our $0.99 trial offer. Perfect for testing before committing.' :
             context === 'netflix' ? 'Access US Netflix and unblock geo-restricted content with PureVPN\'s optimized servers.' :
             'Protect your privacy while streaming with PureVPN\'s 6500+ servers worldwide.'}
          </p>

          <div className="space-y-2">
            {vpnOffers.map((offer) => (
              <a
                key={offer.id}
                href={offer.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleOfferClick(offer.id, offer.type)}
                className="block bg-white/10 hover:bg-white/20 rounded-lg p-3 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-white font-medium text-sm">{offer.name}</span>
                      {offer.isRecommended && (
                        <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">
                          Recommended
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-green-300 font-semibold">{offer.price}</span>
                      {offer.originalPrice && (
                        <span className="text-gray-400 line-through">{offer.originalPrice}</span>
                      )}
                      {offer.discount && (
                        <span className="bg-red-500 text-white px-1.5 py-0.5 rounded text-xs">
                          {offer.discount}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex-shrink-0 ml-2">
                    <svg className="w-4 h-4 text-white/70 group-hover:text-white transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </div>
                </div>
              </a>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t border-white/10">
            <p className="text-blue-200 text-xs">
              💡 <strong>Why PureVPN?</strong> {context === 'player' ? 'Dedicated streaming servers, no buffering, unblock all platforms.' :
              context === 'sidebar' ? 'Try risk-free with $0.99 trial, then $1.99/month for 2 years.' :
              context === 'netflix' ? 'Specifically optimized for Netflix and streaming platforms.' :
              '6500+ servers, 10 connections, 31-day money-back guarantee.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VpnAffiliateBanner;
