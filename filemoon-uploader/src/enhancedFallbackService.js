/**
 * Enhanced Fallback Service
 * Multi-stage fallback system with comprehensive search strategies
 */

import { searchTorrents } from './jackettService.js';
import contentVerificationService from './contentVerificationService.js';

class EnhancedFallbackService {

  constructor() {
    this.verificationService = contentVerificationService;
  }

  /**
   * Get valid season pack with comprehensive fallbacks
   * @param {string} showName - Show name
   * @param {number} season - Season number
   * @param {string} quality - Preferred quality
   * @param {Object} options - Additional options
   * @returns {Promise<Array>} - Valid torrent options
   */
  async getValidSeasonPack(showName, season, quality = '1080p', options = {}) {
    console.log(`🔍 Enhanced search for: ${showName} S${season} (${quality})`);

    const fallbackStrategies = [
      {
        name: 'Primary Multi-Source Search',
        priority: 1,
        execute: () => this.multiSourceSearch(showName, season, quality, options)
      },
      {
        name: 'Quality Degradation',
        priority: 2,
        execute: () => this.qualityDegradationFallback(showName, season, quality, options)
      },
      {
        name: 'Alternative Title Search',
        priority: 3,
        execute: () => this.alternativeTitleFallback(showName, season, quality, options)
      },
      {
        name: 'Year Variation Search',
        priority: 4,
        execute: () => this.yearVariationFallback(showName, season, quality, options)
      },
      {
        name: 'Individual Episodes',
        priority: 5,
        execute: () => this.individualEpisodeFallback(showName, season, quality, options)
      },
      {
        name: 'Broad Search',
        priority: 6,
        execute: () => this.broadSearchFallback(showName, season, quality, options)
      }
    ];

    // Execute fallbacks sequentially
    for (const strategy of fallbackStrategies) {
      try {
        console.log(`🔄 Trying strategy: ${strategy.name} (Priority ${strategy.priority})`);
        const results = await strategy.execute();

        if (results && results.length > 0) {
          console.log(`✅ Success with ${strategy.name}: ${results.length} valid results`);
          return results;
        } else {
          console.log(`❌ ${strategy.name}: No results found`);
        }
      } catch (error) {
        console.error(`❌ ${strategy.name} failed:`, error.message);
      }
    }

    console.log(`❌ All fallback strategies exhausted for ${showName} S${season}`);
    return [];
  }

  /**
   * Multi-source search with content verification
   */
  async multiSourceSearch(showName, season, quality, options = {}) {
    const searchConfig = {
      category: 'TV',
      season,
      quality,
      verified: options.verified || false,
      minSeeders: options.minSeeders || 3,
      ...options
    };

    console.log(`   🔍 Searching multiple sources...`);

    // Get results from primary search
    const primaryResults = await searchTorrents(showName, searchConfig);

    if (!primaryResults || primaryResults.length === 0) {
      return [];
    }

    console.log(`   📊 Found ${primaryResults.length} raw results`);

    // Verify content for each torrent
    const verifiedResults = await this.verificationService.verifyMultipleTorrents(
      primaryResults.slice(0, 10), // Limit to top 10 for performance
      showName,
      season
    );

    // Filter valid results with good confidence
    const validResults = verifiedResults.filter(result =>
      result.verification.isValid && result.verification.confidence >= 0.6
    );

    console.log(`   ✅ ${validResults.length} torrents passed content verification`);

    return validResults.map(result => ({
      ...result,
      verified: result.verification.isValid,
      confidence: result.verification.confidence,
      verification: result.verification
    }));
  }

  /**
   * Quality degradation fallback
   */
  async qualityDegradationFallback(showName, season, initialQuality, options = {}) {
    const qualityHierarchy = ['1080p', '720p', '480p', 'any'];
    const initialIndex = qualityHierarchy.indexOf(initialQuality);

    console.log(`   📉 Trying quality degradation from ${initialQuality}...`);

    for (let i = initialIndex + 1; i < qualityHierarchy.length; i++) {
      const quality = qualityHierarchy[i];
      console.log(`   🔍 Trying ${quality} quality...`);

      try {
        const results = await this.multiSourceSearch(showName, season, quality, {
          ...options,
          qualityFallback: true
        });

        if (results.length > 0) {
          console.log(`   ✅ Found ${results.length} results with ${quality} quality`);
          return results.map(result => ({
            ...result,
            qualityFallback: true,
            originalQuality: initialQuality
          }));
        }
      } catch (error) {
        console.error(`   ❌ ${quality} search failed:`, error.message);
      }
    }

    return [];
  }

