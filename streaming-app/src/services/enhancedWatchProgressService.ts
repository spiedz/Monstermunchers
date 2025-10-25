/**
 * Enhanced Watch Progress Service
 * Advanced progress tracking with VidZee postMessage events and detailed analytics
 */

interface WatchProgress {
  movieId: string;
  movieTitle: string;
  type: 'movie' | 'tv';
  currentTime: number;
  duration: number;
  progress: number; // 0-100
  lastWatched: number;
  season?: number;
  episode?: number;
  episodeTitle?: string;
  source: string;
  quality: string;
  device: 'mobile' | 'desktop';
  userAgent: string;
  posterUrl?: string; // * Added poster image URL
  backdropUrl?: string; // * Added backdrop image URL
}

interface WatchSession {
  sessionId: string;
  startTime: number;
  endTime?: number;
  totalWatchTime: number;
  pauseCount: number;
  seekCount: number;
  qualityChanges: number;
  sourceChanges: number;
}

class EnhancedWatchProgressService {
  private readonly STORAGE_KEY = 'monstermunchers_watch_progress';
  private readonly SESSION_KEY = 'monstermunchers_watch_session';
  private readonly MAX_PROGRESS_ITEMS = 50;
  
  private currentSession: WatchSession | null = null;
  private progressUpdateInterval: NodeJS.Timeout | null = null;
  private isTracking = false;
  private sessionStartTime: number = 0; // * Track session start time
  private currentMovieId: string = ''; // * Track current movie/episode
  private baseWatchTime: number = 0; // * Previous watch time (before this session)

