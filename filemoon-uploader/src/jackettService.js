/**
 * Prowlarr/Jackett Integration
 * Search for torrents across multiple indexers using Prowlarr (preferred) or Jackett (fallback)
 */

import axios from 'axios';
import dotenv from 'dotenv';
import parseTorrent from 'parse-torrent';
import { PROWLARR, JACKETT, QUALITY, SIZE_LIMITS, TORRENT } from './config.js';

dotenv.config();

// * Use Prowlarr if enabled, otherwise fall back to Jackett
const USE_PROWLARR = PROWLARR.ENABLED && PROWLARR.API_KEY;
const INDEXER_URL = USE_PROWLARR ? PROWLARR.URL : JACKETT.URL;
const INDEXER_API_KEY = USE_PROWLARR ? PROWLARR.API_KEY : JACKETT.API_KEY;
const INDEXER_NAME = USE_PROWLARR ? 'Prowlarr' : 'Jackett';

/**
 * Search for torrents using Prowlarr or Jackett
 * @param {string} query - Search query (e.g., "Inception 2010")
 * @param {string} category - Category filter (2000=Movies, 5000=TV)
 * @returns {Promise<Array>} - Array of torrent results
 */
export async function searchTorrents(query, category = null) {
  try {
    if (!INDEXER_API_KEY) {
      throw new Error(`${INDEXER_NAME} API key not configured. Check your .env file.`);
    }
    
    console.log(`🔍 Searching ${INDEXER_NAME} for: "${query}"`);
    console.log(`📡 ${INDEXER_NAME} URL: ${INDEXER_URL}`);
    console.log(`🔑 API Key configured: ${INDEXER_API_KEY ? 'Yes' : 'No'}`);
    
    // * Prowlarr uses /api/v1/search, Jackett uses /api/v2.0/indexers/all/results
    let url, params, headers;
    
    if (USE_PROWLARR) {
      // * Prowlarr API format
      url = `${INDEXER_URL}/api/v1/search`;
      params = {
        query: query,
        type: 'search'
      };
      if (category) {
        params.categories = category; // * Prowlarr uses 'categories' (lowercase)
        console.log(`📁 Category filter: ${category}`);
      }
      headers = {
        'X-Api-Key': INDEXER_API_KEY,
        'Accept': 'application/json'
      };
    } else {
      // * Jackett API format (legacy)
      url = `${INDEXER_URL}/api/v2.0/indexers/all/results`;
      params = {
        apikey: INDEXER_API_KEY,
        Query: query
      };
    if (category) {
        params.Category = category;
      console.log(`📁 Category filter: ${category}`);
      }
      headers = {
        'Accept': 'application/json'
      };
    }
    
    console.log(`🌐 Request URL: ${url}`);
    console.log(`📋 Params:`, params);
    
    const response = await axios.get(url, {
      params,
      headers
    });
    
    console.log(`📊 Response status: ${response.status}`);
    console.log(`📦 Response data type: ${typeof response.data}`);
    
    // * Prowlarr returns array directly, Jackett returns {Results: [...]}
    const results = Array.isArray(response.data) ? response.data : (response.data.Results || []);
    
    console.log(`✅ Found ${results.length} results from ${INDEXER_NAME}`);
    
    // * Parse and format results (process async to get hashes)
    // ! IMPORTANT: Both Prowlarr and Jackett provide InfoHash
    // ! Field names: Prowlarr uses same format as Jackett for most fields
    const formattedResults = await Promise.all(results.map(async (result) => {
      // * Handle both lowercase and uppercase field names
      const title = result.Title || result.title || '';
      let magnetUrl = result.MagnetUri || result.magnetUrl;
      let infoHash = result.InfoHash || result.infoHash; // * Use InfoHash from response first!
      let failed = false;
      
      // * ALWAYS construct proper magnet URL from InfoHash (most reliable)
      // * This ensures compatibility with qBittorrent which prefers magnets
      if (infoHash && title) {
        magnetUrl = `magnet:?xt=urn:btih:${infoHash}&dn=${encodeURIComponent(title)}`;
        console.log(`  ✅ ${title.substring(0, 40)}... | Hash: ${infoHash.substring(0, 10)}...`);
      }
      // * If we have magnet but no hash, try to extract it
      else if (magnetUrl && !infoHash) {
        infoHash = extractInfoHash(magnetUrl);
        if (infoHash) {
          console.log(`  🔍 ${title.substring(0, 40)}... | Extracted hash from magnet`);
        } else {
          console.log(`  ⚠️  ${title.substring(0, 40)}... | Failed to extract hash`);
          failed = true;
        }
      }
      // * If we have both, great!
      else if (magnetUrl && infoHash) {
        console.log(`  ✅ ${title.substring(0, 40)}... | Has magnet + hash`);
      }
      // * If we have neither, try to download torrent file
      else if (!magnetUrl && !infoHash && (result.Link || result.link)) {
        const downloadLink = result.Link || result.link;
        try {
          const torrentResponse = await axios.get(downloadLink, {
            responseType: 'arraybuffer',
            timeout: 10000,
            maxRedirects: 5
          });
          
          const parsed = await parseTorrent(Buffer.from(torrentResponse.data));
          infoHash = parsed.infoHash;
          magnetUrl = `magnet:?xt=urn:btih:${infoHash}&dn=${encodeURIComponent(parsed.name)}`;
          
          console.log(`  ✅ ${title.substring(0, 40)}... | Downloaded torrent file`);
        } catch (err) {
          console.log(`  ❌ ${title.substring(0, 40)}... | Failed: ${err.message}`);
          failed = true;
        }
      }
      // * No way to get hash
      else {
        failed = true;
      }
      
      return {
        title: title,
        size: result.Size || result.size || 0,
        seeders: result.Seeders || result.seeders || 0,
        peers: result.Peers || result.peers || 0,
        magnetUrl: magnetUrl,
        infoHash: infoHash,
        indexer: result.Tracker || result.indexer || 'Unknown',
        publishDate: result.PublishDate || result.publishDate,
        category: result.CategoryDesc || result.categories?.join(',') || '',
        downloadUrl: result.Link || result.link,
        failed: failed, // ! Track if this torrent failed
        // * Quality indicators
        quality: detectQuality(title),
        resolution: detectResolution(title),
        codec: detectCodec(title)
      };
    }));
    
    // * Filter out failed torrents AND torrents without hashes
    const workingTorrents = formattedResults.filter(r => r.infoHash && !r.failed);
    console.log(`🔗 Results with valid hashes: ${workingTorrents.length} / ${formattedResults.length}`);
    
    if (workingTorrents.length === 0) {
      console.warn('⚠️  No working torrents found! All torrents either failed to fetch or have no hash.');
    }
    
    return workingTorrents; // * Only return working results with valid magnet/hash
    
  } catch (error) {
    console.error(`❌ ${INDEXER_NAME} search failed:`, error.message);
    throw error;
  }
}

/**
 * Enhanced multi-search strategy with intelligent ranking
 * Searches multiple query variations in parallel and ranks results by quality, seeders, and title match
 */
