// Video preloading service for faster streaming
import { logger } from '../utils/logger';

interface PreloadedVideo {
  id: string;
  type: 'movie' | 'tv';
  title: string;
  streamingUrls: {
    vidking: string;  // Primary source - lightning fast HLS.js
    vidzee: string;   // Secondary source - high quality
    movies111: string;  // Tertiary source - reliable
    vidlink: string | null;  // Quaternary source - backup
    mapple: string;  // Quinary source - 4K quality
  };
  season?: number;
  episode?: number;
  preloadedAt: number;
  expiresAt: number;
}

interface PreloadCache {
  [key: string]: PreloadedVideo;
}

const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes
const MAX_CACHE_SIZE = 20; // Reduced maximum number of preloaded videos
const PRELOAD_DELAY = 5000; // Increased delay to 5 seconds
const PRELOAD_LIMIT_MOVIES = 5; // Limit popular movies to 5
const PRELOAD_LIMIT_SERIES = 3; // Limit popular series to 3
const PRELOAD_LIMIT_CONTINUE = 3; // Limit continue watching to 3

class VideoPreloadService {
  private cache: PreloadCache = {};
  private preloadQueue: string[] = [];
  private isPreloading = false;

  // Helper method to add delays between operations
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Initialize preloading on app start
  public async initializePreloading(): Promise<void> {
    logger.log('🚀 Initializing video preloading...');
    
    // Wait a bit for the app to fully load
    setTimeout(() => {
      this.startPreloading();
    }, PRELOAD_DELAY);
  }

  // Start the preloading process - DISABLED bulk preloading to improve performance
  private async startPreloading(): Promise<void> {
    if (this.isPreloading) return;
    
    this.isPreloading = true;
    logger.log('🚀 Video preloading service initialized (bulk preloading disabled)');

    try {
      // Only preload continue watching items - no bulk preloading of random movies
      await this.preloadContinueWatching();
      
      // DISABLED: Bulk preloading popular movies/series wastes bandwidth and slows down the app
      // await this.preloadPopularMovies();
      // await this.preloadPopularSeries();
      
      logger.log('✅ Video preloading completed (only current/continue watching items)');
    } catch (error) {
      logger.warn('⚠️ Video preloading failed:', error);
    } finally {
      this.isPreloading = false;
    }
  }

  // Preload continue watching items
  private async preloadContinueWatching(): Promise<void> {
    try {
      const continueWatchingData = localStorage.getItem('monsterMunchers_watchProgress');
      if (!continueWatchingData) return;

      const progressData = JSON.parse(continueWatchingData);
      const seriesIds = Object.keys(progressData).slice(0, PRELOAD_LIMIT_CONTINUE); // Reduced limit

      for (const seriesId of seriesIds) {
        const seriesProgress = progressData[seriesId];
        if (seriesProgress && seriesProgress.lastWatchedSeason && seriesProgress.lastWatchedEpisode) {
          // Add delay between preloads to prevent overwhelming the API
          await this.preloadVideo(seriesId, 'tv', seriesProgress.lastWatchedSeason, seriesProgress.lastWatchedEpisode);
          await this.delay(1000); // 1 second delay between preloads
        }
      }
    } catch (error) {
      logger.warn('Failed to preload continue watching:', error);
    }
  }

  // Preload popular movies
  private async preloadPopularMovies(): Promise<void> {
    try {
      // Get popular movies from TMDB
      const response = await fetch(`https://api.themoviedb.org/3/movie/popular?api_key=87c9faf23ab25ddb9721b7f23f0c2579&language=en-US&page=1`);
      if (!response.ok) return;

      const data = await response.json();
      const popularMovies = data.results.slice(0, PRELOAD_LIMIT_MOVIES); // Reduced limit

      for (const movie of popularMovies) {
        await this.preloadVideo(movie.id.toString(), 'movie');
        await this.delay(1500); // 1.5 second delay between preloads
      }
    } catch (error) {
      logger.warn('Failed to preload popular movies:', error);
    }
  }

  // Preload popular series
  private async preloadPopularSeries(): Promise<void> {
    try {
      // Get popular TV series from TMDB
      const response = await fetch(`https://api.themoviedb.org/3/tv/popular?api_key=87c9faf23ab25ddb9721b7f23f0c2579&language=en-US&page=1`);
      if (!response.ok) return;

      const data = await response.json();
      const popularSeries = data.results.slice(0, PRELOAD_LIMIT_SERIES); // Reduced limit

      for (const series of popularSeries) {
        // Preload first episode of first season
        await this.preloadVideo(series.id.toString(), 'tv', 1, 1);
        await this.delay(2000); // 2 second delay between preloads
      }
    } catch (error) {
      logger.warn('Failed to preload popular series:', error);
    }
  }