  /**
   * Alternative title search using TMDB and IMDB
   */
  async alternativeTitleFallback(showName, season, quality, options = {}) {
    console.log(`   🔄 Searching for alternative titles...`);

    try {
      // Get alternative titles from TMDB
      const alternativeTitles = await this.getAlternativeTitles(showName);
      console.log(`   📋 Found ${alternativeTitles.length} alternative titles: ${alternativeTitles.join(', ')}`);

      const allResults = [];

      for (const altTitle of alternativeTitles) {
        try {
          console.log(`   🔍 Searching for: "${altTitle}"`);
          const results = await this.multiSourceSearch(altTitle, season, quality, {
            ...options,
            alternativeTitle: true,
            originalTitle: showName
          });

          if (results.length > 0) {
            console.log(`   ✅ Found ${results.length} results for "${altTitle}"`);
            allResults.push(...results);
          }
        } catch (error) {
          console.error(`   ❌ Search failed for "${altTitle}":`, error.message);
        }
      }

      // Remove duplicates and sort by confidence
      const uniqueResults = this.deduplicateResults(allResults);
      const sortedResults = uniqueResults.sort((a, b) => b.confidence - a.confidence);

      if (sortedResults.length > 0) {
        console.log(`   ✅ Total unique results: ${sortedResults.length}`);
        return sortedResults;
      }

    } catch (error) {
      console.error(`   ❌ Alternative title search failed:`, error.message);
    }

    return [];
  }

  /**
   * Year variation fallback
   */
  async yearVariationFallback(showName, season, quality, options = {}) {
    console.log(`   📅 Trying year variations...`);

    try {
      const currentYear = new Date().getFullYear();
      const yearVariations = [
        currentYear,
        currentYear - 1,
        currentYear + 1,
        currentYear - 2,
        currentYear + 2
      ];

      const allResults = [];

      for (const year of yearVariations) {
        try {
          const yearShowName = `${showName} (${year})`;
          console.log(`   🔍 Searching for: "${yearShowName}"`);

          const results = await this.multiSourceSearch(yearShowName, season, quality, {
            ...options,
            yearVariation: true,
            year: year
          });

          if (results.length > 0) {
            console.log(`   ✅ Found ${results.length} results for ${year}`);
            allResults.push(...results);
          }
        } catch (error) {
          console.error(`   ❌ Year ${year} search failed:`, error.message);
        }
      }

      // Sort by confidence and remove duplicates
      const uniqueResults = this.deduplicateResults(allResults);
      const sortedResults = uniqueResults.sort((a, b) => b.confidence - a.confidence);

      if (sortedResults.length > 0) {
        console.log(`   ✅ Found ${sortedResults.length} results with year variations`);
        return sortedResults;
      }

    } catch (error) {
      console.error(`   ❌ Year variation search failed:`, error.message);
    }

    return [];
  }

  /**
   * Individual episode fallback
   */
  async individualEpisodeFallback(showName, season, quality, options = {}) {
    console.log(`   📺 Trying individual episodes...`);

    try {
      const expectedEpisodes = await this.verificationService.getExpectedEpisodeCount(showName, season);
      if (expectedEpisodes === 0) {
        console.log(`   ❌ Could not determine episode count for ${showName} S${season}`);
        return [];
      }

      console.log(`   📊 Expected ${expectedEpisodes} episodes`);

      const episodes = [];
      const maxEpisodes = Math.min(expectedEpisodes, 24); // Limit to 24 for performance

      for (let episode = 1; episode <= maxEpisodes; episode++) {
        try {
          const episodeTitle = `${showName} S${String(season).padStart(2, '0')}E${String(episode).padStart(2, '0')}`;
          console.log(`   🔍 Searching for: ${episodeTitle}`);

          const episodeResults = await searchTorrents(episodeTitle, {
            category: 'TV',
            quality,
            minSeeders: options.minSeeders || 2,
            ...options
          });

          if (episodeResults && episodeResults.length > 0) {
            const bestResult = episodeResults[0];
            episodes.push({
              ...bestResult,
              episodeTitle,
              season,
              episode,
              individualEpisode: true
            });

            console.log(`   ✅ Found episode ${episode}: ${bestResult.title}`);
          }
        } catch (error) {
          console.error(`   ❌ Episode ${episode} search failed:`, error.message);
        }
      }

      if (episodes.length > 0) {
        console.log(`   ✅ Found ${episodes.length} individual episodes`);
        return episodes;
      }

    } catch (error) {
      console.error(`   ❌ Individual episode fallback failed:`, error.message);
    }

    return [];
  }