export async function searchMovieEnhanced(title, year = null, options = {}) {
  const {
    maxQueries = 5,
    prioritize1080p = true,
    minSeeders = 1,
    maxResults = 50
  } = options;

  console.log(`🚀 Enhanced movie search: "${title}" (${year || 'no year'})`);

  // Generate multiple search query variations
  const queries = generateMovieSearchQueries(title, year, prioritize1080p);

  // Execute searches in parallel
  const searchResults = await executeParallelSearches(queries.slice(0, maxQueries), '2000', maxResults);

  // Enhanced ranking with quality, seeders, and title match scoring
  const rankedResults = rankTorrentsIntelligently(searchResults, title, year, 'movie');

  console.log(`📊 Enhanced search found ${rankedResults.length} total results`);
  if (rankedResults.length > 0) {
    console.log(`🏆 Best result: ${rankedResults[0].title} (${rankedResults[0].seeders} seeders, ${rankedResults[0].quality || 'unknown'})`);
  }

  return rankedResults;
}

/**
 * Generate multiple search query variations for movies
 */
function generateMovieSearchQueries(title, year, prioritize1080p) {
  const queries = [];

  // Primary queries
  if (year) {
    queries.push(`${title} ${year}`);                    // Standard: "Inception 2010"
    queries.push(`${title} (${year})`);                  // Alternative: "Inception (2010)"
  }
  queries.push(title);                                   // Fallback without year

  // Quality-specific queries (prioritize 1080p)
  if (prioritize1080p) {
    if (year) queries.push(`${title} ${year} 1080p`);
    queries.push(`${title} 1080p`);
    queries.push(`${title} BluRay`);                     // BluRay often implies 1080p+
  }

  // Year variations (for movies that might be indexed incorrectly)
  if (year) {
    queries.push(`${title} ${year-1}`);
    queries.push(`${title} ${year+1}`);
  }

  // Alternative formats
  if (year) queries.push(`${title}.${year}`);            // "Inception.2010"

  return queries.filter((q, i, arr) => arr.indexOf(q) === i); // Remove duplicates
}

/**
 * Execute multiple searches in parallel
 */
async function executeParallelSearches(queries, category, maxResults = 50) {
  console.log(`🔍 Executing ${queries.length} parallel searches...`);

  const searchPromises = queries.map(async (query, index) => {
    try {
      console.log(`   Query ${index + 1}: "${query}"`);
      const results = await searchTorrents(query, category);
      return { query, results, index, success: true };
    } catch (error) {
      console.warn(`   ❌ Query ${index + 1} failed:`, error.message);
      return { query, results: [], index, success: false, error };
    }
  });

  const allResults = await Promise.allSettled(searchPromises);

  // Combine and deduplicate results
  const combinedResults = [];
  const seenHashes = new Set();

  allResults.forEach(result => {
    if (result.status === 'fulfilled' && result.value.success) {
      result.value.results.forEach(torrent => {
        if (torrent.infoHash && !seenHashes.has(torrent.infoHash)) {
          seenHashes.add(torrent.infoHash);
          combinedResults.push({
            ...torrent,
            searchQuery: result.value.query,
            queryIndex: result.value.index
          });
        }
      });
    }
  });

  console.log(`📋 Combined results: ${combinedResults.length} unique torrents`);
  return combinedResults;
}

/**
 * Intelligent torrent ranking system
 */
function rankTorrentsIntelligently(torrents, targetTitle, targetYear, type) {
  console.log(`🧠 Ranking ${torrents.length} torrents intelligently...`);

  return torrents
    .map(torrent => {
      const score = calculateIntelligentScore(torrent, targetTitle, targetYear, type);
      return { ...torrent, intelligentScore: score };
    })
    .sort((a, b) => b.intelligentScore - a.intelligentScore);
}

/**
 * Calculate intelligent score for torrent ranking
 */
function calculateIntelligentScore(torrent, targetTitle, targetYear, type) {
  let score = 0;

  // 1. Seeder/Peer score (most important for downloadability)
  const seeders = torrent.seeders || 0;
  const peers = torrent.peers || 0;
  score += seeders * 10;  // 10 points per seeder
  score += peers * 2;     // 2 points per peer

  // 2. Title match score (accuracy)
  const titleScore = calculateAdvancedTitleMatch(torrent.title, targetTitle, targetYear);
  score += titleScore * 15;  // Multiply by 15 for emphasis

  // 3. Quality score (prioritize 1080p and high quality)
  const qualityScore = calculateQualityScore(torrent.title, torrent.quality);
  score += qualityScore * 20;  // Quality is very important

  // 4. Source trust score (TorrentLeech and reputable sources)
  const sourceScore = calculateSourceScore(torrent.indexer, torrent.title);
  score += sourceScore;

  // 5. Size appropriateness
  const sizeScore = calculateSizeScore(torrent.size, type);
  score += sizeScore;

  // 6. Freshness bonus (newer torrents might be healthier)
  if (torrent.publishDate) {
    const daysOld = (Date.now() - new Date(torrent.publishDate)) / (1000 * 60 * 60 * 24);
    if (daysOld < 30) score += 20;  // Fresh torrents get bonus
    else if (daysOld < 90) score += 10;
  }

  // 7. Language bonus (English preferred)
  if (torrent.title && !/(?:dub|sub(?:ed|titiled)?|french|german|spanish|italian)/i.test(torrent.title)) {
    score += 15;  // English bonus
  }

  return Math.round(score);
}

/**
 * Advanced title matching with fuzzy logic
 */
function calculateAdvancedTitleMatch(torrentTitle, targetTitle, targetYear) {
  let score = 0;
  const normalizedTorrent = torrentTitle.toLowerCase();
  const normalizedTarget = targetTitle.toLowerCase();

  // Exact title match
  if (normalizedTorrent.includes(normalizedTarget)) {
    score += 50;
  } else {
    // Partial word matching
    const targetWords = normalizedTarget.split(/\s+/);
    const torrentWords = normalizedTorrent.split(/\s+/);

    const matchedWords = targetWords.filter(word =>
      torrentWords.some(tWord => tWord.includes(word) || word.includes(tWord))
    );

    score += (matchedWords.length / targetWords.length) * 40;
  }

  // Year match bonus
  if (targetYear) {
    const yearRegex = new RegExp(`\\b${targetYear}\\b`);
    if (yearRegex.test(torrentTitle)) {
      score += 20;
    }
    // Year close match (±1)
    else if (new RegExp(`\\b${targetYear-1}\\b|\\b${targetYear+1}\\b`).test(torrentTitle)) {
      score += 10;
    }
  }

  // Penalty for unwanted terms
  const unwantedTerms = /(?:cam|ts|scr|dvdscr|telecine|xxx|porn|sample|extra|deleted|removed)/i;
  if (unwantedTerms.test(torrentTitle)) {
    score -= 30;
  }

  // Bonus for clean titles (no extra tags)
  const cleanTitle = /^[^.]*[^.\s]*(?:\.(?:1080|720|480)p)?\.(?:web-?dl|blu-?ray|webrip|hdtv)/i;
  if (cleanTitle.test(torrentTitle)) {
    score += 10;
  }

  return Math.max(0, score);
}

/**
 * Calculate quality score (prioritize 1080p)
 */
function calculateQualityScore(title, quality) {
  let score = 0;
  const titleLower = title.toLowerCase();

  // Explicit quality detection
  if (titleLower.includes('1080p')) score += 50;
  else if (titleLower.includes('720p')) score += 35;
  else if (titleLower.includes('480p')) score += 20;
  else if (titleLower.includes('4k') || titleLower.includes('2160p')) score += 60;

  // Source quality
  if (titleLower.includes('web-dl') || titleLower.includes('webdl')) score += 30;
  else if (titleLower.includes('blu-ray') || titleLower.includes('bluray') || titleLower.includes('bdremux')) score += 40;
  else if (titleLower.includes('webrip')) score += 25;
  else if (titleLower.includes('hdtv')) score += 20;

  // Encode quality
  if (titleLower.includes('x264') || titleLower.includes('h264')) score += 10;
  if (titleLower.includes('x265') || titleLower.includes('hevc')) score += 15;

  // Release group quality
  const reputableGroups = /(?:yify|yts|rartv|rarbg|psa|fgt|evo|sparks|frame|dimension| killers|tbs|mpeg|x264)/i;
  if (reputableGroups.test(title)) {
    score += 10;
  }

  return score;
}