  /**
   * Start tracking watch progress for a movie/episode
   */
  startTracking(movieId: string, movieTitle: string, type: 'movie' | 'tv', source: string, season?: number, episode?: number, episodeTitle?: string, posterUrl?: string, backdropUrl?: string) {
    this.stopTracking(); // Stop any existing tracking
    
    this.sessionStartTime = Date.now(); // * Record session start
    this.currentMovieId = movieId; // * Track current movie
    
    // Load previous watch time (if resuming)
    const existingProgress = this.getProgress(movieId, season, episode);
    this.baseWatchTime = existingProgress ? existingProgress.currentTime : 0;
    
    this.currentSession = {
      sessionId: this.generateSessionId(),
      startTime: Date.now(),
      totalWatchTime: 0,
      pauseCount: 0,
      seekCount: 0,
      qualityChanges: 0,
      sourceChanges: 0
    };

    this.isTracking = true;
    
    // Start progress update interval (every 10 seconds)
    this.progressUpdateInterval = setInterval(() => {
      this.updateProgress(movieId, movieTitle, type, source, season, episode, episodeTitle, posterUrl, backdropUrl);
    }, 10000);

    // Listen for VidZee postMessage events
    this.setupVidZeeEventListeners();

    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 Enhanced watch tracking started for:', movieTitle);
    }
  }

  /**
   * Stop tracking and save final progress
   */
  stopTracking() {
    if (this.progressUpdateInterval) {
      clearInterval(this.progressUpdateInterval);
      this.progressUpdateInterval = null;
    }

    if (this.currentSession) {
      this.currentSession.endTime = Date.now();
      this.currentSession.totalWatchTime = this.currentSession.endTime - this.currentSession.startTime;
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🎬 Watch session ended:', this.currentSession);
      }
    }

    this.isTracking = false;
    this.currentSession = null;
  }

  /**
   * Update progress with current video state
   * Since we can't access iframe video time due to cross-origin restrictions,
   * we'll save watch activity instead of precise progress
   */
  private updateProgress(movieId: string, movieTitle: string, type: 'movie' | 'tv', source: string, season?: number, episode?: number, episodeTitle?: string, posterUrl?: string, backdropUrl?: string) {
    if (!this.isTracking) return;

    const now = Date.now();
    const estimatedDuration = type === 'tv' ? 2400 : 7200; // 40min for TV, 2hrs for movies (in seconds)
    
    // * Try to use ACTUAL video time from postMessage events (if available)
    const actualVideoTime = (this as any).actualVideoTime;
    const actualVideoDuration = (this as any).actualVideoDuration;
    
    let totalWatchTime: number;
    let duration: number;
    
    if (actualVideoTime !== undefined && actualVideoDuration > 0) {
      // ✅ Use actual video time from iframe postMessage
      totalWatchTime = actualVideoTime;
      duration = actualVideoDuration;
      
      if (process.env.NODE_ENV === 'development') {
        console.log('📺 Using ACTUAL video time:', totalWatchTime, 'of', duration);
      }
    } else {
      // ⏱️ Fallback: estimate based on session duration
      const sessionWatchTime = Math.floor((now - this.sessionStartTime) / 1000);
      totalWatchTime = Math.min(this.baseWatchTime + sessionWatchTime, estimatedDuration);
      duration = estimatedDuration;
      
      if (process.env.NODE_ENV === 'development') {
        console.log('📺 Using ESTIMATED time:', totalWatchTime, 'of', duration);
      }
    }
    
    // Calculate progress percentage (5% minimum to show in Continue Watching)
    let estimatedProgress = Math.max(5, Math.round((totalWatchTime / duration) * 100));
    
    // Cap at 90% (never show as "completed" unless explicitly marked)
    estimatedProgress = Math.min(estimatedProgress, 90);
    
    const progress: WatchProgress = {
      movieId,
      movieTitle,
      type,
      currentTime: totalWatchTime,
      duration: duration,
      progress: estimatedProgress,
      lastWatched: now,
      season,
      episode,
      episodeTitle,
      source,
      quality: this.getVideoQuality(),
      device: this.getDeviceType(),
      userAgent: navigator.userAgent,
      posterUrl,
      backdropUrl
    };

    this.saveProgress(progress);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`📺 Watch progress updated: ${movieTitle} - ${estimatedProgress}%`);
    }
  }

  /**
   * Setup postMessage event listeners for all video players
   * Supports: VidZee, VidKing, Mapple, VidLink
   */
  private setupVidZeeEventListeners() {
    const handleMessage = (event: MessageEvent) => {
      // Listen to messages from all supported video players
      const supportedOrigins = [
        'vidzee.wtf',       // VidZee
        'vidking.net',      // VidKing
        'mappletv.uk',      // Mapple
        'vidlink.pro'       // VidLink
      ];
      
      const isSupported = supportedOrigins.some(origin => event.origin.includes(origin));
      if (!isSupported) return;

      const message = event.data;
      if (typeof message !== 'object' || !message) return;

      // All players send events in this format: { type: "PLAYER_EVENT", data: { event, currentTime, duration, ... } }
      if (message.type === 'PLAYER_EVENT' && message.data) {
        const { event: eventType, currentTime, duration } = message.data;
        
        if (process.env.NODE_ENV === 'development') {
          console.log(`🎬 Player event from ${event.origin}:`, eventType, `${currentTime}s / ${duration}s`);
        }
        
        switch (eventType) {
          case 'timeupdate':
            this.handleTimeUpdate(currentTime, duration);
            break;
          case 'play':
            this.handlePlay();
            break;
          case 'pause':
            this.handlePause();
            break;
          case 'seeked':
            this.handleSeek(currentTime);
            break;
          case 'ended':
            this.handleEnded();
            break;
        }
      }
    };

    window.addEventListener('message', handleMessage);
    
    // Cleanup listener when tracking stops
    const cleanup = () => {
      window.removeEventListener('message', handleMessage);
    };
    
    // Store cleanup function for later use
    (this as any).cleanupMessageListener = cleanup;
  }

  /**
   * Handle VidZee timeupdate events
   * Use actual video time if available from postMessage
   */
  private handleTimeUpdate(currentTime: number, duration: number) {
    if (!this.isTracking || !this.currentSession) return;
    
    // Update session total watch time
    this.currentSession.totalWatchTime += 1000; // Approximate 1 second
    
    // Store the actual video time if provided (overrides session estimation)
    if (currentTime && duration) {
      (this as any).actualVideoTime = currentTime;
      (this as any).actualVideoDuration = duration;
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🎬 ACTUAL video time received:', { currentTime, duration, progress: Math.round((currentTime / duration) * 100) });
      }
    }
  }

  /**
   * Handle VidZee play events
   */
  private handlePlay() {
    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 Video played');
    }
  }

  /**
   * Handle VidZee pause events
   */
  private handlePause() {
    if (this.currentSession) {
      this.currentSession.pauseCount++;
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 Video paused');
    }
  }

  /**
   * Handle VidZee seek events
   */
  private handleSeek(currentTime: number) {
    if (this.currentSession) {
      this.currentSession.seekCount++;
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 Video seeked to:', currentTime);
    }
  }

  /**
   * Handle VidZee ended events
   */
  private handleEnded() {
    if (process.env.NODE_ENV === 'development') {
      console.log('🎬 Video ended');
    }
    
    this.stopTracking();
  }

  /**
   * Save progress to localStorage
   */
  private saveProgress(progress: WatchProgress) {
    try {
      const existingProgress = this.getAllProgress();
      
      // Update or add progress
      const updatedProgress = existingProgress.filter(p => p.movieId !== progress.movieId);
      updatedProgress.push(progress);
      
      // Keep only the most recent items
      const sortedProgress = updatedProgress
        .sort((a, b) => b.lastWatched - a.lastWatched)
        .slice(0, this.MAX_PROGRESS_ITEMS);
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(sortedProgress));
      
      if (process.env.NODE_ENV === 'development') {
        console.log('💾 Progress saved:', progress);
      }
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  }

  /**
   * Get all watch progress
   */
  getAllProgress(): WatchProgress[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to load progress:', error);
      return [];
    }
  }

  /**
   * Get progress for a specific movie/episode
   */
  getProgress(movieId: string, season?: number, episode?: number): WatchProgress | null {
    const allProgress = this.getAllProgress();
    
    return allProgress.find(p => 
      p.movieId === movieId && 
      (season === undefined || p.season === season) &&
      (episode === undefined || p.episode === episode)
    ) || null;
  }

  /**
   * Get continue watching items (recently watched)
   */
  getContinueWatching(limit: number = 10): WatchProgress[] {
    const allProgress = this.getAllProgress();
    
    return allProgress
      .filter(p => p.progress >= 5 && p.progress <= 90) // Only partially watched (include 5%, exclude completed)
      .sort((a, b) => b.lastWatched - a.lastWatched)
      .slice(0, limit);
  }

  /**
   * Clear progress for a specific movie/episode
   */
  clearProgress(movieId: string, season?: number, episode?: number) {
    const allProgress = this.getAllProgress();
    const filteredProgress = allProgress.filter(p => 
      !(p.movieId === movieId && 
        (season === undefined || p.season === season) &&
        (episode === undefined || p.episode === episode))
    );
    
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filteredProgress));
  }

  /**
   * Clear all progress
   */
  clearAllProgress() {
    localStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem(this.SESSION_KEY);
  }

  /**
   * Get watch statistics
   */
  getWatchStats(): {
    totalMovies: number;
    totalEpisodes: number;
    totalWatchTime: number;
    averageProgress: number;
    mostWatchedSource: string;
  } {
    const allProgress = this.getAllProgress();
    
    const totalMovies = allProgress.filter(p => p.type === 'movie').length;
    const totalEpisodes = allProgress.filter(p => p.type === 'tv').length;
    const totalWatchTime = allProgress.reduce((sum, p) => sum + p.currentTime, 0);
    const averageProgress = allProgress.length > 0 
      ? allProgress.reduce((sum, p) => sum + p.progress, 0) / allProgress.length 
      : 0;
    
    const sourceCounts = allProgress.reduce((counts, p) => {
      counts[p.source] = (counts[p.source] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);
    
    const mostWatchedSource = Object.entries(sourceCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'unknown';

    return {
      totalMovies,
      totalEpisodes,
      totalWatchTime,
      averageProgress: Math.round(averageProgress),
      mostWatchedSource
    };
  }

  // Helper methods
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Note: These methods are no longer used since we can't access cross-origin iframe video data
  // Progress is now estimated based on watch activity duration

  private getVideoQuality(): string {
    // This would be implemented to detect actual video quality
    return 'HD';
  }

  private getDeviceType(): 'mobile' | 'desktop' {
    return window.innerWidth < 768 ? 'mobile' : 'desktop';
  }
}

// Export singleton instance
export const enhancedWatchProgressService = new EnhancedWatchProgressService();
export default enhancedWatchProgressService;