  // Preload a specific video
  public async preloadVideo(
    id: string, 
    type: 'movie' | 'tv', 
    season?: number, 
    episode?: number
  ): Promise<PreloadedVideo | null> {
    const cacheKey = this.getCacheKey(id, type, season, episode);
    
    // Check if already cached and not expired
    if (this.cache[cacheKey] && this.cache[cacheKey].expiresAt > Date.now()) {
      logger.log('📺 Using cached video:', cacheKey);
      return this.cache[cacheKey];
    }

    // Check if already being preloaded to prevent duplicates
    if (this.preloadQueue.includes(cacheKey)) {
      logger.log('📺 Video already being preloaded:', cacheKey);
      return null;
    }

    // Add to preload queue to prevent duplicates
    this.preloadQueue.push(cacheKey);

    try {
      logger.log('📺 Preloading video:', { id, type, season, episode });
      
      let streamingUrls;
      
      if (type === 'movie') {
        // For preloading, use fallback URLs to avoid excessive API calls
        streamingUrls = {
          vidking: `https://www.vidking.net/embed/movie/${id}`, // Primary - lightning fast HLS.js
          vidzee: `https://player.vidzee.wtf/embed/movie/${id}`, // Secondary - high quality
          movies111: `https://111movies.com/movie/${id}`, // Tertiary - reliable
          vidlink: `https://vidlink.pro/movie/${id}`, // Quaternary - backup
          mapple: `https://mappletv.uk/watch/movie/${id}?autoPlay=true` // Quinary - 4K quality
        };
      } else {
        // For TV series, generate episode URLs
        streamingUrls = {
          vidking: `https://www.vidking.net/embed/tv/${id}/${season}/${episode}`, // Primary - lightning fast HLS.js
          vidzee: `https://player.vidzee.wtf/embed/tv/${id}/${season}/${episode}`, // Secondary - high quality
          movies111: `https://111movies.com/tv/${id}/season/${season}/episode/${episode}`, // Tertiary - reliable
          vidlink: `https://vidlink.pro/tv/${id}/${season}/${episode}`, // Quaternary - backup
          mapple: `https://mappletv.uk/watch/tv/${id}-${season}-${episode}?autoPlay=true` // Quinary - 4K quality (uses dashes, not slashes)
        };
      }

      const preloadedVideo: PreloadedVideo = {
        id,
        type,
        title: `${type === 'movie' ? 'Movie' : 'Series'} ${id}`,
        streamingUrls,
        season,
        episode,
        preloadedAt: Date.now(),
        expiresAt: Date.now() + CACHE_DURATION
      };

      // Cache the video
      this.cache[cacheKey] = preloadedVideo;
      
      // Clean up old cache entries if needed
      this.cleanupCache();

      logger.log('✅ Preloaded video:', cacheKey);
      return preloadedVideo;

    } catch (error) {
      logger.warn('Failed to preload video:', { id, type, season, episode }, error);
      return null;
    } finally {
      // Remove from preload queue
      const index = this.preloadQueue.indexOf(cacheKey);
      if (index > -1) {
        this.preloadQueue.splice(index, 1);
      }
    }
  }

  // Get preloaded video from cache
  public getPreloadedVideo(
    id: string, 
    type: 'movie' | 'tv', 
    season?: number, 
    episode?: number
  ): PreloadedVideo | null {
    const cacheKey = this.getCacheKey(id, type, season, episode);
    const video = this.cache[cacheKey];
    
    if (video && video.expiresAt > Date.now()) {
      return video;
    }
    
    return null;
  }

  // Get cache key for video
  private getCacheKey(id: string, type: 'movie' | 'tv', season?: number, episode?: number): string {
    if (type === 'tv' && season && episode) {
      return `${type}_${id}_s${season}_e${episode}`;
    }
    return `${type}_${id}`;
  }

  // Clean up expired cache entries
  private cleanupCache(): void {
    const now = Date.now();
    const keys = Object.keys(this.cache);
    
    // Remove expired entries
    keys.forEach(key => {
      if (this.cache[key].expiresAt <= now) {
        delete this.cache[key];
      }
    });

    // If still too many entries, remove oldest ones
    if (Object.keys(this.cache).length > MAX_CACHE_SIZE) {
      const sortedKeys = keys
        .filter(key => this.cache[key].expiresAt > now)
        .sort((a, b) => this.cache[a].preloadedAt - this.cache[b].preloadedAt);
      
      const keysToRemove = sortedKeys.slice(0, sortedKeys.length - MAX_CACHE_SIZE);
      keysToRemove.forEach(key => delete this.cache[key]);
    }
  }

  // Get cache statistics
  public getCacheStats(): { total: number; expired: number; active: number } {
    const now = Date.now();
    const keys = Object.keys(this.cache);
    const active = keys.filter(key => this.cache[key].expiresAt > now).length;
    const expired = keys.length - active;
    
    return {
      total: keys.length,
      expired,
      active
    };
  }

  // Clear all cache
  public clearCache(): void {
    this.cache = {};
    logger.log('🗑️ Video preload cache cleared');
  }

  // Preload video in background (non-blocking)
  public preloadVideoBackground(
    id: string, 
    type: 'movie' | 'tv', 
    season?: number, 
    episode?: number
  ): void {
    // Add to queue if not already preloading
    const cacheKey = this.getCacheKey(id, type, season, episode);
    if (!this.preloadQueue.includes(cacheKey) && !this.cache[cacheKey]) {
      this.preloadQueue.push(cacheKey);
      this.processPreloadQueue();
    }
  }

  // Process preload queue
  private async processPreloadQueue(): Promise<void> {
    if (this.preloadQueue.length === 0) return;

    const cacheKey = this.preloadQueue.shift();
    if (!cacheKey) return;

    // Extract info from cache key
    const [type, id, seasonEpisode] = cacheKey.split('_');
    let season: number | undefined;
    let episode: number | undefined;

    if (seasonEpisode && seasonEpisode.startsWith('s')) {
      const parts = seasonEpisode.substring(1).split('e');
      season = parseInt(parts[0]);
      episode = parseInt(parts[1]);
    }

    await this.preloadVideo(id, type as 'movie' | 'tv', season, episode);
    
    // Process next item in queue
    setTimeout(() => this.processPreloadQueue(), 1000);
  }
}

// Export singleton instance
export const videoPreloadService = new VideoPreloadService();

// Auto-initialize when module loads
if (typeof window !== 'undefined') {
  videoPreloadService.initializePreloading();
}


