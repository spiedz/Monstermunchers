/**
 * IndexNow Utility Functions
 *
 * Helper functions for IndexNow URL management and submission
 */

import { indexNowService } from '../services/indexNowService';

/**
 * Generate URLs for different content types
 */
export const generateUrls = {
  /**
   * Generate movie detail URL
   */
  movie: (movieId: number, title: string, baseUrl = 'https://monstermunchers.club'): string => {
    const slug = title.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[-]+|[-]+$/g, '');
    return `${baseUrl}/movie/${movieId}/${slug}`;
  },

  /**
   * Generate series detail URL
   */
  series: (seriesId: number, title: string, baseUrl = 'https://monstermunchers.club'): string => {
    const slug = title.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[-]+|[-]+$/g, '');
    return `${baseUrl}/series/${seriesId}/${slug}`;
  },

  /**
   * Generate season URL
   */
  season: (seriesId: number, seasonNumber: number, baseUrl = 'https://monstermunchers.club'): string => {
    return `${baseUrl}/series/${seriesId}/season/${seasonNumber}`;
  },

  /**
   * Generate episode URL
   */
  episode: (seriesId: number, seasonNumber: number, episodeNumber: number, baseUrl = 'https://monstermunchers.club'): string => {
    return `${baseUrl}/series/${seriesId}/season/${seasonNumber}/episode/${episodeNumber}`;
  },

  /**
   * Generate genre URL
   */
  genre: (genre: string, baseUrl = 'https://monstermunchers.club'): string => {
    const slug = genre.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[-]+|[-]+$/g, '');
    return `${baseUrl}/genre/${slug}`;
  },

  /**
   * Generate search URL
   */
  search: (query: string, baseUrl = 'https://monstermunchers.club'): string => {
    return `${baseUrl}/search?q=${encodeURIComponent(query)}`;
  },

  /**
   * Generate collection URL
   */
  collection: (collectionId: number, name: string, baseUrl = 'https://monstermunchers.club'): string => {
    const slug = name.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^[-]+|[-]+$/g, '');
    return `${baseUrl}/collection/${collectionId}/${slug}`;
  }
};

/**
 * Batch submission utilities
 */
export const batchSubmission = {
  /**
   * Submit all movie URLs from a list of movies
   */
  async submitMovies(movies: Array<{ id: number; title: string }>) {
    const urls = movies.map(movie => generateUrls.movie(movie.id, movie.title));
    return await indexNowService.submitUrls(urls);
  },

  /**
   * Submit all series URLs from a list of series
   */
  async submitSeries(series: Array<{ id: number; title: string }>) {
    const urls = series.map(item => generateUrls.series(item.id, item.title));
    return await indexNowService.submitUrls(urls);
  },

  /**
   * Submit all genre URLs from a list of genres
   */
  async submitGenres(genres: string[]) {
    const urls = genres.map(genre => generateUrls.genre(genre));
    return await indexNowService.submitUrls(urls);
  },

  /**
   * Submit full series (all seasons and episodes)
   */
  async submitFullSeries(
    seriesId: number,
    title: string,
    seasons: number[],
    episodesPerSeason: number[]
  ) {
    const urls: string[] = [];

    // Add main series URL
    urls.push(generateUrls.series(seriesId, title));

    // Add season and episode URLs
    seasons.forEach(season => {
      urls.push(generateUrls.season(seriesId, season));

      const episodeCount = episodesPerSeason[season - 1] || 0;
      for (let episode = 1; episode <= episodeCount; episode++) {
        urls.push(generateUrls.episode(seriesId, season, episode));
      }
    });

    return await indexNowService.submitUrls(urls);
  }
};

/**
 * URL validation utilities
 */
