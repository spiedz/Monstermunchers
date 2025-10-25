/**
 * Image utility functions for optimization and responsive images
 */

/**
 * Generate srcSet for responsive images
 */
export function generatePosterSrcSet(posterUrl: string): string {
  if (!posterUrl || posterUrl.startsWith('data:')) {
    return '';
  }
  
  // For TMDB images, generate different sizes
  if (posterUrl.includes('image.tmdb.org')) {
    // Extract the image path from the URL (e.g., /abc123.jpg)
    const imagePath = posterUrl.match(/\/([^/]+\.(jpg|png|webp))$/)?.[0] || '';
    if (!imagePath) return '';
    
    const baseUrl = 'https://image.tmdb.org/t/p';
    return `
      ${baseUrl}/w200${imagePath} 200w,
      ${baseUrl}/w300${imagePath} 300w,
      ${baseUrl}/w500${imagePath} 500w,
      ${baseUrl}/w780${imagePath} 780w
    `.trim();
  }
  
  return '';
}

/**
 * Get sizes attribute for responsive images
 */
export function getPosterSizes(size: 'small' | 'medium' | 'large' = 'medium'): string {
  const sizeMap = {
    small: '(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 200px',
    medium: '(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 300px',
    large: '(max-width: 640px) 100vw, (max-width: 768px) 75vw, (max-width: 1024px) 50vw, 500px'
  };
  
  return sizeMap[size];
}

/**
 * Generate backdrop srcSet for hero images
 */
export function generateBackdropSrcSet(backdropUrl: string): string {
  if (!backdropUrl || backdropUrl.startsWith('data:')) {
    return '';
  }
  
  // For TMDB images, generate different sizes
  if (backdropUrl.includes('image.tmdb.org')) {
    const basePath = backdropUrl.replace(/\/w\d+\//, '/');
    return `
      ${basePath.replace('/', '/w300/')} 300w,
      ${basePath.replace('/', '/w780/')} 780w,
      ${basePath.replace('/', '/w1280/')} 1280w,
      ${basePath.replace('/', '/original/')} 1920w
    `.trim();
  }
  
  return '';
}

/**
 * Get optimized TMDB image URL with smart sizing
 * Uses appropriate image sizes based on usage context to reduce bandwidth
 * @param path - Image path from TMDB
 * @param size - Size category: 'small' | 'medium' | 'large' | 'original'
 * @returns Full TMDB image URL
 */
export const getTMDBImageUrl = (
  path: string,
  size: 'small' | 'medium' | 'large' | 'original' = 'medium'
): string => {
  if (!path) return '';

  // Map size categories to TMDB image sizes
  const sizeMap = {
    small: 'w300',     // For carousel cards, thumbnails (saves bandwidth)
    medium: 'w500',    // For movie detail posters, search results
    large: 'w780',     // For hero sections, featured content
    original: 'original' // For backdrops, high-quality displays
  };

  return `https://image.tmdb.org/t/p/${sizeMap[size]}${path}`;
};

/**
 * Get optimized backdrop URL
 * Backdrops benefit from larger sizes
 */
export const getTMDBBackdropUrl = (
  path: string,
  size: 'medium' | 'large' | 'original' = 'large'
): string => {
  if (!path) return '';

  const sizeMap = {
    medium: 'w780',
    large: 'w1280',
    original: 'original'
  };

  return `https://image.tmdb.org/t/p/${sizeMap[size]}${path}`;
};

/**
 * Get optimized poster URL
 * Posters are usually displayed smaller
 */
export const getTMDBPosterUrl = (
  path: string,
  size: 'small' | 'medium' | 'large' = 'medium'
): string => {
  if (!path) return '';

  const sizeMap = {
    small: 'w185',   // Tiny thumbnails
    medium: 'w342',  // Carousel cards
    large: 'w500'    // Detail pages
  };

  return `https://image.tmdb.org/t/p/${sizeMap[size]}${path}`;
};

export default {
  generatePosterSrcSet,
  getPosterSizes,
  generateBackdropSrcSet,
  getTMDBImageUrl,
  getTMDBBackdropUrl,
  getTMDBPosterUrl
};
