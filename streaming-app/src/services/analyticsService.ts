/**
 * Analytics Service
 * Comprehensive analytics tracking for reviews, user engagement, and conversions
 * Supports both local analytics and Google Analytics 4
 */

interface AnalyticsEvent {
  event: string;
  category: string;
  action: string;
  label?: string;
  value?: number;
  custom_parameters?: Record<string, any>;
  timestamp: number;
  session_id: string;
  user_id: string;
  page_url: string;
  user_agent: string;
}

export interface ReviewAnalytics {
  total_reviews: number;
  total_ratings: number;
  average_rating: number;
  review_engagement: {
    likes: number;
    dislikes: number;
    helpful_votes: number;
    total_interactions: number;
  };
  top_reviewed_movies: Array<{
    movie_id: string;
    movie_title: string;
    review_count: number;
    average_rating: number;
  }>;
  user_behavior: {
    review_writes: number;
    review_edits: number;
    review_deletes: number;
    rating_submissions: number;
    like_actions: number;
    dislike_actions: number;
    helpful_votes: number;
  };
  conversion_metrics: {
    vpn_clicks: number;
    vpn_conversions: number;
    streaming_source_changes: number;
    continue_watching_usage: number;
  };
}

export interface SessionData {
  session_id: string;
  start_time: number;
  end_time?: number;
  page_views: number;
  events: number;
  user_id: string;
  device_type: 'mobile' | 'desktop' | 'tablet';
  browser: string;
  os: string;
  referrer: string;
}

class AnalyticsService {
  private readonly STORAGE_KEY = 'monstermunchers_analytics';
  private readonly SESSION_KEY = 'monstermunchers_session';
  private readonly EVENTS_KEY = 'monstermunchers_events';
  private readonly MAX_EVENTS = 1000; // Keep last 1000 events
  
  private sessionData: SessionData | null = null;
  private isGA4Enabled = false;
  private ga4MeasurementId = '';

  constructor() {
    this.initializeSession();
    this.loadGA4Config();
    
    // Check if gtag is already loaded from index.html
    if ((window as any).gtag && (window as any).dataLayer) {
      this.isGA4Enabled = true;
      this.ga4MeasurementId = 'G-22CWC1DPZ5';
      if (process.env.NODE_ENV === 'development') {
        console.log('📊 Using existing Google Analytics from index.html');
      }
    }
  }

  /**
   * Initialize Google Analytics 4
   */
  initializeGA4(measurementId: string) {
    this.ga4MeasurementId = measurementId;
    this.isGA4Enabled = true;
    
    // Load GA4 script
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);

    // Initialize gtag
    (window as any).dataLayer = (window as any).dataLayer || [];
    function gtag(...args: any[]) {
      (window as any).dataLayer.push(args);
    }
    (window as any).gtag = gtag;

    gtag('js', new Date());
    gtag('config', measurementId, {
      page_title: document.title,
      page_location: window.location.href,
    });