/**
 * Calculate source trust score
 */
function calculateSourceScore(indexer, title) {
  let score = 0;

  // TorrentLeech gets massive bonus
  if (indexer && indexer.toLowerCase().includes('torrentleech')) {
    score += 500;
  }

  // Other premium sources
  if (indexer && /(?:btn|ptp|hd-torrents|ahd)/i.test(indexer)) {
    score += 200;
  }

  // Reputable public sources
  if (indexer && /(?:rarbg|yts|1337x|eztv|ettv)/i.test(indexer)) {
    score += 100;
  }

  // Release group bonuses
  const eliteGroups = /(?:yify|yts|rartv|rarbg|psa|fgt|evo|sparks|frame|dimension|killers|tbs|mpeg)/i;
  if (eliteGroups.test(title)) {
    score += 50;
  }

  return score;
}

/**
 * Calculate size appropriateness score
 */
function calculateSizeScore(size, type) {
  if (!size) return 0;

  const sizeGB = size / (1024 * 1024 * 1024);
  let score = 0;

  if (type === 'movie') {
    // Ideal movie size: 1GB - 8GB for 1080p
    if (sizeGB >= 1 && sizeGB <= 8) {
      score += 20;
    } else if (sizeGB >= 0.8 && sizeGB <= 12) {
      score += 10;
    } else if (sizeGB < 0.5 || sizeGB > 20) {
      score -= 10;  // Penalty for too small or too large
    }
  }

  return score;
}

/**
 * Search for a specific movie (original function for backward compatibility)
 */
export async function searchMovie(title, year = null) {
  const query = year ? `${title} ${year}` : title;
  return searchTorrents(query, '2000'); // * 2000 = Movies category
}

/**
 * Search for TV season packs (complete seasons)
 * @param {string} showName - The TV show name
 * @param {number} season - Season number
 * @returns {Array} Season pack torrent results
 */
export async function searchTVSeasonPack(showName, season) {
  const seasonStr = season.toString().padStart(2, '0');
  
  // * Multiple search strategies with fallbacks
  const searchStrategies = [
    `${showName} S${seasonStr}`,                    // "Game of Thrones S05"
    `${showName} Season ${season}`,                 // "Game of Thrones Season 5"
    `${showName} S${seasonStr} Complete`,           // "Game of Thrones S05 Complete"
    `${showName} S${seasonStr} Season Pack`,        // "Game of Thrones S05 Season Pack"
    `${showName} Complete Season ${season}`,        // "Game of Thrones Complete Season 5"
    `${showName} S${seasonStr} Full Season`,        // "Game of Thrones S05 Full Season"
    `${showName} S${seasonStr} Collection`,         // "Game of Thrones S05 Collection"
    `${showName} S${seasonStr} Boxset`,             // "Game of Thrones S05 Boxset"
    `${showName} S${seasonStr} Bundle`,             // "Game of Thrones S05 Bundle"
    `${showName} S${seasonStr} Pack`,               // "Game of Thrones S05 Pack"
    `${showName} S${seasonStr} All Episodes`,       // "Game of Thrones S05 All Episodes"
  ];
  
  let allResults = [];
  let successfulSearches = 0;
  
  console.log(`🔍 Searching for season pack with ${searchStrategies.length} strategies...`);
  
  for (let i = 0; i < searchStrategies.length; i++) {
    const query = searchStrategies[i];
    console.log(`   Strategy ${i + 1}/${searchStrategies.length}: "${query}"`);
    
    try {
      const results = await searchTorrents(query, '5000'); // * 5000 = TV category
      
      if (results && results.length > 0) {
        console.log(`   ✅ Found ${results.length} results`);
        allResults = allResults.concat(results);
        successfulSearches++;
        
        // * If we found good results with early strategies, we can stop
        if (i < 3 && results.length >= 5) {
          console.log(`   🎯 Early success with strategy ${i + 1}, stopping search`);
          break;
        }
      } else {
        console.log(`   ❌ No results`);
      }
    } catch (error) {
      console.log(`   ⚠️  Search failed: ${error.message}`);
    }
  }
  
  if (allResults.length === 0) {
    console.log(`❌ No season pack results found with any strategy for ${showName} S${seasonStr}`);
    return [];
  }
  
  // * Remove duplicates based on infoHash
  const uniqueResults = [];
  const seenHashes = new Set();
  
  for (const result of allResults) {
    if (!seenHashes.has(result.infoHash)) {
      seenHashes.add(result.infoHash);
      uniqueResults.push(result);
    }
  }
  
  console.log(`📋 Found ${uniqueResults.length} unique season pack torrents (${successfulSearches} successful searches)`);
  
  const results = uniqueResults;
  
  console.log(`📋 Found ${results.length} potential season pack torrents`);
  
  // * Season pack patterns (opposite of individual episode filtering)
  const seasonPackPatterns = [
    /Complete.*Season/i,                   // Complete Season
    /Season.*Complete/i,                   // Season Complete
    /S\d{2}.*Complete/i,                   // S01 Complete
    /Complete.*S\d{2}/i,                   // Complete S01
    /Full.*Season/i,                       // Full Season
    /Season.*Full/i,                       // Season Full
    /All.*Episodes/i,                      // All Episodes
    /\bPack\b/i,                          // Pack
    /Season\s*\d+$/i,                     // Just "Season 1" at end
    /Collection/i,                        // Collection
    /Boxset/i,                           // Boxset
    /Bundle/i                            // Bundle
  ];
  
  // * Filter for season packs only
  const seasonPackResults = results.filter(r => {
    const title = r.title;
    const sizeGB = r.size / 1024 / 1024 / 1024;
    
    // * Check if this is a season pack by patterns
    const isSeasonPack = seasonPackPatterns.some(pattern => pattern.test(title));
    
    // * Check if size suggests season pack (flexible for different show types)
    // * For animated shows like Rick and Morty, season packs can be smaller (3-5GB)
    // * For live-action shows, they're typically larger (10GB+)
    const isLargeEnough = sizeGB > 3; // * Season packs are usually 3GB+ (flexible for different show types)
    
    // * Must NOT contain specific episode numbers (e.g., S01E01)
    const hasSpecificEpisode = /S\d{1,2}E\d{1,2}/i.test(title);
    
    if ((isSeasonPack || isLargeEnough) && !hasSpecificEpisode) {
      console.log(`   ✅ Season pack: ${title.substring(0, 60)}... (${sizeGB.toFixed(1)}GB)`);
      return true;
    } else {
      console.log(`   🚫 Filtered: ${title.substring(0, 60)}... (${sizeGB.toFixed(1)}GB) - Not season pack`);
      return false;
    }
  });
  
  // * Show name matching
  const normalizedShowName = showName.toLowerCase().replace(/[^a-z0-9\s]/g, '');
  const showWords = normalizedShowName.split(/\s+/).filter(w => w.length > 2);
  
  const showMatchResults = seasonPackResults.filter(r => {
    const normalizedTitle = r.title.toLowerCase().replace(/[^a-z0-9\s]/g, '');
    
    // * Check if at least 80% of show name words are present
    const matchedWords = showWords.filter(word => normalizedTitle.includes(word));
    const matchRatio = matchedWords.length / showWords.length;
    
    if (matchRatio < 0.8) {
      console.log(`   🚫 Filtered: ${r.title.substring(0, 60)}... - Show name mismatch`);
      return false;
    }
    
    return true;
  });
  
  console.log(`📋 After filtering: ${showMatchResults.length} season pack torrents`);
  
  // * Apply the same advanced filtering logic as individual episodes
  const sortedResults = showMatchResults.sort((a, b) => {
    // * 1. TorrentLeech priority (private tracker reliability)
    const aIsTorrentLeech = a.indexer && (a.indexer.toLowerCase().includes('torrentleech') || a.indexer.toLowerCase().includes('tl'));
    const bIsTorrentLeech = b.indexer && (b.indexer.toLowerCase().includes('torrentleech') || b.indexer.toLowerCase().includes('tl'));
    if (aIsTorrentLeech !== bIsTorrentLeech) {
      return bIsTorrentLeech ? 1 : -1;
    }
    
    // * 2. Seeders (important for speed)
    if (a.seeders !== b.seeders) {
      return b.seeders - a.seeders;
    }
    
    // * 3. Peers count (alternative popularity indicator)
    if (a.peers !== b.peers) {
      return b.peers - a.peers;
    }
    
    // * 4. REMUX preference (highest quality)
    const aIsRemux = /REMUX/i.test(a.title);
    const bIsRemux = /REMUX/i.test(b.title);
    if (aIsRemux !== bIsRemux) {
      return bIsRemux ? 1 : -1;
    }
    
    // * 5. Quality score
    const qualityScores = { 'WEB-DL': 5, 'BluRay': 4, 'WEBRip': 3, 'HDTV': 2, 'Unknown': 1 };
    const aQualityScore = qualityScores[a.quality] || 0;
    const bQualityScore = qualityScores[b.quality] || 0;
    if (aQualityScore !== bQualityScore) {
      return bQualityScore - aQualityScore;
    }
    
    // * 5. Size (prefer smaller for faster transfers)
    return a.size - b.size;
  });
  
  return sortedResults;
}

