/**
 * Affiliate Service
 * Manages VPN and streaming platform affiliate links and monetization
 */

interface AffiliateOffer {
  id: string;
  name: string;
  type: 'vpn' | 'streaming' | 'merchandise';
  description: string;
  image: string;
  url: string;
  discount?: string;
  features: string[];
  rating: number;
  price: string;
  originalPrice?: string;
  isRecommended: boolean;
  trackingId: string;
}

interface AffiliateConfig {
  enabled: boolean;
  showVpnOffers: boolean;
  showStreamingOffers: boolean;
  showMerchandise: boolean;
  userRegion: string;
  preferredCurrency: string;
}

class AffiliateService {
  private readonly STORAGE_KEY = 'monstermunchers_affiliate_config';
  private readonly DEFAULT_CONFIG: AffiliateConfig = {
    enabled: true,
    showVpnOffers: true,
    showStreamingOffers: true,
    showMerchandise: false,
    userRegion: 'US',
    preferredCurrency: 'USD'
  };

  private config: AffiliateConfig = this.DEFAULT_CONFIG;

  constructor() {
    this.loadConfig();
  }

  /**
   * Get VPN affiliate offers
   */
  getVpnOffers(): AffiliateOffer[] {
    return [
      {
        id: 'purevpn',
        name: 'PureVPN',
        type: 'vpn',
        description: 'Premium VPN with 6500+ servers in 78+ countries. Perfect for streaming and privacy.',
        image: '/affiliates/purevpn.png',
        url: 'https://www.purevpn.com/order-now.php?aff=49387051',
        discount: '81% OFF',
        features: [
          '6500+ servers in 78+ countries',
          'No-logs policy',
          'Kill switch',
          '10 simultaneous connections',
          '31-day money-back guarantee',
          'Streaming optimized servers'
        ],
        rating: 4.6,
        price: '$1.99/month',
        originalPrice: '$10.95/month',
        isRecommended: true,
        trackingId: 'purevpn_mm_001'
      },
      {
        id: 'purevpn-streaming',
        name: 'PureVPN (Streaming)',
        type: 'vpn',
        description: 'Optimized for streaming with dedicated servers for Netflix, Disney+, and more.',
        image: '/affiliates/purevpn-streaming.png',
        url: 'https://www.purevpn.com/unblock-streaming?aff=49387051',
        discount: '81% OFF',
        features: [
          'Dedicated streaming servers',
          'Unblock Netflix, Disney+, Hulu',
          'No buffering or lag',
          '10 simultaneous connections',
          '31-day money-back guarantee',
          'Optimized for HD streaming'
        ],
        rating: 4.7,
        price: '$1.99/month',
        originalPrice: '$10.95/month',
        isRecommended: true,
        trackingId: 'purevpn_streaming_mm_001'
      },
      {
        id: 'purevpn-trial',
        name: 'PureVPN (Trial)',
        type: 'vpn',
        description: 'Try PureVPN risk-free with $0.99 7-day trial, then continue with 2-year plan.',
        image: '/affiliates/purevpn-trial.png',
        url: 'https://www.purevpn.com/trial-special?aff=49387051',
        discount: 'TRIAL OFFER',
        features: [
          '$0.99 for 7 days trial',
          'Then $1.99/month for 2 years',
          '6500+ servers worldwide',
          '10 simultaneous connections',
          '31-day money-back guarantee',
          'Perfect for testing'
        ],
        rating: 4.5,
        price: '$0.99 trial',
        originalPrice: '$10.95/month',
        isRecommended: true,
        trackingId: 'purevpn_trial_mm_001'
      },
      {
        id: 'nordvpn',
        name: 'NordVPN',
        type: 'vpn',
        description: 'Premium VPN with 5000+ servers in 60+ countries. Great alternative option.',
        image: '/affiliates/nordvpn.png',
        url: 'https://nordvpn.com/?ref=monstermunchers&utm_source=monstermunchers&utm_medium=affiliate',
        discount: '68% OFF',
        features: [
          '5000+ servers worldwide',
          'No-logs policy',
          'Kill switch',
          '6 simultaneous connections',
          '30-day money-back guarantee'
        ],
        rating: 4.8,
        price: '$3.49/month',
        originalPrice: '$11.95/month',
        isRecommended: false,
        trackingId: 'nordvpn_mm_001'
      }
    ];
  }

