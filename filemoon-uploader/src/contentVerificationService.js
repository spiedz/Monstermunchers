/**
 * Content Verification Service
 * Validates torrent content to prevent hash mismatches and wrong content downloads
 */

import axios from 'axios';
import { CONFIG } from './config.js';

class ContentVerificationService {

  /**
   * Verify that a torrent matches expected content before downloading
   * @param {string} torrentHash - The torrent hash to verify
   * @param {string} expectedShow - Expected show name
   * @param {number} expectedSeason - Expected season number
   * @param {string} expectedTitle - Expected torrent title (from search)
   * @returns {Promise<Object>} - Verification result
   */
  async verifyTorrentContent(torrentHash, expectedShow, expectedSeason, expectedTitle) {
    const verification = {
      isValid: false,
      hashValid: false,
      contentMatch: false,
      titleMatch: 0,
      episodeCount: 0,
      expectedEpisodes: 0,
      issues: [],
      warnings: [],
      confidence: 0
    };

    try {
      console.log(`🔍 Verifying torrent content: ${torrentHash.substring(0, 12)}...`);
      console.log(`   Expected: ${expectedShow} S${expectedSeason}`);

      // Stage 1: Basic hash validation
      verification.hashValid = this.isValidTorrentHash(torrentHash);
      if (!verification.hashValid) {
        verification.issues.push('Invalid torrent hash format');
        return verification;
      }

      // Stage 2: Title similarity check (prevents wrong content)
      verification.titleMatch = this.calculateTitleSimilarity(expectedTitle, expectedShow);
      console.log(`   Title similarity: ${(verification.titleMatch * 100).toFixed(0)}%`);

      if (verification.titleMatch < 0.4) {
        verification.issues.push(`Title mismatch: "${expectedTitle}" vs "${expectedShow}"`);
        return verification;
      }

      // Stage 3: Get torrent metadata and files
      const metadata = await this.getTorrentMetadata(torrentHash);
      if (!metadata || !metadata.files) {
        verification.issues.push('Unable to get torrent metadata');
        return verification;
      }

      // Stage 4: Extract and analyze media files
      const mediaFiles = metadata.files.filter(file => this.isMediaFile(file.name));

      if (mediaFiles.length === 0) {
        verification.issues.push('No media files found in torrent');
        return verification;
      }

      console.log(`   Found ${mediaFiles.length} media files`);

      // Stage 5: Episode pattern analysis
      const episodeAnalysis = this.analyzeEpisodePatterns(mediaFiles, expectedShow);
      verification.episodeCount = episodeAnalysis.episodes.length;
      verification.expectedEpisodes = await this.getExpectedEpisodeCount(expectedShow, expectedSeason);

      console.log(`   Episodes found: ${verification.episodeCount}`);
      console.log(`   Expected: ${verification.expectedEpisodes}`);

      // Stage 6: Season matching
      verification.contentMatch = episodeAnalysis.seasons.includes(expectedSeason);

      if (!verification.contentMatch) {
        verification.issues.push(`Season ${expectedSeason} not found in torrent content`);
        verification.issues.push(`Available seasons: ${episodeAnalysis.seasons.join(', ')}`);
      }

      // Stage 7: Content title validation
      const contentTitle = this.extractContentTitle(metadata.name, episodeAnalysis.episodes);
      const contentTitleMatch = this.calculateTitleSimilarity(contentTitle, expectedShow);

      console.log(`   Content title: "${contentTitle}"`);
      console.log(`   Content title match: ${(contentTitleMatch * 100).toFixed(0)}%`);

      // Stage 8: Episode count validation
      let episodeCountValid = true;
      if (verification.expectedEpisodes > 0) {
        const ratio = verification.episodeCount / verification.expectedEpisodes;
        if (ratio < 0.8) {
          episodeCountValid = false;
          verification.warnings.push(`Episode count too low: ${verification.episodeCount}/${verification.expectedEpisodes}`);
        } else if (ratio > 1.5) {
          episodeCountValid = false;
          verification.warnings.push(`Episode count too high: ${verification.episodeCount}/${verification.expectedEpisodes}`);
        }
      }

      // Stage 9: Final validation calculation
      const titleWeight = 0.4;
      const contentWeight = 0.3;
      const episodeWeight = 0.2;
      const hashWeight = 0.1;

      verification.confidence = (
        (verification.titleMatch * titleWeight) +
        (verification.contentMatch ? contentWeight : 0) +
        (episodeCountValid ? episodeWeight : 0) +
        (verification.hashValid ? hashWeight : 0)
      );

      verification.isValid = verification.confidence >= 0.6; // 60% confidence threshold

      console.log(`   Final confidence: ${(verification.confidence * 100).toFixed(0)}%`);
      console.log(`   Result: ${verification.isValid ? '✅ VALID' : '❌ INVALID'}`);

      if (verification.issues.length > 0) {
        console.log(`   Issues: ${verification.issues.join(', ')}`);
      }
      if (verification.warnings.length > 0) {
        console.log(`   Warnings: ${verification.warnings.join(', ')}`);
      }

    } catch (error) {
      verification.issues.push(`Verification error: ${error.message}`);
      console.error(`❌ Content verification failed: ${error.message}`);
    }

    return verification;
  }

