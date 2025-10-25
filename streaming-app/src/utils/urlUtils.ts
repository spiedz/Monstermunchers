/**
 * URL utility functions for SEO-friendly URLs
 */

/**
 * Create a URL-safe slug from a title
 */
export function createSlug(title: string | undefined | null): string {
  // * Handle undefined, null, or empty titles
  if (!title || typeof title !== 'string') {
    return 'untitled';
  }
  
  return title
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-')      // Replace spaces with hyphens
    .replace(/-+/g, '-')       // Replace multiple hyphens with single hyphen
    .trim() || 'untitled';     // Fallback if result is empty
}

/**
 * Get SEO-friendly movie URL
 */
export function getMovieUrl(id: string | number, title: string | undefined | null): string {
  const slug = createSlug(title);
  return `/movie/${id}-${slug}`;
}

/**
 * Get SEO-friendly series URL
 */
export function getSeriesUrl(id: string | number, title: string | undefined | null): string {
  const slug = createSlug(title);
  return `/series/${id}-${slug}`;
}

/**
 * Extract ID from URL parameter (handles both "123" and "123-movie-title" formats)
 */
export function extractId(idParam: string): string {
  if (!idParam) return '';
  // Extract just the numeric ID from formats like "123-movie-title"
  const match = idParam.match(/^(\d+)/);
  return match ? match[1] : idParam;
}

export default {
  createSlug,
  getMovieUrl,
  getSeriesUrl,
  extractId
};