/**
 * Search for a TV episode with enhanced filtering and fallback strategies
 */
export async function searchTVEpisode(showName, season, episode, quality = '1080p', options = {}) {
  console.log(`🔍 Enhanced TV episode search: ${showName} S${season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')} (${quality})`);

  try {
    // * Try enhanced fallback service for comprehensive search with content verification
    const enhancedFallbackService = await import('./enhancedFallbackService.js');
    const enhancedResults = await enhancedFallbackService.default.getValidSeasonPack(showName, season, quality, {
      episodeSpecific: true,
      targetEpisode: episode,
      maxResults: 10,
      verified: true,
      minSeeders: options.minSeeders || 3,
      ...options
    });

    // * Filter results for the specific episode we need
    const episodeSpecificResults = enhancedResults.filter(result => {
      const title = result.title.toLowerCase();
      const seasonEpisodePattern = new RegExp(`S0?${season}E0?${episode}\\b`, 'i');
      const altEpisodePattern = new RegExp(`${season}x0?${episode}\\b`, 'i');

      return seasonEpisodePattern.test(title) || altEpisodePattern.test(title);
    });

    if (episodeSpecificResults.length > 0) {
      console.log(`✅ Enhanced search found ${episodeSpecificResults.length} verified episode results`);
      return episodeSpecificResults.map(result => ({
        ...result,
        enhancedSearch: true,
        contentVerified: result.verification?.isValid || false,
        confidence: result.confidence || 0
      }));
    }

    console.log(`⚠️  Enhanced search didn't find specific episode, falling back to traditional search`);
  } catch (error) {
    console.warn(`⚠️  Enhanced search failed, using traditional search: ${error.message}`);
  }

  // * Fallback to traditional search if enhanced search fails
  const query = `${showName} S${season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')}`;
  const results = await searchTorrents(query, '5000'); // * 5000 = TV category

  console.log(`🔍 Traditional search for: ${query}`);
  console.log(`📊 Initial results: ${results.length} torrents`);

  // * STEP 1: Filter out season packs (comprehensive patterns)
  const seasonPackPatterns = [
    // * Multi-episode patterns
    /S\d{2}[Ee]\d{2}[-~\s+]+E?\d{2}/i,  // S01E01-E07 or S01E01-07 or S01E01+E02 or S01e01 07
    /S\d{2}E\d{2}E\d{2}/i,                // S01E01E02 (back to back)
    /S\d{2}[-~\s]\d{2}/i,                 // S01-07 or S01 07
    /\d+x\d+[-~\s+]\d+/i,                 // 1x01-07 or 1x01 07 or 1x01+02
    /E\d{2}[-~\s+]E\d{2}/i,               // E01-E07 or E01 E07 or E01+E02
    // * Season pack keywords
    /Complete.*Season/i,                   // Complete Season
    /Season.*Complete/i,                   // Season Complete
    /S\d{2}.*Complete/i,                   // S01 Complete
    /Complete.*S\d{2}/i,                   // Complete S01
    /Full.*Season/i,                       // Full Season
    /Season.*Full/i,                       // Season Full
    /All.*Episodes/i,                      // All Episodes
    /\bPack\b/i,                          // Pack
    /Season\s*\d+$/i,                     // Just "Season 1" at end
    // * Multi-GB indicators (single episodes rarely exceed 5GB in 1080p)
    /\d{2,3}\s*GB/i                       // 10GB, 15GB, etc (likely season pack)
  ];

  const singleEpisodeResults = results.filter(r => {
    const title = r.title;
    const sizeGB = r.size / 1024 / 1024 / 1024;

    // * Check if this is a season pack
    const isSeasonPack = seasonPackPatterns.some(pattern => pattern.test(title));

    // * Also filter by size (single 1080p episodes are typically 1-5GB)
    const isTooLarge = sizeGB > 8; // * Likely a season pack or multi-episode

    if (isSeasonPack || isTooLarge) {
      console.log(`   🚫 Filtered: ${title.substring(0, 60)}... (${sizeGB.toFixed(1)}GB) - Season pack`);
      return false;
    }

    return true;
  });

  console.log(`📋 After season pack filter: ${singleEpisodeResults.length} torrents`);

  // * STEP 2: Strict show name matching
  const normalizedShowName = showName.toLowerCase().replace(/[^a-z0-9\s]/g, '');
  const showWords = normalizedShowName.split(/\s+/).filter(w => w.length > 2);

  const showMatchResults = singleEpisodeResults.filter(r => {
    const normalizedTitle = r.title.toLowerCase().replace(/[^a-z0-9\s]/g, '');

    // * Check if at least 80% of show name words are present
    const matchedWords = showWords.filter(word => normalizedTitle.includes(word));
    const matchRatio = matchedWords.length / showWords.length;

    if (matchRatio < 0.8) {
      console.log(`   🚫 Filtered: ${r.title.substring(0, 60)}... - Show name mismatch`);
      return false;
    }

    return true;
  });

  console.log(`📋 After show name filter: ${showMatchResults.length} torrents`);

  // * STEP 3: Strict episode number matching
  const episodePattern = new RegExp(`S0?${season}E0?${episode}\\b`, 'i'); // S01E01 or S1E1
  const strictEpisodeResults = showMatchResults.filter(r => {
    const hasExactEpisode = episodePattern.test(r.title);

    if (!hasExactEpisode) {
      console.log(`   🚫 Filtered: ${r.title.substring(0, 60)}... - Wrong episode number`);
      return false;
    }

    // * Also ensure it doesn't have OTHER episode numbers (e.g., S01E02 when we want S01E01)
    const episodeNumbersFound = r.title.match(/[Ss]\d{1,2}[Ee]\d{1,2}/g) || [];
    const targetEpisode = `S${season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')}`.toLowerCase();

    const hasOnlyTargetEpisode = episodeNumbersFound.every(ep =>
      ep.toLowerCase().replace(/s0?/, 's').replace(/e0?/, 'e') === targetEpisode.replace(/s0?/, 's').replace(/e0?/, 'e')
    );

    if (!hasOnlyTargetEpisode && episodeNumbersFound.length > 1) {
      console.log(`   🚫 Filtered: ${r.title.substring(0, 60)}... - Multiple episode numbers found`);
      return false;
    }

    return true;
  });

  console.log(`📋 After episode number filter: ${strictEpisodeResults.length} torrents`);

  // * Return filtered results or fall back
  if (strictEpisodeResults.length > 0) {
    console.log(`   ✅ Found ${strictEpisodeResults.length} high-quality matches (traditional search)`);
    return strictEpisodeResults.map(result => ({
      ...result,
      enhancedSearch: false,
      contentVerified: false
    }));
  } else if (showMatchResults.length > 0) {
    console.log(`   ⚠️  Using ${showMatchResults.length} results (episode validation relaxed)`);
    return showMatchResults.map(result => ({
      ...result,
      enhancedSearch: false,
      contentVerified: false
    }));
  } else if (singleEpisodeResults.length > 0) {
    console.log(`   ⚠️  Using ${singleEpisodeResults.length} results (show name validation relaxed)`);
    return singleEpisodeResults.map(result => ({
      ...result,
      enhancedSearch: false,
      contentVerified: false
    }));
  } else {
    console.log(`   ⚠️  No filtered results, using all ${results.length} results`);
    return results.map(result => ({
      ...result,
      enhancedSearch: false,
      contentVerified: false
    }));
  }
}

