/**
 * TV Show Helper
 * Utilities for handling TV show episodes and naming
 */

/**
 * Parse S01E01 format from title
 * FIXED: Added word boundary checks to prevent false positives
 */
export function parseEpisodeInfo(title) {
  const match = title.match(/\bS(\d+)E(\d+)\b/i);
  
  if (match) {
    return {
      season: parseInt(match[1], 10),
      episode: parseInt(match[2], 10)
    };
  }
  
  return null;
}

/**
 * Format episode name
 * Example: "Breaking Bad" S01E01 -> "Breaking Bad - S01E01"
 */
export function formatEpisodeName(showName, season, episode) {
  const seasonStr = season.toString().padStart(2, '0');
  const episodeStr = episode.toString().padStart(2, '0');
  return `${showName} - S${seasonStr}E${episodeStr}`;
}

/**
 * Extract show name from torrent title
 * Removes quality tags, episode info, and release group
 */
export function extractShowName(title) {
  // * Remove episode info (S01E01, etc.)
  let cleaned = title.replace(/S\d+E\d+/gi, '');
  
  // * Remove common quality tags
  cleaned = cleaned.replace(/\b(1080p|720p|480p|2160p|4K|BluRay|WEB-DL|WEBRip|HDTV|x264|x265|H\.?264|H\.?265|HEVC|AAC|AC3|DTS|5\.1|DD5\.1)\b/gi, '');
  
  // * Remove year
  cleaned = cleaned.replace(/\b(19|20)\d{2}\b/g, '');
  
  // * Remove release group (usually in brackets or after dash at end)
  cleaned = cleaned.replace(/\[[^\]]+\]$/g, '');
  cleaned = cleaned.replace(/-[^-]+$/g, '');
  
  // * Clean up extra spaces and dots
  cleaned = cleaned.replace(/[._]/g, ' ');
  cleaned = cleaned.replace(/\s+/g, ' ');
  
  return cleaned.trim();
}

/**
 * Check if a title is a TV show
 * FIXED: Added word boundary checks to prevent false positives like "9 Songs"
 */
export function isTVShow(title) {
  return /\bS\d+E\d+\b/i.test(title);
}

/**
 * Generate TV show metadata from title
 */
export function generateTVMetadata(title) {
  const episodeInfo = parseEpisodeInfo(title);
  
  if (!episodeInfo) {
    return null;
  }
  
  const showName = extractShowName(title);
  
  return {
    type: 'tv',
    title: formatEpisodeName(showName, episodeInfo.season, episodeInfo.episode),
    show_name: showName,
    season: episodeInfo.season,
    episode: episodeInfo.episode
  };
}

/**
 * Batch generate metadata for full season
 * Input: "Breaking Bad", 1, 13
 * Output: Array of episode metadata
 */
export function generateSeasonEpisodes(showName, season, episodeCount) {
  const episodes = [];
  
  for (let i = 1; i <= episodeCount; i++) {
    episodes.push({
      type: 'tv',
      title: formatEpisodeName(showName, season, i),
      show_name: showName,
      season,
      episode: i
    });
  }
  
  return episodes;
}

export default {
  parseEpisodeInfo,
  formatEpisodeName,
  extractShowName,
  isTVShow,
  generateTVMetadata,
  generateSeasonEpisodes
};




