// Connection Speed Detection Service for Buffering Optimization
import { logger } from '../utils/logger';

interface SpeedTestResult {
  speed: number; // Mbps
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  timestamp: number;
  recommendedSources: string[];
  bufferingRecommendation: string;
}

class ConnectionSpeedService {
  private cachedResult: SpeedTestResult | null = null;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private readonly TEST_IMAGE_URL = 'https://image.tmdb.org/t/p/w500/placeholder.jpg'; // ~100KB
  private readonly TEST_IMAGE_SIZE = 100; // KB

  /**
   * Estimate connection speed by downloading a test image
   * Returns speed in Mbps
   */
  async testConnectionSpeed(): Promise<SpeedTestResult> {
    // Return cached result if available and recent
    if (this.cachedResult && Date.now() - this.cachedResult.timestamp < this.CACHE_DURATION) {
      logger.log('📊 Using cached speed test result:', this.cachedResult.speed, 'Mbps');
      return this.cachedResult;
    }

    try {
      logger.log('🚀 Starting connection speed test...');
      
      const startTime = performance.now();
      
      // Download test image (with cache busting)
      const response = await fetch(`${this.TEST_IMAGE_URL}?t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-cache'
      });

      if (!response.ok) {
        throw new Error('Speed test failed');
      }

      await response.blob();
      const endTime = performance.now();

      // Calculate speed
      const durationSeconds = (endTime - startTime) / 1000;
      const speedMbps = (this.TEST_IMAGE_SIZE * 8) / durationSeconds / 1000; // Convert KB to Mbps

      logger.log(`✅ Speed test complete: ${speedMbps.toFixed(2)} Mbps in ${durationSeconds.toFixed(2)}s`);

      // Determine quality tier
      const quality = this.getQualityTier(speedMbps);
      const recommendedSources = this.getRecommendedSources(speedMbps);
      const bufferingRecommendation = this.getBufferingRecommendation(speedMbps);

      const result: SpeedTestResult = {
        speed: parseFloat(speedMbps.toFixed(2)),
        quality,
        timestamp: Date.now(),
        recommendedSources,
        bufferingRecommendation
      };

      // Cache result
      this.cachedResult = result;

      return result;

    } catch (error) {
      logger.warn('⚠️ Speed test failed:', error);
      
      // Return default "good" result if test fails
      return {
        speed: 10,
        quality: 'good',
        timestamp: Date.now(),
        recommendedSources: ['vidking', 'vidzee', 'movies111'],
        bufferingRecommendation: 'Try switching sources if you experience buffering'
      };
    }
  }

  /**
   * Determine quality tier based on speed
   */
  private getQualityTier(speedMbps: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (speedMbps >= 25) return 'excellent'; // 4K streaming
    if (speedMbps >= 10) return 'good';      // HD streaming
    if (speedMbps >= 5) return 'fair';       // SD streaming
    return 'poor';                           // May have buffering issues
  }

  /**
   * Get recommended sources based on speed
   */
  private getRecommendedSources(speedMbps: number): string[] {
    if (speedMbps >= 25) {
      // Excellent connection - all sources work well, prioritize 4K
      return ['mapple', 'vidking', 'vidzee', 'movies111', 'vidlink'];
    } else if (speedMbps >= 10) {
      // Good connection - prioritize reliable HD sources
      return ['vidking', 'vidzee', 'movies111', 'vidlink'];
    } else if (speedMbps >= 5) {
      // Fair connection - prioritize faster loading sources
      return ['vidking', 'movies111', 'vidlink'];
    } else {
      // Poor connection - prioritize fastest sources
      return ['vidking', 'movies111'];
    }
  }

  /**
   * Get buffering recommendation based on speed
   */
  private getBufferingRecommendation(speedMbps: number): string {
    if (speedMbps >= 25) {
      return '🚀 Excellent connection! 4K streaming should work smoothly.';
    } else if (speedMbps >= 10) {
      return '✅ Good connection! HD streaming should work smoothly.';
    } else if (speedMbps >= 5) {
      return '⚠️ Fair connection. Some buffering may occur. Try VidKing for faster loading.';
    } else {
      return '❌ Slow connection detected. Expect frequent buffering. Try VidKing or close other tabs.';
    }
  }

  /**
   * Get quick speed estimate without full test (based on Network Information API)
   */
  getQuickSpeedEstimate(): number {
    // Try to use Network Information API if available
    const connection = (navigator as any).connection || 
                      (navigator as any).mozConnection || 
                      (navigator as any).webkitConnection;

    if (connection && connection.effectiveType) {
      switch (connection.effectiveType) {
        case '4g':
          return connection.downlink || 20; // 20 Mbps default for 4G
        case '3g':
          return 3;
        case '2g':
          return 0.5;
        case 'slow-2g':
          return 0.1;
        default:
          return 10; // Default assumption
      }
    }

    // Fallback: assume decent connection
    return 10;
  }

  /**
   * Check if user should see buffering warning
   */
  shouldShowBufferingWarning(speedMbps: number): boolean {
    return speedMbps < 5;
  }

  /**
   * Get user-friendly speed description
   */
  getSpeedDescription(speedMbps: number): string {
    if (speedMbps >= 50) return 'Lightning Fast';
    if (speedMbps >= 25) return 'Excellent';
    if (speedMbps >= 10) return 'Good';
    if (speedMbps >= 5) return 'Fair';
    if (speedMbps >= 2) return 'Slow';
    return 'Very Slow';
  }

  /**
   * Get buffering tips based on connection speed
   */
  getBufferingTips(speedMbps: number): string[] {
    const tips: string[] = [];

    if (speedMbps < 10) {
      tips.push('Switch to VidKing - it loads faster');
      tips.push('Close other browser tabs');
      tips.push('Pause other downloads');
      tips.push('Try watching during off-peak hours');
    }

    if (speedMbps < 5) {
      tips.push('Connect to a faster WiFi network');
      tips.push('Move closer to your router');
      tips.push('Restart your router');
      tips.push('Consider upgrading your internet plan');
    }

    return tips;
  }

  /**
   * Clear cached speed test result
   */
  clearCache(): void {
    this.cachedResult = null;
    logger.log('🗑️ Speed test cache cleared');
  }
}

// Export singleton instance
export const connectionSpeedService = new ConnectionSpeedService();