    if (process.env.NODE_ENV === 'development') {
      console.log('📊 Google Analytics 4 initialized:', measurementId);
    }
  }

  /**
   * Track a custom event
   */
  trackEvent(
    event: string,
    category: string,
    action: string,
    label?: string,
    value?: number,
    customParameters?: Record<string, any>
  ) {
    const analyticsEvent: AnalyticsEvent = {
      event,
      category,
      action,
      label,
      value,
      custom_parameters: customParameters,
      timestamp: Date.now(),
      session_id: this.getSessionId(),
      user_id: this.getUserId(),
      page_url: window.location.href,
      user_agent: navigator.userAgent
    };

    // Store locally
    this.storeEvent(analyticsEvent);

    // Send to GA4 if enabled
    if (this.isGA4Enabled) {
      this.sendToGA4(analyticsEvent);
    }

    if (process.env.NODE_ENV === 'development') {
      console.log('📊 Event tracked:', analyticsEvent);
    }
  }

  /**
   * Track review-related events
   */
  trackReviewEvent(action: 'write' | 'edit' | 'delete' | 'like' | 'dislike' | 'helpful', reviewData?: any) {
    this.trackEvent(
      'review_interaction',
      'Reviews',
      action,
      reviewData?.movie_title || 'Unknown Movie',
      reviewData?.rating || 0,
      {
        movie_id: reviewData?.movie_id,
        review_id: reviewData?.review_id,
        rating: reviewData?.rating,
        review_length: reviewData?.content?.length || 0,
        is_verified: reviewData?.is_verified || false
      }
    );
  }

  /**
   * Track rating events
   */
  trackRatingEvent(movieId: string, movieTitle: string, rating: number, previousRating?: number) {
    this.trackEvent(
      'rating_submitted',
      'Ratings',
      'star_rating',
      movieTitle,
      rating,
      {
        movie_id: movieId,
        rating: rating,
        previous_rating: previousRating,
        rating_change: previousRating ? rating - previousRating : 0
      }
    );
  }

  /**
   * Track like/dislike events
   */
  trackLikeDislikeEvent(movieId: string, movieTitle: string, action: 'like' | 'dislike' | 'neutral', previousAction?: string) {
    this.trackEvent(
      'like_dislike',
      'Engagement',
      action,
      movieTitle,
      action === 'like' ? 1 : action === 'dislike' ? -1 : 0,
      {
        movie_id: movieId,
        action: action,
        previous_action: previousAction,
        is_toggle: previousAction !== undefined
      }
    );
  }

  /**
   * Track VPN affiliate clicks
   */
  trackVpnClick(offerId: string, offerName: string, context: string, url: string) {
    this.trackEvent(
      'vpn_click',
      'Affiliate',
      'vpn_click',
      offerName,
      1,
      {
        offer_id: offerId,
        offer_name: offerName,
        context: context,
        url: url,
        affiliate_type: 'vpn'
      }
    );
  }

  /**
   * Track streaming source changes
   */
  trackSourceChange(fromSource: string, toSource: string, movieId: string, movieTitle: string) {
    this.trackEvent(
      'source_change',
      'Streaming',
      'source_switch',
      movieTitle,
      1,
      {
        movie_id: movieId,
        from_source: fromSource,
        to_source: toSource,
        switch_reason: 'user_preference'
      }
    );
  }

  /**
   * Track continue watching usage
   */
  trackContinueWatching(movieId: string, movieTitle: string, progress: number, action: 'resume' | 'start' | 'complete') {
    this.trackEvent(
      'continue_watching',
      'Engagement',
      action,
      movieTitle,
      progress,
      {
        movie_id: movieId,
        progress_percentage: progress,
        action: action
      }
    );
  }

  /**
   * Track page views
   */
  trackPageView(pageName: string, pagePath: string, movieId?: string, movieTitle?: string) {
    this.trackEvent(
      'page_view',
      'Navigation',
      'page_view',
      pageName,
      1,
      {
        page_path: pagePath,
        movie_id: movieId,
        movie_title: movieTitle
      }
    );

    // Update session data
    if (this.sessionData) {
      this.sessionData.page_views++;
      this.sessionData.events++;
    }
  }

  /**
   * Track user engagement
   */
  trackEngagement(action: string, element: string, value?: any) {
    this.trackEvent(
      'user_engagement',
      'Engagement',
      action,
      element,
      value,
      {
        element: element,
        value: value,
        page: window.location.pathname
      }
    );
  }

  /**
   * Get review analytics
   */
  getReviewAnalytics(): ReviewAnalytics {
    const events = this.getAllEvents();
    const reviewEvents = events.filter(e => e.category === 'Reviews' || e.category === 'Ratings');
    
    const totalReviews = reviewEvents.filter(e => e.action === 'write').length;
    const totalRatings = reviewEvents.filter(e => e.event === 'rating_submitted').length;
    
    const ratings = reviewEvents
      .filter(e => e.event === 'rating_submitted')
      .map(e => e.value || 0);
    const averageRating = ratings.length > 0 ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length : 0;

    const likes = reviewEvents.filter(e => e.action === 'like').length;
    const dislikes = reviewEvents.filter(e => e.action === 'dislike').length;
    const helpfulVotes = reviewEvents.filter(e => e.action === 'helpful').length;

    // Get top reviewed movies
    const movieReviewCounts = reviewEvents
      .filter(e => e.action === 'write' && e.custom_parameters?.movie_id)
      .reduce((counts, e) => {
        const movieId = e.custom_parameters?.movie_id;
        if (movieId && !counts[movieId]) {
          counts[movieId] = { count: 0, totalRating: 0, ratingCount: 0 };
        }
        if (movieId) {
          counts[movieId].count++;
        }
        return counts;
      }, {} as Record<string, { count: number; totalRating: number; ratingCount: number }>);

    const topReviewedMovies = Object.entries(movieReviewCounts)
      .map(([movieId, data]) => ({
        movie_id: movieId,
        movie_title: 'Movie Title', // Would need to fetch from movie data
        review_count: data.count,
        average_rating: 0 // Would need to calculate from rating events
      }))
      .sort((a, b) => b.review_count - a.review_count)
      .slice(0, 10);

    return {
      total_reviews: totalReviews,
      total_ratings: totalRatings,
      average_rating: Math.round(averageRating * 10) / 10,
      review_engagement: {
        likes,
        dislikes,
        helpful_votes: helpfulVotes,
        total_interactions: likes + dislikes + helpfulVotes
      },
      top_reviewed_movies: topReviewedMovies,
      user_behavior: {
        review_writes: reviewEvents.filter(e => e.action === 'write').length,
        review_edits: reviewEvents.filter(e => e.action === 'edit').length,
        review_deletes: reviewEvents.filter(e => e.action === 'delete').length,
        rating_submissions: reviewEvents.filter(e => e.event === 'rating_submitted').length,
        like_actions: reviewEvents.filter(e => e.action === 'like').length,
        dislike_actions: reviewEvents.filter(e => e.action === 'dislike').length,
        helpful_votes: reviewEvents.filter(e => e.action === 'helpful').length
      },
      conversion_metrics: {
        vpn_clicks: events.filter(e => e.event === 'vpn_click').length,
        vpn_conversions: 0, // Would need conversion tracking
        streaming_source_changes: events.filter(e => e.event === 'source_change').length,
        continue_watching_usage: events.filter(e => e.event === 'continue_watching').length
      }
    };
  }

  /**
   * Get session analytics
   */
  getSessionAnalytics(): SessionData | null {
    return this.sessionData;
  }

  /**
   * Export analytics data
   */
  exportAnalytics(): {
    events: AnalyticsEvent[];
    session: SessionData | null;
    review_analytics: ReviewAnalytics;
  } {
    return {
      events: this.getAllEvents(),
      session: this.sessionData,
      review_analytics: this.getReviewAnalytics()
    };
  }

  /**
   * Clear analytics data
   */
  clearAnalytics() {
    localStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem(this.SESSION_KEY);
    localStorage.removeItem(this.EVENTS_KEY);
    this.sessionData = null;
  }

  // Private helper methods
  private initializeSession() {
    const existingSession = localStorage.getItem(this.SESSION_KEY);
    if (existingSession) {
      this.sessionData = JSON.parse(existingSession);
    } else {
      this.sessionData = {
        session_id: this.generateSessionId(),
        start_time: Date.now(),
        page_views: 0,
        events: 0,
        user_id: this.getUserId(),
        device_type: this.getDeviceType(),
        browser: this.getBrowser(),
        os: this.getOS(),
        referrer: document.referrer
      };
      this.saveSession();
    }
  }

  private loadGA4Config() {
    // In a real app, this would come from environment variables
    const ga4Id = process.env.REACT_APP_GA4_MEASUREMENT_ID;
    if (ga4Id) {
      this.initializeGA4(ga4Id);
    }
  }

  private storeEvent(event: AnalyticsEvent) {
    const events = this.getAllEvents();
    events.push(event);
    
    // Keep only the most recent events
    if (events.length > this.MAX_EVENTS) {
      events.splice(0, events.length - this.MAX_EVENTS);
    }
    
    localStorage.setItem(this.EVENTS_KEY, JSON.stringify(events));
  }

  private getAllEvents(): AnalyticsEvent[] {
    try {
      const stored = localStorage.getItem(this.EVENTS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load events:', error);
      return [];
    }
  }

  private saveSession() {
    if (this.sessionData) {
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(this.sessionData));
    }
  }

  private sendToGA4(event: AnalyticsEvent) {
    if (!this.isGA4Enabled || !(window as any).gtag) return;

    const gtag = (window as any).gtag;
    
    gtag('event', event.event, {
      event_category: event.category,
      event_label: event.label,
      value: event.value,
      custom_parameters: event.custom_parameters,
      page_title: document.title,
      page_location: window.location.href
    });
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getUserId(): string {
    return localStorage.getItem('monstermunchers_user_id') || `user_${Date.now()}`;
  }

  private getSessionId(): string {
    return this.sessionData?.session_id || this.generateSessionId();
  }

  private getDeviceType(): 'mobile' | 'desktop' | 'tablet' {
    const width = window.innerWidth;
    if (width < 768) return 'mobile';
    if (width < 1024) return 'tablet';
    return 'desktop';
  }

  private getBrowser(): string {
    const ua = navigator.userAgent;
    if (ua.includes('Chrome')) return 'Chrome';
    if (ua.includes('Firefox')) return 'Firefox';
    if (ua.includes('Safari')) return 'Safari';
    if (ua.includes('Edge')) return 'Edge';
    return 'Unknown';
  }

  private getOS(): string {
    const ua = navigator.userAgent;
    if (ua.includes('Windows')) return 'Windows';
    if (ua.includes('Mac')) return 'macOS';
    if (ua.includes('Linux')) return 'Linux';
    if (ua.includes('Android')) return 'Android';
    if (ua.includes('iOS')) return 'iOS';
    return 'Unknown';
  }
}

// Export singleton instance
export const analyticsService = new AnalyticsService();
export default analyticsService;