export const urlValidation = {
  /**
   * Check if URL is eligible for IndexNow submission
   */
  isEligible(url: string): boolean {
    // Skip localhost and development URLs
    if (url.includes('localhost') || url.includes('127.0.0.1')) {
      return false;
    }

    // Skip admin and private URLs
    if (url.includes('/admin') || url.includes('/private') || url.includes('/dashboard')) {
      return false;
    }

    // Skip search results and pagination
    if (url.includes('/search') || url.includes('?page=') || url.includes('&page=')) {
      return false;
    }

    return true;
  },

  /**
   * Filter eligible URLs from a list
   */
  filterEligible(urls: string[]): string[] {
    return urls.filter(url => this.isEligible(url));
  },

  /**
   * Generate sitemap URLs for IndexNow submission
   */
  generateSitemapUrls(baseUrl: string = 'https://monstermunchers.club'): string[] {
    const urls = [
      `${baseUrl}/`,
      `${baseUrl}/movies`,
      `${baseUrl}/series`,
      `${baseUrl}/trending`,
      `${baseUrl}/new-releases`,
      `${baseUrl}/collections`,
    ];

    // Add common genres
    const genres = [
      'action', 'adventure', 'comedy', 'drama', 'horror', 'thriller',
      'sci-fi', 'romance', 'animation', 'documentary', 'mystery',
      'fantasy', 'crime', 'family', 'war', 'western'
    ];

    genres.forEach(genre => {
      urls.push(generateUrls.genre(genre, baseUrl));
    });

    return this.filterEligible(urls);
  }
};

/**
 * Sitemap integration utilities
 */
export const sitemapIntegration = {
  /**
   * Submit sitemap to IndexNow
   */
  async submitSitemap(baseUrl: string = 'https://monstermunchers.club') {
    const sitemapUrl = `${baseUrl}/sitemap.xml`;
    return await indexNowService.submitUrl(sitemapUrl);
  },

  /**
   * Submit all important pages
   */
  async submitImportantPages(baseUrl: string = 'https://monstermunchers.club') {
    const urls = urlValidation.generateSitemapUrls(baseUrl);
    return await indexNowService.submitUrls(urls);
  }
};

/**
 * Development utilities
 */
export const devUtils = {
  /**
   * Log IndexNow configuration (for debugging)
   */
  logConfig() {
    console.log('🔍 IndexNow Configuration:');
    console.log('  API Key:', indexNowService.getApiKey().substring(0, 8) + '...');
    console.log('  Verification File:', indexNowService.getVerificationFilePath());
    console.log('  Environment:', process.env.NODE_ENV);
  },

  /**
   * Test IndexNow submission with a test URL
   */
  async testSubmission(testUrl?: string) {
    const url = testUrl || 'https://monstermunchers.club/test-indexnow';
    console.log('🧪 Testing IndexNow submission with:', url);

    const result = await indexNowService.submitUrl(url);

    if (result.success) {
      console.log('✅ Test submission successful:', result.message);
    } else {
      console.warn('❌ Test submission failed:', result.message, result.error);
    }

    return result;
  }
};

/**
 * Content-specific submission functions
 */
export const contentSubmission = {
  /**
   * Submit new movie content
   */
  async submitNewMovie(movieId: number, title: string, releaseDate?: string) {
    const url = generateUrls.movie(movieId, title);
    return await indexNowService.submitUrl(url, releaseDate);
  },

  /**
   * Submit new series content
   */
  async submitNewSeries(seriesId: number, title: string, releaseDate?: string) {
    const url = generateUrls.series(seriesId, title);
    return await indexNowService.submitUrl(url, releaseDate);
  },

  /**
   * Submit new season
   */
  async submitNewSeason(seriesId: number, seasonNumber: number, airDate?: string) {
    const url = generateUrls.season(seriesId, seasonNumber);
    return await indexNowService.submitUrl(url, airDate);
  },

  /**
   * Submit new episode
   */
  async submitNewEpisode(
    seriesId: number,
    seasonNumber: number,
    episodeNumber: number,
    airDate?: string
  ) {
    const url = generateUrls.episode(seriesId, seasonNumber, episodeNumber);
    return await indexNowService.submitUrl(url, airDate);
  }
};

export default {
  generateUrls,
  batchSubmission,
  urlValidation,
  sitemapIntegration,
  devUtils,
  contentSubmission
};