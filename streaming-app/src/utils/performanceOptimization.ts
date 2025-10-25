/**
 * Core Web Vitals Optimization Utilities
 * Helps improve loading performance, interactivity, and visual stability
 */

interface PerformanceMetrics {
  lcp: number; // Largest Contentful Paint
  fid: number; // First Input Delay
  cls: number; // Cumulative Layout Shift
  fcp: number; // First Contentful Paint
  ttfb: number; // Time to First Byte
}

/**
 * Monitor and report Core Web Vitals
 */
export const monitorCoreWebVitals = () => {
  if (typeof window === 'undefined') return;

  // Import vitals library dynamically
  import('web-vitals').then(({ getCLS, getFID, getFCP, getLCP, getTTFB }) => {
    getCLS((metric) => {
      console.log('CLS:', metric.value);
      // Send to analytics
      sendToAnalytics('CLS', metric.value);
    });

    getFID((metric) => {
      console.log('FID:', metric.value);
      sendToAnalytics('FID', metric.value);
    });

    getFCP((metric) => {
      console.log('FCP:', metric.value);
      sendToAnalytics('FCP', metric.value);
    });

    getLCP((metric) => {
      console.log('LCP:', metric.value);
      sendToAnalytics('LCP', metric.value);
    });

    getTTFB((metric) => {
      console.log('TTFB:', metric.value);
      sendToAnalytics('TTFB', metric.value);
    });
  });
};

/**
 * Send performance metrics to analytics
 */
const sendToAnalytics = (metricName: string, value: number) => {
  // Send to Google Analytics 4
  if (typeof window !== 'undefined' && (window as any).gtag) {
    (window as any).gtag('event', 'core_web_vital', {
      event_category: 'Web Vitals',
      event_label: metricName,
      value: Math.round(value * 1000), // Convert to milliseconds
      non_interaction: true,
    });
  }

  // Store locally for debugging
  if (typeof window !== 'undefined') {
    const metrics = JSON.parse(localStorage.getItem('web_vitals') || '{}');
    metrics[metricName] = value;
    metrics[`${metricName}_timestamp`] = Date.now();
    localStorage.setItem('web_vitals', JSON.stringify(metrics));
  }
};

/**
 * Preload critical resources
 */
export const preloadCriticalResources = () => {
  if (typeof document === 'undefined') return;

  // Preload fonts
  const fonts = [
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
  ];

  fonts.forEach(fontUrl => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'style';
    link.href = fontUrl;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  });

  // Preload critical images
  const criticalImages = [
    '/logo512.webp',
    '/movie-posters-collection.jpg'
  ];

  criticalImages.forEach(imageUrl => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = imageUrl;
    document.head.appendChild(link);
  });
};

/**
 * Optimize images with lazy loading
 */
export const optimizeImages = () => {
  if (typeof document === 'undefined') return;

  const images = document.querySelectorAll('img[data-src]');

  const imageObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target as HTMLImageElement;
        img.src = img.dataset.src!;
        img.onload = () => {
          img.classList.remove('lazy-loading');
          img.classList.add('lazy-loaded');
        };
        observer.unobserve(img);
      }
    });
  }, {
    rootMargin: '50px 0px',
    threshold: 0.01
  });

  images.forEach(img => imageObserver.observe(img));
};

/**
 * Reduce Cumulative Layout Shift (CLS)
 */
export const reduceLayoutShift = () => {
  if (typeof document === 'undefined') return;

  // Reserve space for images before they load
  const images = document.querySelectorAll('img[data-width][data-height]');
  images.forEach(img => {
    const image = img as HTMLImageElement;
    const width = image.dataset.width;
    const height = image.dataset.height;
    if (width && height) {
      image.style.aspectRatio = `${width}/${height}`;
      image.style.width = '100%';
      image.style.height = 'auto';
    }
  });

  // Add dimensions to hero sections
  const heroSections = document.querySelectorAll('.hero-section');
  heroSections.forEach(section => {
    (section as HTMLElement).style.minHeight = '400px';
  });

  // Prevent layout shift for ads
  const adSlots = document.querySelectorAll('.ad-slot');
  adSlots.forEach(slot => {
    (slot as HTMLElement).style.minHeight = '250px';
    (slot as HTMLElement).style.width = '300px';
  });
};

/**
 * Improve Largest Contentful Paint (LCP)
 */
export const improveLCP = () => {
  if (typeof document === 'undefined') return;

  // Prioritize loading of hero image
  const heroImage = document.querySelector('.hero-image img') as HTMLImageElement;
  if (heroImage && heroImage.src) {
    const priorityLink = document.createElement('link');
    priorityLink.rel = 'preload';
    priorityLink.as = 'image';
    priorityLink.href = heroImage.src;
    document.head.appendChild(priorityLink);
  }

  // Optimize font loading
  const fontDisplay = `
    @font-face {
      font-family: 'Inter';
      font-display: swap;
      src: url('https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hiA.woff2') format('woff2');
    }
  `;

  const style = document.createElement('style');
  style.textContent = fontDisplay;
  document.head.appendChild(style);
};

/**
 * Reduce First Input Delay (FID)
 */
export const reduceFID = () => {
  if (typeof document === 'undefined') return;

  // Defer non-critical JavaScript
  const scripts = document.querySelectorAll('script[data-defer]');
  scripts.forEach(script => {
    const newScript = document.createElement('script');
    newScript.src = script.getAttribute('data-defer')!;
    newScript.defer = true;
    document.body.appendChild(newScript);
  });

  // Use web workers for heavy computations
  if (typeof Worker !== 'undefined') {
    const workerCode = `
      self.addEventListener('message', function(e) {
        if (e.data.type === 'calculate') {
          const result = heavyCalculation(e.data.data);
          self.postMessage(result);
        }
      });
    `;

    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);
    const worker = new Worker(workerUrl);

    // Use worker for calculations
    worker.postMessage({ type: 'calculate', data: {} });
  }
};

/**
 * Initialize all performance optimizations
 */
export const initializePerformanceOptimizations = () => {
  if (typeof window === 'undefined') return;

  // Run optimizations on page load
  window.addEventListener('load', () => {
    setTimeout(() => {
      preloadCriticalResources();
      optimizeImages();
      reduceLayoutShift();
      improveLCP();
      reduceFID();
      monitorCoreWebVitals();
    }, 100);
  });

  // Run optimizations on DOM content loaded
  document.addEventListener('DOMContentLoaded', () => {
    reduceLayoutShift();
    improveLCP();
  });
};

/**
 * Get current performance metrics
 */
export const getPerformanceMetrics = (): PerformanceMetrics => {
  if (typeof window === 'undefined' || !window.performance) {
    return { lcp: 0, fid: 0, cls: 0, fcp: 0, ttfb: 0 };
  }

  const navigation = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;

  return {
    lcp: 0, // Needs vitals library
    fid: 0, // Needs vitals library
    cls: 0, // Needs vitals library
    fcp: navigation.responseStart - navigation.requestStart,
    ttfb: navigation.responseStart - navigation.requestStart
  };
};

export default {
  monitorCoreWebVitals,
  preloadCriticalResources,
  optimizeImages,
  reduceLayoutShift,
  improveLCP,
  reduceFID,
  initializePerformanceOptimizations,
  getPerformanceMetrics
};