/**
 * Get best torrent from results
 * Prioritizes: seeders > title match > quality > size
 * NOTE: Seeders prioritized first for maximum download speed
 */
export function selectBestTorrent(results, preferences = {}) {
  if (!results || results.length === 0) {
    return null;
  }
  
  const {
    minSeeders = TORRENT.MIN_SEEDERS,
    preferredQuality = QUALITY.PREFER,
    maxSizeGB = SIZE_LIMITS.MAX_GB,
    minSizeGB = SIZE_LIMITS.MIN_GB,
    searchTitle = '' // * Expected title for matching
  } = preferences;
  
  // * Trusted release groups and language filters
  const foreignLanguages = ['iTALiAN', 'iTA', 'FRENCH', 'GERMAN', 'SPANISH', 'RUSSIAN', 'POLISH', 'MULTi', 'HINDI', 'JAPANESE', 'KOREAN'];
  
  // * Filter by preferences
  let filtered = results.filter(r => {
    // * Skip foreign language releases (unless English is explicitly mentioned)
    const hasForeignLang = foreignLanguages.some(lang => r.title.toUpperCase().includes(lang));
    const hasEnglish = /\bENG\b|\bENGLISH\b/i.test(r.title);
    if (hasForeignLang && !hasEnglish) {
      return false;
    }
    
    const sizeGB = r.size / 1024 / 1024 / 1024;
    
    // * Apply size filters
    if (sizeGB > maxSizeGB || sizeGB < minSizeGB) {
      return false;
    }
    
    // * 🛡️ HEALTH VERIFICATION: Apply seeders filter (more flexible to prevent "no peers" failures)
    // * Consider both seeders and peers for better torrent selection
    // * Much more lenient requirements to avoid rejecting potentially good torrents
    const isBluRay = /BLURAY|BLU-RAY/i.test(r.title);
    const isHighQuality = r.isTorrentLeech || /REMUX|WEB-DL|WEBRIP/i.test(r.title) || isBluRay;
    const totalPeers = (r.seeders || 0) + (r.peers || 0);

    // * Very flexible minimum requirements - prioritize getting torrents that have some activity
    const MIN_HEALTHY_SEEDERS = isHighQuality ? 1 : 2;
    const MIN_TOTAL_ACTIVITY = 1; // At least some seeder or peer activity

    // * Check if torrent has minimum activity
    const hasActivity = r.seeders >= MIN_HEALTHY_SEEDERS || totalPeers >= MIN_TOTAL_ACTIVITY;

    if (!hasActivity) {
      console.log(`   🚫 Skipping "${r.title.substring(0, 40)}..." - No activity (${r.seeders} seeders, ${r.peers || 0} peers)`);
      return false;
    }

    // * Warning for low-seed torrents but allow them
    if (r.seeders < 3 && totalPeers < 5) {
      console.log(`   ⚠️  Low activity warning for "${r.title.substring(0, 40)}..." - ${r.seeders} seeders, ${r.peers || 0} peers`);
    }
    
    // * Filter out CAM/TS if configured
    if (QUALITY.AVOID_CAM && r.quality === 'CAM') {
      return false;
    }
    
    if (QUALITY.AVOID_TS && r.quality === 'TS') {
      return false;
    }
    
    // * Filter by min/max quality
    const resolutionOrder = ['480p', '720p', '1080p', '2160p'];
    const minIndex = resolutionOrder.indexOf(QUALITY.MIN);
    const maxIndex = resolutionOrder.indexOf(QUALITY.MAX);
    const currentIndex = resolutionOrder.indexOf(r.resolution);
    
    if (currentIndex !== -1) {
      if (minIndex !== -1 && currentIndex < minIndex) {
        return false;
      }
      if (maxIndex !== -1 && currentIndex > maxIndex) {
        return false;
      }
    }
    
    return true;
  });
  
  if (filtered.length === 0) {
    console.warn('⚠️  No torrents match preferences, relaxing filters...');
    // * Relax minSeeders requirement
    filtered = results.filter(r => {
      const sizeGB = r.size / 1024 / 1024 / 1024;
      return sizeGB <= maxSizeGB && sizeGB >= minSizeGB;
    });
  }
  
  if (filtered.length === 0) {
    console.warn('⚠️  Still no matches, using all results');
    filtered = results;
  }
  
  // * Calculate title match score and release group bonus
  const trustedGroups = ['YTS', 'YIFY', 'RARBG', 'PSA', 'FGT', 'EVO', 'SPARKS', 'AMZN', 'GalaxyRG', 'TGx', 'ETRG', 'ION10', 'NTb', 'FLUX', 'playWEB', 'TEPES'];
  const trustedTVGroups = ['KILLERS', 'DIMENSION', 'TBS', 'AFG', 'MeGusta', 'SYNCOPY', 'MZABI', 'MIXED', 'GLHF', 'CAKES', 'NTG'];
  
  filtered.forEach(r => {
    r.titleScore = calculateTitleMatch(r.title, searchTitle);
    
    // * Bonus for trusted release groups
    r.trustedGroup = trustedGroups.some(group => r.title.includes(group));
    
    // * Additional bonus for TV-specific trusted groups
    r.trustedTVGroup = trustedTVGroups.some(group => r.title.includes(group));
    
    // * PRIORITY: TorrentLeech indexer (private tracker with best quality)
    r.isTorrentLeech = r.indexer && (r.indexer.toLowerCase().includes('torrentleech') || r.indexer.toLowerCase().includes('tl'));
    
    // * REPACK/PROPER detection (fixed/improved releases)
    r.isRepack = /REPACK/i.test(r.title);
    r.isProper = /PROPER/i.test(r.title);
    r.hasQualityTag = r.isRepack || r.isProper;
    
    // * Detect if likely single-file torrent (better for TV episodes)
    // * Single episode files are typically named with proper episode tags
    const hasSingleEpisodeMarkers = /S\d{1,2}E\d{1,2}[\s\.\-](?!E\d)/i.test(r.title); // S01E01 not followed by another episode
    const hasProperNaming = /\.(mkv|mp4|avi)$/i.test(r.title) || r.title.includes('x264') || r.title.includes('x265');
    const reasonableSize = (r.size / 1024 / 1024 / 1024) < 8; // Less than 8GB
    
    r.likelySingleFile = hasSingleEpisodeMarkers && reasonableSize;
    r.hasProperNaming = hasProperNaming;
    
    // * Detect season packs (complete season downloads)
    // * Season packs typically have: S02, Season 2, Complete, Pack, or multiple episodes
    const hasSeasonPackMarkers = /S\d{1,2}(?!E\d)|Season\s*\d+|Complete|Pack|Box/i.test(r.title);
    const hasMultipleEpisodes = /S\d+E\d+.*S\d+E\d+/i.test(r.title); // Multiple episodes in title
    const isLargeSize = (r.size / 1024 / 1024 / 1024) > 3; // More than 3GB (typical for season packs)
    const hasSeasonQuality = /1080p|720p|BluRay|WEB-DL/i.test(r.title); // High quality season pack
    
    r.isSeasonPack = (hasSeasonPackMarkers || hasMultipleEpisodes) && isLargeSize && hasSeasonQuality;
  });
  
  // * For TV episodes, ensure the torrent matches the exact episode
  const episodeMatch = searchTitle.match(/S(\d+)E(\d+)/i);
  if (episodeMatch) {
    const [, season, episode] = episodeMatch;
    const episodePattern = new RegExp(`S0?${season}E0?${episode}\\b`, 'i'); // S01E01 or S1E1
    
    const beforeFilter = filtered.length;
    filtered = filtered.filter(r => episodePattern.test(r.title));
    
    if (filtered.length === 0) {
      console.warn(`⚠️  No torrents match episode S${season}E${episode}, keeping all ${beforeFilter} results`);
      filtered = results.filter(r => {
        const sizeGB = r.size / 1024 / 1024 / 1024;
        return sizeGB <= maxSizeGB && sizeGB >= minSizeGB;
      });
    } else {
      console.log(`   ✅ Found ${filtered.length} torrents matching S${season}E${episode} (filtered out ${beforeFilter - filtered.length} wrong episodes)`);
    }
  } else if (!searchTitle.match(/S\d+E\d+/i)) {
  // * Filter out TV shows if searching for a movie
    const beforeFilter = filtered.length;
    filtered = filtered.filter(r => !(/S\d+E\d+/i.test(r.title)));
    if (filtered.length < beforeFilter) {
      console.log(`🚫 Filtered out ${beforeFilter - filtered.length} TV show results`);
    }
  }
  
  if (filtered.length === 0) {
    console.warn('⚠️  No results after TV filter, keeping all');
    filtered = results;
    filtered.forEach(r => {
      r.titleScore = calculateTitleMatch(r.title, searchTitle);
    });
  }
  
  // * Check if this is a TV episode search (must have specific episode number)
  // * Season pack searches (like "Rick and Morty S04") should use movie ranking logic
  const isSearchingTVEpisode = /S\d+E\d+/i.test(searchTitle);
  
  // * For season pack searches, prioritize seeders more heavily
  const isSeasonPackSearch = !isSearchingTVEpisode && /S\d+$/i.test(searchTitle);
  
  // * Sort by different criteria for TV vs Movies
  console.log(`🎯 RANKING ${filtered.length} torrents for ${isSearchingTVEpisode ? 'TV episode' : isSeasonPackSearch ? 'season pack' : 'movie'} search`);
  filtered.sort((a, b) => {
    if (isSeasonPackSearch) {
      // * SEASON PACK RANKING: Prioritize season matching first, then seeders
      // * Strategy: Correct season > high seeders > quality > title match
      
      // * 1. SEASON MATCHING (MOST IMPORTANT - must match the requested season!)
      const extractSeasons = (title) => {
        const seasonMatches = title.match(/S(\d{1,2})/gi);
        return seasonMatches ? seasonMatches.map(match => parseInt(match.substring(1))) : [];
      };

      const requestedSeason = searchTitle.match(/S(\d{1,2})/i);
      if (requestedSeason) {
        const requestedSeasonNum = parseInt(requestedSeason[1]);
        const aSeasons = extractSeasons(a.title);
        const bSeasons = extractSeasons(b.title);

        // * Check if torrent contains ONLY the requested season (no multi-season packs)
        const aMatchesExactSeason = aSeasons.length === 1 && aSeasons[0] === requestedSeasonNum;
        const bMatchesExactSeason = bSeasons.length === 1 && bSeasons[0] === requestedSeasonNum;

        // * Prioritize torrents that match exactly the requested season (not multi-season)
        if (aMatchesExactSeason !== bMatchesExactSeason) {
          return bMatchesExactSeason ? 1 : -1;
        }

        // * If neither matches exactly, check if either contains the requested season among others
        const aContainsSeason = aSeasons.includes(requestedSeasonNum);
        const bContainsSeason = bSeasons.includes(requestedSeasonNum);

        if (aContainsSeason !== bContainsSeason) {
          return bContainsSeason ? 1 : -1;  // * Contains requested season wins
        }
      }
      
      // * 2. TorrentLeech priority (private tracker reliability + SPEED BONUS)
      // * Give TorrentLeech torrents a MASSIVE advantage - treat them as having +500 virtual seeders
      if (a.isTorrentLeech !== b.isTorrentLeech) {
        return b.isTorrentLeech ? 1 : -1;
      }
      
      // * 3. Seeders (important for season packs - speed matters!)
      // * TorrentLeech gets a 500-seeder bonus to ensure it wins even with lower real seeders
      const aEffectiveSeeders = a.seeders + (a.isTorrentLeech ? 500 : 0);
      const bEffectiveSeeders = b.seeders + (b.isTorrentLeech ? 500 : 0);
      if (aEffectiveSeeders !== bEffectiveSeeders) {
        return bEffectiveSeeders - aEffectiveSeeders;
      }
      
      // * 4. Peers count (alternative popularity indicator)
      if (a.peers !== b.peers) {
        return b.peers - a.peers;
      }
      
      // * 5. REMUX preference (highest quality)
      const aIsRemux = /REMUX/i.test(a.title);
      const bIsRemux = /REMUX/i.test(b.title);
      if (aIsRemux !== bIsRemux) {
        return bIsRemux ? 1 : -1;
      }
      
      // * 6. Quality score
      const qualityScores = { 'WEB-DL': 5, 'BluRay': 4, 'WEBRip': 3, 'HDTV': 2, 'Unknown': 1 };
      const aQualityScore = qualityScores[a.quality] || 0;
      const bQualityScore = qualityScores[b.quality] || 0;
      if (aQualityScore !== bQualityScore) {
        return bQualityScore - aQualityScore;
      }
      
      // * 7. Title match score (now properly considered after season matching)
      if (a.titleScore !== b.titleScore) {
        return b.titleScore - a.titleScore;
      }
      
      // * 8. Size (prefer smaller for faster transfers)
      return a.size - b.size;
      
    } else if (isSearchingTVEpisode) {
      // * TV EPISODE RANKING: season packs > single-file > REPACK/PROPER > TorrentLeech > seeders > title match > quality > size
      
      // * 1. Season packs first (for complete season downloads)
      if (a.isSeasonPack !== b.isSeasonPack) {
        return b.isSeasonPack ? 1 : -1;
      }
      
      // * 2. Single-file torrents second (for individual episodes)
      if (a.likelySingleFile !== b.likelySingleFile) {
        return b.likelySingleFile ? 1 : -1;
      }
      
      // * 3. REPACK/PROPER episodes (fixed versions of problematic releases)
      if (a.hasQualityTag !== b.hasQualityTag) {
        return b.hasQualityTag ? 1 : -1;
      }
      
      // * 4. TorrentLeech priority (private tracker reliability + SPEED BONUS)
      // * Give TorrentLeech torrents a MASSIVE advantage - treat them as having +500 virtual seeders
      if (a.isTorrentLeech !== b.isTorrentLeech) {
        return b.isTorrentLeech ? 1 : -1;
      }
      
      // * 5. Seeders (important for speed)
      // * TorrentLeech gets a 500-seeder bonus to ensure it wins even with lower real seeders
      const aEffectiveSeeders = a.seeders + (a.isTorrentLeech ? 500 : 0);
      const bEffectiveSeeders = b.seeders + (b.isTorrentLeech ? 500 : 0);
      if (aEffectiveSeeders !== bEffectiveSeeders) {
        return bEffectiveSeeders - aEffectiveSeeders;
      }
      
      // * 6. Grab count (popularity indicator - more grabs = more trusted)
      if (a.grabs !== b.grabs) {
        return b.grabs - a.grabs;
      }
      
      // * 7. Title match score
    if (a.titleScore !== b.titleScore) {
      return b.titleScore - a.titleScore;
    }
    
      // * 8. TV-specific trusted groups
      if (a.trustedTVGroup !== b.trustedTVGroup) {
        return b.trustedTVGroup ? -1 : 1;
      }
      
      // * 9. General trusted groups
      if (a.trustedGroup !== b.trustedGroup) {
        return b.trustedGroup ? -1 : 1;
      }
      
      // * 10. Proper file naming
      if (a.hasProperNaming !== b.hasProperNaming) {
        return b.hasProperNaming ? -1 : 1;
      }
      
      // * 11. Quality score
      const qualityScores = { 'WEB-DL': 5, 'BluRay': 4, 'WEBRip': 3, 'HDTV': 2, 'Unknown': 1 };
      const aQualityScore = qualityScores[a.quality] || 0;
      const bQualityScore = qualityScores[b.quality] || 0;
      if (aQualityScore !== bQualityScore) {
        return bQualityScore - aQualityScore;
      }
      
      // * 12. Size (prefer smaller for faster transfers, TV episodes should be compact)
      return a.size - b.size;
    } else {
      // * MOVIE RANKING: Same advanced logic as season packs for consistency
      // * Strategy: Prioritize TorrentLeech, REMUX, high seeders, and quality
      
      // * 1. TorrentLeech priority (private tracker reliability + SPEED BONUS)
      // * Give TorrentLeech torrents a MASSIVE advantage - treat them as having +500 virtual seeders
      if (a.isTorrentLeech !== b.isTorrentLeech) {
        return b.isTorrentLeech ? 1 : -1;
      }
      
      // * 2. REMUX preference (highest quality - should be top priority after TorrentLeech)
      const aIsRemux = /REMUX/i.test(a.title);
      const bIsRemux = /REMUX/i.test(b.title);
      if (aIsRemux !== bIsRemux) {
        return bIsRemux ? 1 : -1;
      }
      
      // * 3. Balanced quality vs seeders (practical approach)
      // * High seeders (>50) can overcome quality differences for practical downloads
      const aHighSeeders = a.seeders > 50;
      const bHighSeeders = b.seeders > 50;
      
      // * If one has high seeders and the other doesn't, prefer high seeders (unless quality gap is huge)
      if (aHighSeeders !== bHighSeeders) {
        const aQualityScore = a.quality === 'BluRay' ? 50 : a.quality === 'WEB-DL' ? 40 : a.quality === 'WEBRip' ? 30 : a.quality === 'HDTV' ? 20 : a.quality === 'BrRip' ? 10 : 0;
        const bQualityScore = b.quality === 'BluRay' ? 50 : b.quality === 'WEB-DL' ? 40 : b.quality === 'WEBRip' ? 30 : b.quality === 'HDTV' ? 20 : b.quality === 'BrRip' ? 10 : 0;
        
        // * Only prefer quality if it's a significant gap (BluRay vs BrRip = 40 point difference)
        if (Math.abs(aQualityScore - bQualityScore) > 30 && !aHighSeeders && bHighSeeders) {
          return bQualityScore - aQualityScore; // Quality wins
        } else if (Math.abs(aQualityScore - bQualityScore) > 30 && aHighSeeders && !bHighSeeders) {
          return bQualityScore - aQualityScore; // Quality wins
        } else {
          return bHighSeeders ? 1 : -1; // High seeders win for practical downloads
        }
      }
      
      // * 4. Quality score (when seeder counts are similar)
      const qualityScores = { 'BluRay': 50, 'WEB-DL': 40, 'WEBRip': 30, 'HDTV': 20, 'BrRip': 10, 'Unknown': 0 };
      const aQualityScore = qualityScores[a.quality] || 0;
      const bQualityScore = qualityScores[b.quality] || 0;
      if (aQualityScore !== bQualityScore) {
        return bQualityScore - aQualityScore;
      }
      
      // * 5. Seeders (important for speed)
      // * TorrentLeech gets a 200-seeder bonus (reduced from 500 to be more balanced)
      const aEffectiveSeeders = a.seeders + (a.isTorrentLeech ? 200 : 0);
      const bEffectiveSeeders = b.seeders + (b.isTorrentLeech ? 200 : 0);
      if (aEffectiveSeeders !== bEffectiveSeeders) {
        return bEffectiveSeeders - aEffectiveSeeders;
      }
      
      // * 6. Grab count (popularity indicator - more grabs = more trusted)
      if (a.grabs !== b.grabs) {
        return b.grabs - a.grabs;
      }
      
      // * 7. Title match score
      if (a.titleScore !== b.titleScore) {
        return b.titleScore - a.titleScore;
      }
      
      // * 8. Trusted release groups (RARBG, EVO, etc.)
      if (a.trustedGroup !== b.trustedGroup) {
        return b.trustedGroup ? -1 : 1;
      }
      
      // * 9. Size (prefer reasonable sizes - avoid both tiny and huge files)
      const aSizeGB = a.size / 1024 / 1024 / 1024;
      const bSizeGB = b.size / 1024 / 1024 / 1024;
      
      // * Prefer sizes between 1-10GB (sweet spot for movies)
      const getSizeScore = (sizeGB) => {
        if (sizeGB < 0.5) return 0; // Too small (likely poor quality)
        if (sizeGB <= 1) return 30; // Good small size
        if (sizeGB <= 5) return 50; // Ideal size range
        if (sizeGB <= 10) return 40; // Still good
        if (sizeGB <= 20) return 20; // Getting large
        return 0; // Too large (70GB REMUX, etc.)
      };
      
      const aSizeScore = getSizeScore(aSizeGB);
      const bSizeScore = getSizeScore(bSizeGB);
      if (aSizeScore !== bSizeScore) {
        return bSizeScore - aSizeScore;
      }
      
      // * Final tiebreaker: smaller is better within reasonable range
      return a.size - b.size;
    }
  });
  
  // * 🛡️ Final health verification before returning
  const selected = filtered[0];
  const MIN_SAFE_SEEDERS = 5; // * Absolute minimum for download success
  
  if (selected.seeders < MIN_SAFE_SEEDERS) {
    console.warn(`⚠️  WARNING: Selected torrent has only ${selected.seeders} seeders - may be slow or fail!`);
    console.warn(`   Title: ${selected.title}`);
    console.warn(`   Consider retrying if download fails`);
  } else if (selected.seeders < 10) {
    console.log(`⚠️  Low seeders: ${selected.seeders} (recommended: 10+) - download may be slow`);
  } else {
    console.log(`✅ Healthy torrent: ${selected.seeders} seeders`);
  }
  
  console.log(`🎯 Selected: ${selected.title}`);
  console.log(`   Score: ${selected.titleScore} | Seeders: ${selected.seeders} | Size: ${(selected.size / 1024 / 1024 / 1024).toFixed(2)}GB`);
  
  return selected;
}