  /**
   * Get streaming platform affiliate offers
   */
  getStreamingOffers(): AffiliateOffer[] {
    return [
      {
        id: 'amazon-prime',
        name: 'Amazon Prime Video',
        type: 'streaming',
        description: 'Watch thousands of movies and TV shows with Prime Video.',
        image: '/affiliates/amazon-prime.png',
        url: 'https://amazon.com/prime?ref=monstermunchers&utm_source=monstermunchers&utm_medium=affiliate',
        features: [
          'Thousands of movies and shows',
          'Original content',
          '4K Ultra HD',
          'Mobile downloads',
          '30-day free trial'
        ],
        rating: 4.5,
        price: '$14.99/month',
        isRecommended: true,
        trackingId: 'amazon_prime_mm_001'
      },
      {
        id: 'netflix',
        name: 'Netflix',
        type: 'streaming',
        description: 'The world\'s leading streaming entertainment service.',
        image: '/affiliates/netflix.png',
        url: 'https://netflix.com/?ref=monstermunchers&utm_source=monstermunchers&utm_medium=affiliate',
        features: [
          'Original series and movies',
          'Multiple profiles',
          '4K Ultra HD',
          'Mobile downloads',
          'No ads'
        ],
        rating: 4.6,
        price: '$15.49/month',
        isRecommended: true,
        trackingId: 'netflix_mm_001'
      },
      {
        id: 'disney-plus',
        name: 'Disney+',
        type: 'streaming',
        description: 'Disney, Pixar, Marvel, Star Wars, and National Geographic content.',
        image: '/affiliates/disney-plus.png',
        url: 'https://disneyplus.com/?ref=monstermunchers&utm_source=monstermunchers&utm_medium=affiliate',
        features: [
          'Disney, Marvel, Star Wars content',
          '4K Ultra HD',
          'Mobile downloads',
          'Multiple profiles',
          'No ads'
        ],
        rating: 4.4,
        price: '$7.99/month',
        isRecommended: false,
        trackingId: 'disney_plus_mm_001'
      }
    ];
  }

  /**
   * Get merchandise affiliate offers
   */
  getMerchandiseOffers(): AffiliateOffer[] {
    return [
      {
        id: 'amazon-movies',
        name: 'Amazon Movies & TV',
        type: 'merchandise',
        description: 'Buy or rent movies and TV shows on Amazon.',
        image: '/affiliates/amazon-movies.png',
        url: 'https://amazon.com/movies-tv?ref=monstermunchers&utm_source=monstermunchers&utm_medium=affiliate',
        features: [
          'Buy or rent movies',
          '4K Ultra HD available',
          'Instant streaming',
          'Mobile downloads',
          'Prime shipping on physical media'
        ],
        rating: 4.3,
        price: 'Varies',
        isRecommended: true,
        trackingId: 'amazon_movies_mm_001'
      }
    ];
  }

  /**
   * Get context-specific PureVPN offers
   */
  getPureVpnOffers(context: 'streaming' | 'general' | 'trial' | 'netflix' | 'kodi' | 'crypto' = 'streaming'): AffiliateOffer[] {
    const baseOffer = {
      id: 'purevpn',
      name: 'PureVPN',
      type: 'vpn' as const,
      discount: '81% OFF',
      rating: 4.6,
      price: '$1.99/month',
      originalPrice: '$10.95/month',
      isRecommended: true,
      trackingId: 'purevpn_mm_001'
    };

    switch (context) {
      case 'streaming':
        return [{
          ...baseOffer,
          id: 'purevpn-streaming',
          name: 'PureVPN (Streaming)',
          description: 'Optimized for streaming with dedicated servers for Netflix, Disney+, and more.',
          image: '/affiliates/purevpn-streaming.png',
          url: 'https://www.purevpn.com/order-now.php?aff=49387051',
          features: [
            'Dedicated streaming servers',
            'Unblock Netflix, Disney+, Hulu',
            'No buffering or lag',
            '10 simultaneous connections',
            '31-day money-back guarantee',
            'Optimized for HD streaming'
          ],
          rating: 4.7
        }];

      case 'netflix':
        return [{
          ...baseOffer,
          id: 'purevpn-netflix',
          name: 'PureVPN (Netflix)',
          description: 'Specifically optimized to access US Netflix and other streaming platforms.',
          image: '/affiliates/purevpn-netflix.png',
          url: 'https://www.purevpn.com/order-now.php?aff=49387051',
          features: [
            'Access US Netflix library',
            'Unblock geo-restricted content',
            'Fast streaming servers',
            '10 simultaneous connections',
            '31-day money-back guarantee',
            'Works with all streaming platforms'
          ],
          rating: 4.8
        }];

      case 'trial':
        return [{
          ...baseOffer,
          id: 'purevpn-trial',
          name: 'PureVPN (Trial)',
          description: 'Try PureVPN risk-free with $0.99 7-day trial, then continue with 2-year plan.',
          image: '/affiliates/purevpn-trial.png',
          url: 'https://www.purevpn.com/order-now.php?aff=49387051',
          discount: 'TRIAL OFFER',
          price: '$0.99 trial',
          features: [
            '$0.99 for 7 days trial',
            'Then $1.99/month for 2 years',
            '6500+ servers worldwide',
            '10 simultaneous connections',
            '31-day money-back guarantee',
            'Perfect for testing'
          ],
          rating: 4.5
        }];

      case 'kodi':
        return [{
          ...baseOffer,
          id: 'purevpn-kodi',
          name: 'PureVPN (Kodi)',
          description: 'Best VPN for Kodi with optimized servers and streaming add-ons support.',
          image: '/affiliates/purevpn-kodi.png',
          url: 'https://www.purevpn.com/order-now.php?aff=49387051',
          features: [
            'Kodi-optimized servers',
            'Streaming add-ons support',
            'No buffering or lag',
            '10 simultaneous connections',
            '31-day money-back guarantee',
            'Perfect for Kodi users'
          ],
          rating: 4.6
        }];

      case 'crypto':
        return [{
          ...baseOffer,
          id: 'purevpn-crypto',
          name: 'PureVPN (Crypto)',
          description: 'Secure your crypto transactions and trading with military-grade encryption.',
          image: '/affiliates/purevpn-crypto.png',
          url: 'https://www.purevpn.com/order-now.php?aff=49387051',
          features: [
            'Military-grade encryption',
            'Secure crypto trading',
            'No-logs policy',
            '10 simultaneous connections',
            '31-day money-back guarantee',
            'Perfect for crypto users'
          ],
          rating: 4.7
        }];

      default:
        return [{
          ...baseOffer,
          description: 'Premium VPN with 6500+ servers in 78+ countries. Perfect for streaming and privacy.',
          image: '/affiliates/purevpn.png',
          url: 'https://www.purevpn.com/order-now.php?aff=49387051',
          features: [
            '6500+ servers in 78+ countries',
            'No-logs policy',
            'Kill switch',
            '10 simultaneous connections',
            '31-day money-back guarantee',
            'Streaming optimized servers'
          ]
        }];
    }
  }