  /**
   * Validate torrent hash format
   */
  isValidTorrentHash(hash) {
    if (!hash || typeof hash !== 'string') return false;

    // Remove any common prefixes
    const cleanHash = hash.replace(/^ magnet:\?xt=urn:btih:/, '');

    // Check for 40-character hex string (SHA1 hash)
    return /^[a-fA-F0-9]{40}$/.test(cleanHash);
  }

  /**
   * Calculate title similarity using multiple algorithms
   */
  calculateTitleSimilarity(title1, title2) {
    if (!title1 || !title2) return 0;

    // Clean both titles
    const cleanTitle1 = this.cleanTitle(title1);
    const cleanTitle2 = this.cleanTitle(title2);

    // Exact match
    if (cleanTitle1.toLowerCase() === cleanTitle2.toLowerCase()) {
      return 1.0;
    }

    // Contains match
    if (cleanTitle1.toLowerCase().includes(cleanTitle2.toLowerCase()) ||
        cleanTitle2.toLowerCase().includes(cleanTitle1.toLowerCase())) {
      return 0.9;
    }

    // Word-based similarity
    const words1 = cleanTitle1.toLowerCase().split(/\s+/);
    const words2 = cleanTitle2.toLowerCase().split(/\s+/);

    const commonWords = words1.filter(word => words2.includes(word));
    const uniqueWords = [...new Set([...words1, ...words2])];

    if (uniqueWords.length === 0) return 0;

    const jaccardSimilarity = commonWords.length / uniqueWords.length;

    return Math.max(jaccardSimilarity, 0.1); // Minimum 10% similarity
  }