/**
 * Calculate how well a torrent title matches the search query
 * Returns a score from 0-100
 */
function calculateTitleMatch(torrentTitle, searchTitle) {
  if (!searchTitle) return 50; // * Default score if no search title
  
  const torrentLower = torrentTitle.toLowerCase();
  const searchLower = searchTitle.toLowerCase();
  
  // * Remove common words and clean up
  const cleanSearch = searchLower.replace(/\b(the|a|an)\b/g, '').trim();
  const cleanTorrent = torrentLower.replace(/\b(the|a|an)\b/g, '').trim();
  
  // * Extract main words from search (ignore short words)
  const searchWords = cleanSearch.split(/\s+/).filter(w => w.length > 2);
  
  let score = 0;
  let matchedWords = 0;
  
  // * Check each search word
  for (const word of searchWords) {
    if (cleanTorrent.includes(word)) {
      matchedWords++;
      score += 20; // Higher score per word
    }
  }
  
  // * Big bonus for having all search words
  if (matchedWords === searchWords.length && searchWords.length > 0) {
    score += 40;
  }
  
  // * Bonus for exact phrase match
  if (cleanTorrent.includes(cleanSearch)) {
    score += 30;
  }
  
  // * Check for year match (important for movies)
  const yearMatch = searchTitle.match(/\b(19|20)\d{2}\b/);
  if (yearMatch) {
    if (torrentTitle.includes(yearMatch[0])) {
      score += 15;
    }
  }
  
  // * Calculate match percentage
  const matchPercentage = searchWords.length > 0 
    ? (matchedWords / searchWords.length) * 100 
    : 0;
  
  console.log(`  📊 "${torrentTitle.substring(0, 50)}..." → Score: ${Math.round(score + matchPercentage * 0.3)} (${matchedWords}/${searchWords.length} words)`);
  
  return Math.max(0, Math.min(100, score + matchPercentage * 0.3));
}