  /**
   * Get recommended offers based on user preferences
   */
  getRecommendedOffers(limit: number = 3): AffiliateOffer[] {
    const offers: AffiliateOffer[] = [];

    if (this.config.showVpnOffers) {
      // Prioritize PureVPN offers
      offers.push(...this.getPureVpnOffers('streaming'));
      offers.push(...this.getPureVpnOffers('trial'));
    }

    if (this.config.showStreamingOffers) {
      offers.push(...this.getStreamingOffers().filter(o => o.isRecommended));
    }

    if (this.config.showMerchandise) {
      offers.push(...this.getMerchandiseOffers().filter(o => o.isRecommended));
    }

    return offers.slice(0, limit);
  }

  /**
   * Track affiliate click
   */
  trackClick(offerId: string, offerType: string, context: string = 'unknown') {
    if (!this.config.enabled) return;

    const trackingData = {
      offerId,
      offerType,
      context,
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
      referrer: document.referrer,
      url: window.location.href
    };

    // Send to analytics (you would implement this)
    if (process.env.NODE_ENV === 'development') {
      console.log('🎯 Affiliate click tracked:', trackingData);
    }

    // Store in localStorage for analytics
    try {
      const clicks = JSON.parse(localStorage.getItem('affiliate_clicks') || '[]');
      clicks.push(trackingData);
      localStorage.setItem('affiliate_clicks', JSON.stringify(clicks.slice(-100))); // Keep last 100 clicks
    } catch (error) {
      console.error('Failed to track affiliate click:', error);
    }
  }

  /**
   * Get affiliate configuration
   */
  getConfig(): AffiliateConfig {
    return { ...this.config };
  }

  /**
   * Update affiliate configuration
   */
  updateConfig(updates: Partial<AffiliateConfig>) {
    this.config = { ...this.config, ...updates };
    this.saveConfig();
  }

  /**
   * Load configuration from localStorage
   */
  private loadConfig() {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        this.config = { ...this.DEFAULT_CONFIG, ...JSON.parse(stored) };
      }
    } catch (error) {
      console.error('Failed to load affiliate config:', error);
    }
  }

  /**
   * Save configuration to localStorage
   */
  private saveConfig() {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.config));
    } catch (error) {
      console.error('Failed to save affiliate config:', error);
    }
  }

  /**
   * Get affiliate statistics
   */
  getStats(): {
    totalClicks: number;
    clicksByType: Record<string, number>;
    clicksByContext: Record<string, number>;
    topOffers: Array<{ offerId: string; clicks: number }>;
  } {
    try {
      const clicks = JSON.parse(localStorage.getItem('affiliate_clicks') || '[]');
      
      const clicksByType = clicks.reduce((acc: Record<string, number>, click: any) => {
        acc[click.offerType] = (acc[click.offerType] || 0) + 1;
        return acc;
      }, {});

      const clicksByContext = clicks.reduce((acc: Record<string, number>, click: any) => {
        acc[click.context] = (acc[click.context] || 0) + 1;
        return acc;
      }, {});

      const clicksByOffer = clicks.reduce((acc: Record<string, number>, click: any) => {
        acc[click.offerId] = (acc[click.offerId] || 0) + 1;
        return acc;
      }, {});

      const topOffers = Object.entries(clicksByOffer)
        .map(([offerId, clicks]) => ({ offerId, clicks: clicks as number }))
        .sort((a, b) => b.clicks - a.clicks)
        .slice(0, 5);

      return {
        totalClicks: clicks.length,
        clicksByType,
        clicksByContext,
        topOffers
      };
    } catch (error) {
      console.error('Failed to get affiliate stats:', error);
      return {
        totalClicks: 0,
        clicksByType: {},
        clicksByContext: {},
        topOffers: []
      };
    }
  }
}

// Export singleton instance
export const affiliateService = new AffiliateService();
export default affiliateService;