  /**
   * Clean title for comparison
   */
  cleanTitle(title) {
    return title
      .replace(/\s*S\d+\s*.*$/i, '') // Remove season info
      .replace(/\s*\(?\d{4}\)?\)?\s*$/i, '') // Remove year
      .replace(/\s*\[[^\]]*\]\s*/g, '') // Remove brackets
      .replace(/\s*[._-]+\s*/g, ' ') // Replace separators
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim();
  }

  /**
   * Get torrent metadata from qBittorrent
   */
  async getTorrentMetadata(torrentHash) {
    try {
      const { getTorrentInfo } = await import('./qbittorrentClient.js');
      const torrentInfo = await getTorrentInfo(torrentHash);

      if (!torrentInfo) {
        // Fallback: Try to get basic info from hash
        return {
          name: this.extractTitleFromHash(torrentHash),
          files: [],
          size: 0
        };
      }

      return {
        name: torrentInfo.name,
        files: torrentInfo.files || [],
        size: torrentInfo.size || 0
      };
    } catch (error) {
      console.error('Failed to get torrent metadata:', error.message);
      return null;
    }
  }

  /**
   * Extract title from torrent hash when metadata unavailable
   */
  extractTitleFromHash(hash) {
    // This is a fallback - return generic title
    return `Torrent ${hash.substring(0, 8)}`;
  }

  /**
   * Check if file is a media file
   */
  isMediaFile(filename) {
    const videoExtensions = [
      '.mkv', '.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm',
      '.m4v', '.3gp', '.mpg', '.mpeg', '.ts', '.m2ts'
    ];

    const ext = filename.toLowerCase().split('.').pop();
    return videoExtensions.includes('.' + ext);
  }

  /**
   * Analyze episode patterns in files
   */
  analyzeEpisodePatterns(files, expectedShow) {
    const episodes = [];
    const seasons = new Set();
    const patterns = [
      { regex: /S(\d+)E(\d+)/i, season: 1, episode: 2 },           // S01E01
      { regex: /Season\s*(\d+).*Episode\s*(\d+)/i, season: 1, episode: 2 }, // Season 1 Episode 1
      { regex: /(\d+)x(\d+)/i, season: 1, episode: 2 },               // 1x01
      { regex: /Episode\s*(\d+)/i, season: null, episode: 1 },         // Episode 1
      { regex: /E(\d+)\b/i, season: null, episode: 1 },               // E01
      { regex: /(\d+)\.(mkv|mp4|avi|mov)$/i, season: null, episode: 1 } // 01.mkv
    ];

    files.forEach(file => {
      for (const pattern of patterns) {
        const match = file.name.match(pattern.regex);
        if (match) {
          const season = pattern.season ? parseInt(match[pattern.season]) : null;
          const episode = parseInt(match[pattern.episode]);

          // Skip if episode number is too high (likely not a TV episode)
          if (episode > 50) continue;

          episodes.push({
            season,
            episode,
            filename: file.name,
            size: file.size || 0
          });

          if (season !== null) {
            seasons.add(season);
          }

          break; // Use first match
        }
      }
    });

    // Remove duplicates and sort
    const uniqueEpisodes = episodes.filter((ep, index, arr) =>
      arr.findIndex(e => e.season === ep.season && e.episode === ep.episode) === index
    ).sort((a, b) => {
      if (a.season !== b.season) return a.season - b.season;
      return a.episode - b.episode;
    });

    return {
      episodes: uniqueEpisodes,
      seasons: Array.from(seasons).sort((a, b) => a - b)
    };
  }

  /**
   * Extract content title from torrent name and episodes
   */
  extractContentTitle(torrentName, episodes) {
    if (episodes.length === 0) return torrentName;

    // Try to extract a cleaner title from torrent name
    const titlePatterns = [
      /^(.+?)\s+S\d+/i,    // "Show Name S01"
      /^(.+?)\s+Season/i,   // "Show Name Season"
      /^(.+?)\s*\(/,       // "Show Name ("
      /^(.+?)\s*\[/,       // "Show Name ["
      /^(.+?)\s+\./,       // "Show Name."
      /^(.+?)\s+-/,        // "Show Name -"
      /^(.+?)\s+_/,        // "Show Name _"
    ];

    for (const pattern of titlePatterns) {
      const match = torrentName.match(pattern);
      if (match) {
        return this.cleanTitle(match[1]);
      }
    }

    // Fallback: use first episode filename to infer title
    if (episodes.length > 0) {
      const firstEpisode = episodes[0].filename;
      const episodeTitle = firstEpisode
        .replace(/S\d+E\d+/i, '')
        .replace(/\d+x\d+/i, '')
        .replace(/Episode\s*\d+/i, '')
        .replace(/\[[^\]]*\]/g, '')
        .replace(/\([^\)]*\)/g, '')
        .replace(/\.[^.]+$/, '')
        .trim();

      if (episodeTitle) {
        return episodeTitle;
      }
    }

    return torrentName;
  }

  /**
   * Get expected episode count for a show/season
   */
  async getExpectedEpisodeCount(showName, season) {
    try {
      // Try to get info from TMDB
      const { getShowDetails } = await import('./tmdbService.js');
      const showDetails = await getShowDetails(showName);

      if (showDetails && showDetails.seasons) {
        const seasonInfo = showDetails.seasons.find(s => s.season_number === season);
        if (seasonInfo) {
          return seasonInfo.episode_count;
        }
      }
    } catch (error) {
      console.warn('Could not get TMDB episode count:', error.message);
    }

    // Fallback estimates for common shows
    const commonEpisodes = {
      'Dark': { 1: 8, 2: 8, 3: 8 },
      'Friends': { 1: 24, 2: 24, 3: 25, 4: 24, 5: 24, 6: 25, 7: 24, 8: 24, 9: 24, 10: 18 },
      'Breaking Bad': { 1: 7, 2: 13, 3: 13, 4: 13, 5: 16 },
      'Game of Thrones': { 1: 10, 2: 10, 3: 10, 4: 10, 5: 10, 6: 10, 7: 7, 8: 6 },
      'The Walking Dead': { 1: 6, 2: 13, 3: 16, 4: 16, 5: 22, 6: 16, 7: 16, 8: 16, 9: 16, 10: 22, 11: 24 }
    };

    return commonEpisodes[showName]?.[season] || 0;
  }

  /**
   * Batch verify multiple torrents
   */
  async verifyMultipleTorrents(torrents, expectedShow, expectedSeason) {
    const results = [];

    console.log(`🔍 Batch verifying ${torrents.length} torrents for ${expectedShow} S${expectedSeason}`);

    for (const torrent of torrents) {
      const verification = await this.verifyTorrentContent(
        torrent.hash || torrent.torrent_hash,
        expectedShow,
        expectedSeason,
        torrent.title
      );

      results.push({
        ...torrent,
        verification
      });
    }

    // Sort by verification score
    return results.sort((a, b) => b.verification.confidence - a.verification.confidence);
  }
}

export default new ContentVerificationService();