  /**
   * Broad search fallback
   */
  async broadSearchFallback(showName, season, quality, options = {}) {
    console.log(`   🌐 Trying broad search...`);

    try {
      const broadTerms = [
        showName,
        `${showName} ${quality}`,
        `${showName} S${season}`,
        `${showName} Complete`,
        `${showName} Season ${season}`
      ];

      const allResults = [];

      for (const term of broadTerms) {
        try {
          console.log(`   🔍 Broad search: "${term}"`);

          const results = await searchTorrents(term, {
            category: 'TV',
            quality,
            minSeeders: options.minSeeders || 1,
            ...options,
            broadSearch: true
          });

          if (results && results.length > 0) {
            console.log(`   ✅ Found ${results.length} results for "${term}"`);
            allResults.push(...results);
          }
        } catch (error) {
          console.error(`   ❌ Broad search failed for "${term}":`, error.message);
        }
      }

      // Sort by seeders and remove duplicates
      const uniqueResults = this.deduplicateResults(allResults);
      const sortedResults = uniqueResults.sort((a, b) => (b.seeders || 0) - (a.seeders || 0));

      if (sortedResults.length > 0) {
        console.log(`   ✅ Found ${sortedResults.length} results with broad search`);
        return sortedResults;
      }

    } catch (error) {
      console.error(`   ❌ Broad search fallback failed:`, error.message);
    }

    return [];
  }

  /**
   * Get alternative titles from TMDB
   */
  async getAlternativeTitles(showName) {
    const alternatives = [showName];

    try {
      // Try to get TMDB data
      const { getShowDetails } = await import('./tmdbService.js');
      const showDetails = await getShowDetails(showName);

      if (showDetails) {
        // Add original title if different
        if (showDetails.name && showDetails.name !== showName) {
          alternatives.push(showDetails.name);
        }

        // Add alternative titles
        if (showDetails.alternative_titles) {
          for (const altTitle of showDetails.alternative_titles) {
            if (altTitle.title && !alternatives.includes(altTitle.title)) {
              alternatives.push(altTitle.title);
            }
          }
        }

        // Add title with year if available
        if (showDetails.first_air_date) {
          const year = new Date(showDetails.first_air_date).getFullYear();
          const yearTitle = `${showDetails.name} (${year})`;
          if (!alternatives.includes(yearTitle)) {
            alternatives.push(yearTitle);
          }
        }
      }
    } catch (error) {
      console.warn('Could not get alternative titles:', error.message);
    }

    return alternatives;
  }

  /**
   * Remove duplicate results
   */
  deduplicateResults(results) {
    const seen = new Set();
    return results.filter(result => {
      const key = `${result.hash || result.torrent_hash}-${result.title}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Flag for manual review
   */
  flagForManualReview(showName, season, reason) {
    console.log(`🚨 MANUAL REVIEW REQUIRED: ${showName} S${season}`);
    console.log(`   Reason: ${reason}`);

    // You could implement a notification system here
    // await notificationService.sendManualReviewAlert(showName, season, reason);
  }

  /**
   * Enhanced torrent search with validation
   */
  async searchWithValidation(searchQuery, searchConfig = {}) {
    const results = await searchTorrents(searchQuery, searchConfig);

    if (!results || results.length === 0) {
      return [];
    }

    // Filter and validate results
    const validatedResults = [];
    const maxResults = searchConfig.maxResults || 10;

    for (const result of results.slice(0, maxResults)) {
      try {
        // Basic validation
        if (!result.hash || !result.title) continue;

        // Content verification (lightweight for performance)
        const verification = await this.verificationService.verifyTorrentContent(
          result.hash,
          searchQuery,
          searchConfig.season || 1,
          result.title
        );

        if (verification.isValid) {
          validatedResults.push({
            ...result,
            verification,
            validated: true
          });
        }
      } catch (error) {
        console.warn(`Validation failed for ${result.title}:`, error.message);
      }
    }

    return validatedResults;
  }
}

export default new EnhancedFallbackService();