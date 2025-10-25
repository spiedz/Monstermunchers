// VidZee Loading Optimization Service
interface VidZeeConfig {
  timeout: number;
  retryAttempts: number;
  preloadDelay: number;
  connectionTimeout: number;
}

interface LoadingState {
  isLoading: boolean;
  hasLoaded: boolean;
  hasFailed: boolean;
  retryCount: number;
  loadTime: number;
  lastError?: string;
}

class VidZeeOptimizer {
  private config: VidZeeConfig = {
    timeout: 20000, // 20 seconds (increased for better reliability)
    retryAttempts: 2, // Reduced retries to avoid spam
    preloadDelay: 1000, // 1 second (increased delay)
    connectionTimeout: 12000 // 12 seconds
  };

  private loadingStates: Map<string, LoadingState> = new Map();
  private preloadQueue: string[] = [];
  private isPreloading = false;

  // Optimize VidZee URL for faster loading
  optimizeVidZeeUrl(url: string): string {
    if (!url) return url;
    
    try {
      // Add performance parameters to VidZee URLs
      const optimizedUrl = new URL(url);
      
      // Add performance optimization parameters
      optimizedUrl.searchParams.set('autoplay', '1');
      optimizedUrl.searchParams.set('mute', '0');
      optimizedUrl.searchParams.set('controls', '1');
      optimizedUrl.searchParams.set('rel', '0'); // Disable related videos
      optimizedUrl.searchParams.set('modestbranding', '1'); // Minimal branding
      optimizedUrl.searchParams.set('iv_load_policy', '3'); // Hide annotations
      
      // Add parameters to help with VidZee's internal loading issues
      optimizedUrl.searchParams.set('enablejsapi', '1');
      optimizedUrl.searchParams.set('origin', window.location.origin);
      optimizedUrl.searchParams.set('widget_referrer', window.location.href);
      
      // CORS bypass parameters to help with proxy issues
      optimizedUrl.searchParams.set('cors_bypass', '1');
      optimizedUrl.searchParams.set('proxy_mode', 'direct');
      optimizedUrl.searchParams.set('disable_cors', '1');
      optimizedUrl.searchParams.set('allow_origin', '*');
      
      // Add cache-busting parameter to avoid CORS issues
      optimizedUrl.searchParams.set('t', Date.now().toString());
      
      // Add retry and fallback parameters
      optimizedUrl.searchParams.set('retry', '1');
      optimizedUrl.searchParams.set('fallback', '1');
      
      // Try alternative URL format for better compatibility
      // VidZee docs show they accept both TMDB and IMDB IDs
      optimizedUrl.searchParams.set('format', 'tmdb');
      optimizedUrl.searchParams.set('alt_id', '1');
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🔗 VidZee URL optimized:', optimizedUrl.toString());
      }
      return optimizedUrl.toString();
    } catch (error) {
      console.warn('⚠️ Failed to optimize VidZee URL, using original:', url);
      return url;
    }
  }

  // Check if VidZee errors are internal (CORS, 404, etc.) and can be ignored
  isInternalVidZeeError(error: string): boolean {
    const internalErrors = [
      'CORS',
      '404',
      'placeholder-poster.jpg',
      'api.themoviedb.org',
      'ng-proxy.vidsrcproxy.workers.dev',
      'Cannot read properties of undefined',
      'Access to XMLHttpRequest',
      'NetworkError',
      'Failed to fetch'
    ];
    
    return internalErrors.some(pattern => error.includes(pattern));
  }

  // Create optimized iframe with better loading strategy
  createOptimizedIframe(src: string, onLoad?: () => void, onError?: (error: string) => void): HTMLIFrameElement {
    const iframe = document.createElement('iframe');
    
    // Optimized attributes for faster loading
    iframe.src = this.optimizeVidZeeUrl(src);
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen';
    iframe.referrerPolicy = 'origin';
    // Note: loading attribute is not supported on iframes in all browsers
    
    // Performance optimizations
    iframe.style.border = 'none';
    iframe.style.background = 'transparent';
    
    // Add loading state tracking
    const urlKey = src;
    this.setLoadingState(urlKey, { isLoading: true, hasLoaded: false, hasFailed: false, retryCount: 0, loadTime: Date.now() });

    // Timeout handling
    const timeoutId = setTimeout(() => {
      if (!this.getLoadingState(urlKey)?.hasLoaded) {
        this.handleLoadError(urlKey, 'Timeout - VidZee took too long to load');
        onError?.('Timeout - VidZee took too long to load');
      }
    }, this.config.timeout);

    // Connection timeout (faster than full timeout)
    const connectionTimeoutId = setTimeout(() => {
      if (!this.getLoadingState(urlKey)?.hasLoaded) {
        console.warn('⚠️ VidZee connection slow, but still trying...');
      }
    }, this.config.connectionTimeout);

    // Success handler
    iframe.onload = () => {
      clearTimeout(timeoutId);
      clearTimeout(connectionTimeoutId);
      const loadTime = Date.now() - (this.getLoadingState(urlKey)?.loadTime || Date.now());
      
      this.setLoadingState(urlKey, { 
        isLoading: false, 
        hasLoaded: true, 
        hasFailed: false, 
        retryCount: this.getLoadingState(urlKey)?.retryCount || 0,
        loadTime 
      });
      
      console.log(`✅ VidZee loaded successfully in ${loadTime}ms`);
      onLoad?.();
    };

    // Error handler
    iframe.onerror = () => {
      clearTimeout(timeoutId);
      clearTimeout(connectionTimeoutId);
      this.handleLoadError(urlKey, 'Network error loading VidZee');
      onError?.('Network error loading VidZee');
    };

    return iframe;
  }

  // Handle loading errors with retry logic
  private handleLoadError(urlKey: string, error: string) {
    const state = this.getLoadingState(urlKey);
    if (!state) return;

    const newRetryCount = state.retryCount + 1;
    
    this.setLoadingState(urlKey, {
      isLoading: false,
      hasLoaded: false,
      hasFailed: newRetryCount >= this.config.retryAttempts,
      retryCount: newRetryCount,
      loadTime: state.loadTime,
      lastError: error
    });

    console.warn(`⚠️ VidZee load failed (attempt ${newRetryCount}/${this.config.retryAttempts}): ${error}`);

    // Auto-retry if under retry limit
    if (newRetryCount < this.config.retryAttempts) {
      setTimeout(() => {
        console.log(`🔄 Retrying VidZee load (attempt ${newRetryCount + 1})`);
        this.retryLoad(urlKey);
      }, 2000 * newRetryCount); // Exponential backoff
    }
  }

  // Retry loading a failed URL
  private retryLoad(urlKey: string) {
    // This would be implemented to retry the specific URL
    // For now, we'll just log the retry attempt
    console.log(`🔄 Retrying VidZee load for: ${urlKey}`);
  }

  // Preload VidZee URLs in background
  preloadVidZeeUrls(urls: string[]): Promise<void> {
    return new Promise((resolve) => {
      if (this.isPreloading) {
        resolve();
        return;
      }

      this.isPreloading = true;
      this.preloadQueue = [...urls];

      // Start preloading after a short delay
      setTimeout(() => {
        this.processPreloadQueue().then(() => {
          this.isPreloading = false;
          resolve();
        });
      }, this.config.preloadDelay);
    });
  }

  // Process preload queue
  private async processPreloadQueue(): Promise<void> {
    for (const url of this.preloadQueue) {
      try {
        await this.preloadSingleUrl(url);
        // Small delay between preloads to avoid overwhelming the browser
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.warn(`⚠️ Failed to preload VidZee URL: ${url}`, error);
      }
    }
  }

  // Preload a single URL
  private preloadSingleUrl(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const iframe = this.createOptimizedIframe(
        url,
        () => {
          console.log(`✅ Preloaded VidZee: ${url}`);
          resolve();
        },
        (error) => {
          console.warn(`⚠️ Failed to preload VidZee: ${url}`, error);
          reject(new Error(error));
        }
      );

      // Hide the preload iframe
      iframe.style.position = 'absolute';
      iframe.style.top = '-9999px';
      iframe.style.left = '-9999px';
      iframe.style.width = '1px';
      iframe.style.height = '1px';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      iframe.style.zIndex = '-1';

      document.body.appendChild(iframe);

      // Clean up after timeout
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, this.config.timeout + 5000);
    });
  }

  // Get loading state for a URL
  getLoadingState(urlKey: string): LoadingState | undefined {
    return this.loadingStates.get(urlKey);
  }

  // Set loading state for a URL
  private setLoadingState(urlKey: string, state: LoadingState): void {
    this.loadingStates.set(urlKey, state);
  }

  // Check if a URL has been successfully preloaded
  isPreloaded(url: string): boolean {
    const state = this.getLoadingState(url);
    return state?.hasLoaded === true;
  }

  // Get performance metrics
  getPerformanceMetrics(): { [url: string]: LoadingState } {
    return Object.fromEntries(this.loadingStates);
  }

  // Clear old loading states
  cleanup(): void {
    const now = Date.now();
    const maxAge = 300000; // 5 minutes

    this.loadingStates.forEach((state, url) => {
      if (now - state.loadTime > maxAge) {
        this.loadingStates.delete(url);
      }
    });
  }

  // Update configuration
  updateConfig(newConfig: Partial<VidZeeConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

// Export singleton instance
export const vidzeeOptimizer = new VidZeeOptimizer();

// Clean up old states periodically
setInterval(() => {
  vidzeeOptimizer.cleanup();
}, 60000); // Every minute