/**
 * Extract info hash from magnet URI
 */
function extractInfoHash(magnetUri) {
  if (!magnetUri) {
    console.log('    ⚠️  No magnet URI provided');
    return null;
  }
  
  // * Try to extract hash (supports both 40-char SHA1 and 32-char MD5)
  const match = magnetUri.match(/urn:btih:([A-Fa-f0-9]{32,40})/i);
  
  if (match) {
    const hash = match[1].toUpperCase();
    console.log(`    ✅ Extracted hash: ${hash.substring(0, 10)}...`);
    return hash;
  }
  
  console.log(`    ❌ Failed to extract hash from: ${magnetUri.substring(0, 50)}...`);
  return null;
}

/**
 * Detect video quality from title
 */
function detectQuality(title) {
  const upper = title.toUpperCase();

  if (upper.includes('BLURAY') || upper.includes('BLU-RAY')) return 'BluRay';
  if (upper.includes('WEB-DL') || upper.includes('WEBDL')) return 'WEB-DL';
  if (upper.includes('WEBRIP')) return 'WEBRip';
  if (upper.includes('BRRIP') || upper.includes('BR-RIP')) {
    console.log(`    🔍 Quality detected: BrRip from "${title}"`);
    return 'BrRip';
  }
  if (upper.includes('BDRIP') || upper.includes('BD-RIP')) return 'BDRip';
  if (upper.includes('HDTV')) return 'HDTV';
  if (upper.includes('CAM')) return 'CAM';
  if (upper.includes('TS') || upper.includes('TELESYNC')) return 'TS';
  if (upper.includes('DVDRIP')) return 'DVDRip';

  // * Enhanced patterns for common quality indicators
  if (upper.includes('NF ') || upper.includes(' NETFLIX') || upper.includes('AMZN') || upper.includes('HMAX')) return 'WEB-DL';
  if (upper.includes(' WEB ') && (upper.includes('1080P') || upper.includes('720P') || upper.includes('2160P'))) return 'WEBRip';
  if (upper.includes('X264') || upper.includes('H264') || upper.includes('AVC')) {
    if (upper.includes('WEB')) return 'WEB-DL';
    if (upper.includes('HDTV')) return 'HDTV';
    return 'Unknown';
  }
  if (upper.includes('X265') || upper.includes('H265') || upper.includes('HEVC')) {
    if (upper.includes('WEB')) return 'WEB-DL';
    if (upper.includes('HDTV')) return 'HDTV';
    return 'Unknown';
  }

  console.log(`    ❓ Quality unknown for: "${title}"`);
  return 'Unknown';
}

