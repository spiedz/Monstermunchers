/**
 * Image Optimization Utilities
 * Improves LCP and CLS by optimizing image loading
 */

export interface ImageOptimizationOptions {
  lazy?: boolean;
  preload?: boolean;
  sizes?: string;
  srcset?: string;
  critical?: boolean;
  placeholder?: string;
}

class ImageOptimizationService {
  private imageCache = new Map<string, HTMLImageElement>();
  private observer: IntersectionObserver | null = null;

  constructor() {
    this.setupIntersectionObserver();
  }

  /**
   * Setup Intersection Observer for lazy loading
   */
  private setupIntersectionObserver(): void {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const img = entry.target as HTMLImageElement;
            this.loadImage(img);
            this.observer?.unobserve(img);
          }
        });
      },
      {
        rootMargin: '50px 0px', // Start loading 50px before entering viewport
        threshold: 0.01,
      }
    );
  }

  /**
   * Preload critical images for LCP optimization
   */
  preloadImage(src: string, options: ImageOptimizationOptions = {}): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      // Check cache first
      if (this.imageCache.has(src)) {
        resolve(this.imageCache.get(src)!);
        return;
      }

      const img = new Image();

      img.onload = () => {
        this.imageCache.set(src, img);
        console.log(`✅ Preloaded image: ${src}`);
        resolve(img);
      };

      img.onerror = () => {
        console.error(`❌ Failed to preload image: ${src}`);
        reject(new Error(`Failed to load image: ${src}`));
      };

      // Set attributes for optimization
      if (options.sizes) img.sizes = options.sizes;
      if (options.srcset) img.srcset = options.srcset;

      // Start loading
      img.src = src;
    });
  }

  /**
   * Load image with proper error handling and fallbacks
   */
  loadImage(img: HTMLImageElement): void {
    const src = img.dataset.src;
    if (!src) return;

    img.onload = () => {
      img.classList.add('loaded');
      img.style.opacity = '1';
    };

    img.onerror = () => {
      console.error(`❌ Failed to load image: ${src}`);
      img.classList.add('error');

      // Try fallback if available
      const fallback = img.dataset.fallback;
      if (fallback && fallback !== src) {
        img.src = fallback;
      }
    };

    // Set initial opacity for smooth transition
    img.style.opacity = '0';
    img.style.transition = 'opacity 0.3s ease-in-out';

    // Start loading
    img.src = src;

    // Remove data attributes after loading
    delete img.dataset.src;
    delete img.dataset.fallback;
  }

  /**
   * Setup lazy loading for an image element
   */
  setupLazyLoading(img: HTMLImageElement, options: ImageOptimizationOptions = {}): void {
    if (options.critical || !this.observer) {
      // Load immediately if critical or IntersectionObserver not available
      this.loadImage(img);
    } else {
      // Setup lazy loading
      this.observer.observe(img);
    }
  }

  /**
   * Generate optimized srcset for responsive images
   */
  generateSrcset(baseUrl: string, widths: number[] = [300, 500, 768, 1024, 1280]): string {
    return widths
      .map(width => `${baseUrl}?w=${width}&q=80&f=webp ${width}w`)
      .join(', ');
  }

  /**
   * Generate responsive sizes attribute
   */
  generateSizes(breakpoints: { [key: string]: string } = {
    '320px': '100vw',
    '768px': '50vw',
    '1024px': '33vw',
    '1280px': '25vw',
  }): string {
    return Object.entries(breakpoints)
      .map(([breakpoint, size]) => `(min-width: ${breakpoint}) ${size}`)
      .reverse()
      .join(', ');
  }

  /**
   * Create placeholder image data URL
   */
  createPlaceholder(width: number, height: number, color: string = '#1f2937'): string {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, width, height);
    }

    return canvas.toDataURL();
  }

  /**
   * Get image cache statistics
   */
  getCacheStats(): { total: number; cached: number; memoryUsage: string } {
    const total = this.imageCache.size;
    const cached = this.imageCache.size;

    // Rough estimation of memory usage (each cached image ~50KB average)
    const memoryUsage = `${Math.round(cached * 50 / 1024)}KB`;

    return { total, cached, memoryUsage };
  }

  /**
   * Clear image cache (useful for memory management)
   */
  clearCache(): void {
    this.imageCache.clear();
    console.log('🗑️ Image cache cleared');
  }

  /**
   * Cleanup method
   */
  destroy(): void {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    this.clearCache();
  }
}

// Singleton instance
export const imageOptimizationService = new ImageOptimizationService();

// React hook for image optimization
export const useImageOptimization = () => {
  return {
    preloadImage: imageOptimizationService.preloadImage.bind(imageOptimizationService),
    setupLazyLoading: imageOptimizationService.setupLazyLoading.bind(imageOptimizationService),
    generateSrcset: imageOptimizationService.generateSrcset.bind(imageOptimizationService),
    generateSizes: imageOptimizationService.generateSizes.bind(imageOptimizationService),
    createPlaceholder: imageOptimizationService.createPlaceholder.bind(imageOptimizationService),
    getCacheStats: imageOptimizationService.getCacheStats.bind(imageOptimizationService),
  };
};

export default imageOptimizationService;