/**
 * Detect resolution from title
 */
function detectResolution(title) {
  const upper = title.toUpperCase();
  
  if (upper.includes('2160P') || upper.includes('4K')) return '2160p';
  if (upper.includes('1080P')) return '1080p';
  if (upper.includes('720P')) return '720p';
  if (upper.includes('480P')) return '480p';
  
  return 'Unknown';
}

/**
 * Detect codec from title
 */
function detectCodec(title) {
  const upper = title.toUpperCase();
  
  if (upper.includes('H265') || upper.includes('X265') || upper.includes('HEVC')) return 'H.265';
  if (upper.includes('H264') || upper.includes('X264') || upper.includes('AVC')) return 'H.264';
  if (upper.includes('XVID')) return 'XviD';
  
  return 'Unknown';
}

/**
 * Test Prowlarr/Jackett connection
 */
export async function testJackettConnection() {
  try {
    let url, config;
    
    if (USE_PROWLARR) {
      // * Prowlarr API endpoint for indexers
      url = `${INDEXER_URL}/api/v1/indexer`;
      config = {
        headers: {
          'X-Api-Key': INDEXER_API_KEY
        }
      };
    } else {
      // * Jackett API endpoint for indexers
      url = `${INDEXER_URL}/api/v2.0/indexers`;
      config = {
      params: {
          apikey: INDEXER_API_KEY
        }
      };
      }
    
    const response = await axios.get(url, config);
    
    const indexers = response.data || [];
    // * Prowlarr uses 'enable', Jackett uses 'configured'
    const configured = USE_PROWLARR 
      ? indexers.filter(i => i.enable) 
      : indexers.filter(i => i.configured);
    
    return {
      success: true,
      indexer: INDEXER_NAME,
      url: INDEXER_URL,
      totalIndexers: indexers.length,
      configuredIndexers: configured.length,
      indexers: configured.map(i => i.name)
    };
  } catch (error) {
    throw new Error(`${INDEXER_NAME} connection failed: ${error.message}`);
  }
}

export default {
  searchTorrents,
  searchMovie,
  searchTVEpisode,
  selectBestTorrent,
  testJackettConnection
};

