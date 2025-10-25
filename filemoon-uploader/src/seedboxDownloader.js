/**
 * Seedbox Downloader
 * Downloads torrents on seedbox, then transfers to VPS
 */

import SFTPClientPkg from 'ssh2-sftp-client';
import { writeFileSync, promises as fs } from 'fs';
import { basename, join, resolve } from 'path';
import { updateVideoStatus, addLog, getVideo, getAllVideos } from './database.js';
import { SafeDatabase, ErrorRecovery, GracefulDegradation } from './errorHandlingService.js';
import { DOWNLOAD } from './config.js';
import dotenv from 'dotenv';
import { addTorrentViaRPC, getTorrentProgress, getTorrentInfo, isTorrentComplete, removeTorrent } from './torrentClient.js';
import axios from 'axios';
import { trackProgress, handleStalledTorrent, clearTracking } from './stallDetection.js';
import { getMovieDetails } from './tmdbService.js';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

dotenv.config();

// * MUTEX LOCK: Prevent multiple episodes from downloading the same season pack folder simultaneously
const activeFolderDownloads = new Map(); // torrentHash -> { downloading: true, waitingEpisodes: [videoIds] }

const SEEDBOX_CONFIG = {
  host: process.env.SEEDBOX_HOST || 'moon.usbx.me',
  port: parseInt(process.env.SEEDBOX_PORT || '22'),
  username: process.env.SEEDBOX_USER || 'spiedz',
  password: process.env.SEEDBOX_PASS,
  home: process.env.SEEDBOX_HOME || '/home15/spiedz',
  downloads: process.env.SEEDBOX_DOWNLOADS || '/home15/spiedz/downloads/rtorrent',
  watch: process.env.SEEDBOX_WATCH || '/home15/spiedz/watch/rtorrent',
  enabled: process.env.SEEDBOX_ENABLED === 'true'
};

// * Cache for fuzzy-matched file paths (reduces SFTP spam)
const fuzzyMatchCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // * 5 minutes

// * Failed check cooldown (prevents repeated errors)
const failedCheckCooldown = new Map();
const COOLDOWN_TIME = 30 * 1000; // * 30 seconds

const RUTORRENT_CONFIG = {
  url: process.env.RUTORRENT_URL || 'https://spiedz.moon.usbx.me',
  username: process.env.RUTORRENT_USER || 'spiedz',
  password: process.env.RUTORRENT_PASS
};

const JACKETT_CONFIG = {
  url: process.env.JACKETT_URL || 'https://spiedz.moon.usbx.me/jackett',
  apiKey: process.env.JACKETT_API_KEY
};

/**
 * Create SFTP connection with optimized settings for faster transfers
 */
async function createSFTPConnection() {
  const sftp = new SFTPClientPkg();
  
  await sftp.connect({
    host: SEEDBOX_CONFIG.host,
    port: SEEDBOX_CONFIG.port,
    username: SEEDBOX_CONFIG.username,
    password: SEEDBOX_CONFIG.password,
    readyTimeout: 20000,
    
    // * 🚀 PERFORMANCE OPTIMIZATIONS:
    algorithms: {
      // * Fastest ciphers first (AES-CTR is fastest)
      cipher: [
        'aes128-ctr',
        'aes192-ctr',
        'aes256-ctr',
        'aes128-gcm@openssh.com',
        'aes256-gcm@openssh.com'
      ],
      // * Enable compression for 20-40% speed boost
      compress: ['zlib@openssh.com', 'zlib', 'none']
    },
    
    // * Larger buffers = fewer round trips = faster transfers
    // * Increased from default 32KB to 256KB
    readChunkSize: 65536 * 4,  // 256KB chunks
    writeChunkSize: 65536 * 4  // 256KB chunks
  });
  
  return sftp;
}

/**
 * DEPRECATED: Old function that created episodes prematurely
 * This function is no longer used - episodes are now created AFTER download by Python script
 * Kept for reference only
 */
// async function createSeasonPackEpisodes(showName, season, seasonPackData) {
//   // This function has been replaced by the Python season-pack-processor.py script
//   // which creates episodes with valid file paths AFTER the season pack downloads
// }

/**
 * Determine if we should download a season pack instead of individual episodes
 * @param {string} showName - TV show name
 * @param {number} season - Season number
 * @returns {boolean} True if season pack should be used
 */
async function shouldDownloadSeasonPack(showName, season) {
  try {
    // * Check how many episodes from this season are already queued
    const Database = (await import('better-sqlite3')).default;
    const db = new Database('./server/database/videos.db');
    
    const queuedEpisodes = db.prepare(`
      SELECT COUNT(*) as count 
      FROM videos 
      WHERE title = ? 
        AND season = ? 
        AND status IN ('queued', 'downloading', 'processing')
    `).get(showName, season);
    
    db.close();
    
    const episodeCount = queuedEpisodes.count;
    
    // * Use season pack if 3+ episodes are queued from the same season
    if (episodeCount >= 3) {
      console.log(`📦 Season pack recommended: ${episodeCount} episodes from ${showName} S${season.toString().padStart(2, '0')} are queued`);
      return true;
    }
    
    // * Also use season pack for popular shows that typically have good season packs
    const popularShows = [
      'Wednesday', 'Stranger Things', 'The Office', 'Friends', 'Breaking Bad',
      'Game of Thrones', 'The Walking Dead', 'House of Cards', 'Orange is the New Black'
    ];
    
    const isPopularShow = popularShows.some(show => 
      showName.toLowerCase().includes(show.toLowerCase()) || 
      show.toLowerCase().includes(showName.toLowerCase())
    );
    
    if (isPopularShow && episodeCount >= 2) {
      console.log(`📦 Season pack recommended: Popular show ${showName} with ${episodeCount} episodes queued`);
      return true;
    }
    
    console.log(`📺 Individual episode mode: Only ${episodeCount} episodes from ${showName} S${season.toString().padStart(2, '0')} are queued`);
    return false;
    
  } catch (error) {
    console.warn(`⚠️  Error checking season pack preference: ${error.message}`);
    return false; // * Default to individual episodes on error
  }
}

/**
 * Search for torrent using seedbox Jackett
 * @param {string} title - Movie/show title
 * @param {number} year - Release year (optional)
 * @param {string} imdb - IMDB ID (optional)
 */
export async function searchTorrentOnSeedbox(title, year = null, imdb = null, season = null, episode = null) {
  // ! Check if this is a TV show episode or season pack
  const isTVShow = (season !== null && episode !== null) || (season !== null && episode === null);
  
  if (isTVShow) {
    if (episode !== null) {
    console.log(`🔍 Searching via Prowlarr/Jackett: ${title} S${season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')}`);
    } else {
      console.log(`🔍 Searching via Prowlarr/Jackett: ${title} S${season.toString().padStart(2, '0')} Season Pack`);
    }
  } else {
    console.log(`🔍 Searching via Prowlarr/Jackett: ${title} ${year || ''}`);
  }
  
  try {
    // * Use jackettService which supports both Prowlarr and Jackett
    const { searchMovie, searchMovieEnhanced, searchTVEpisode, searchTVSeasonPack, selectBestTorrent } = await import('./jackettService.js');
    
    let torrents;
    
    if (isTVShow) {
      // ! Check if this is a season pack search or individual episode
      if (episode === null) {
        // ! This is a season pack search
        console.log(`📦 Season pack mode: Searching for complete season`);
        
        // ! Extract show name from title (remove season pack suffixes)
        let showName = title;
        showName = showName.replace(/\s+S\d+\s+Season\s+Pack$/i, ''); // Remove " S03 Season Pack"
        showName = showName.replace(/\s+Season\s+\d+\s+Pack$/i, ''); // Remove " Season 3 Pack"
        showName = showName.replace(/\s+Season\s+Pack$/i, ''); // Remove " Season Pack"
        showName = showName.replace(/\s+S\d+$/i, ''); // Remove " S03"
        showName = showName.trim();
        
        console.log(`   📺 Show name: "${showName}", Season: ${season}`);
        torrents = await searchTVSeasonPack(showName, season);
      } else {
        // ! Check if we should prioritize season packs for individual episodes
        const shouldUseSeasonPack = await shouldDownloadSeasonPack(title, season);
        
        if (shouldUseSeasonPack) {
          console.log(`📦 Season pack mode: Searching for complete season`);
          torrents = await searchTVSeasonPack(title, season);
        } else {
          // ! Search for individual episode
          torrents = await searchTVEpisode(title, season, episode);
        }
      }
      
      // ! If season pack found, create entries for all episodes in that season
      if (torrents && torrents.length > 0 && episode === null) {
        const bestSeasonPack = selectBestTorrent(torrents, {
          searchTitle: `${title} S${season.toString().padStart(2, '0')}`,
          minSeeders: 5,
          preferredQuality: '1080p',
          maxSizeGB: 100, // * Season packs can be large
          minSizeGB: 1    // * Minimum size for season pack (flexible for animated shows)
        });
        
        if (bestSeasonPack) {
          console.log(`✅ Found season pack: ${bestSeasonPack.title}`);
          console.log(`   Seeders: ${bestSeasonPack.seeders} | Size: ${(bestSeasonPack.size / 1024 / 1024 / 1024).toFixed(2)} GB`);
          
          // ! Create season pack download record
          const seasonPackResult = {
            magnetUrl: bestSeasonPack.magnetUrl,
            infoHash: bestSeasonPack.infoHash,
            title: bestSeasonPack.title,
            seeders: bestSeasonPack.seeders,
            size: bestSeasonPack.size,
            isSeasonPack: true,
            season: season,
            showName: title
          };
          
          return seasonPackResult;
        }
      }
    } else {
      // * Enhanced movie search with multi-query strategy
      console.log(`🚀 Using enhanced multi-search strategy for movie: ${title} ${year || ''}`);
      torrents = await searchMovieEnhanced(title, year, {
        maxQueries: 6,
        prioritize1080p: true,
        minSeeders: 1,
        maxResults: 100
      });
    }
    
    if (!torrents || torrents.length === 0) {
      throw new Error('No torrents found');
    }
    
    // * Select best torrent using the improved selection logic
    const searchTitle = isTVShow 
      ? `${title} S${season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')}`
      : year ? `${title} ${year}` : title;
      
    const best = selectBestTorrent(torrents, {
      searchTitle,
      minSeeders: 5,
      preferredQuality: '1080p',
      maxSizeGB: isTVShow ? 5 : 20,  // ! TV episodes are smaller
      minSizeGB: isTVShow ? 0.1 : 0.5  // ! TV episodes can be smaller
    });
    
    if (!best) {
      throw new Error('No suitable torrents found after filtering');
    }
    
    console.log(`✅ Found: ${best.title}`);
    console.log(`   Seeders: ${best.seeders} | Size: ${(best.size / 1024 / 1024 / 1024).toFixed(2)} GB`);
    
    return {
      magnetUrl: best.magnetUrl,
      infoHash: best.infoHash,
      title: best.title,
      seeders: best.seeders,
      size: best.size
    };
    
  } catch (error) {
    console.error(`❌ Torrent search failed:`, error.message);
    throw error;
  }
}

/**
 * Add torrent to seedbox via XML-RPC
 * @param {number} videoId - Video database ID
 * @param {string} magnetUrl - Magnet URL
 * @param {string} torrentHash - Torrent info hash
 */
export async function addTorrentToSeedbox(videoId, magnetUrl, torrentHash) {
  console.log(`📤 Adding torrent to seedbox via XML-RPC (Video ${videoId})`);
  
  try {
    // * Check if torrent already exists (for season packs / complete series)
    try {
      const existingTorrent = await getTorrentInfo(torrentHash);
      if (existingTorrent) {
        console.log(`♻️  Torrent already exists on seedbox: ${torrentHash.slice(0, 12)}...`);
        console.log(`   Status: ${existingTorrent.state || 'unknown'}, Progress: ${existingTorrent.progress || 0}%`);
        
        // * AUTO-RESUME: If torrent is paused, resume it automatically
        if (existingTorrent.state && (existingTorrent.state.toLowerCase().includes('paused') || existingTorrent.state === 'pausedUP' || existingTorrent.state === 'pausedDL')) {
          console.log(`   ▶️  Torrent is paused, auto-resuming...`);
          
          try {
            const { resumeTorrent } = await import('./qbittorrentClient.js');
            await resumeTorrent(torrentHash);
            console.log(`   ✅ Torrent auto-resumed successfully!`);
            addLog(videoId, 'SEEDBOX_RESUME', `Auto-resumed paused torrent`);
          } catch (resumeError) {
            console.log(`   ⚠️  Could not resume torrent: ${resumeError.message}`);
          }
        }
        
        addLog(videoId, 'SEEDBOX_REUSE', `Reusing existing torrent (already downloading)`);
        
        return {
          success: true,
          hash: torrentHash,
          alreadyExists: true
        };
      }
    } catch (checkError) {
      // * Torrent doesn't exist, continue to add it
      console.log(`   🔍 Torrent not found, adding new...`);
    }
    
    // * Add via XML-RPC with label for organization
    await addTorrentViaRPC(magnetUrl, 'filemoon');
    
    console.log(`✅ Torrent added to seedbox: ${torrentHash.slice(0, 12)}...`);
    addLog(videoId, 'SEEDBOX_ADD', `Torrent added to seedbox via XML-RPC`);
    
    return {
      success: true,
      hash: torrentHash,
      alreadyExists: false
    };
    
  } catch (error) {
    console.error(`❌ Failed to add torrent to seedbox:`, error.message);
    addLog(videoId, 'SEEDBOX_ERROR', `Failed to add to seedbox: ${error.message}`);
    throw error;
  }
}

/**
 * Check if torrent is complete on seedbox via XML-RPC
 * @param {number} videoId - Video database ID  
 * @param {string} torrentHash - Torrent info hash
 */
export async function checkSeedboxCompletion(videoId, torrentHash) {
  try {
    const video = getVideo(videoId);
    
    // * Safety check: video might have been deleted during processing
    if (!video) {
      console.log(`⚠️  Video ${videoId} no longer exists in database`);
      return { complete: false, deleted: true };
    }
    
    // * STEP 1: Check qBittorrent to verify torrent is 100% complete and get file path
    console.log(`🔍 Checking torrent progress on seedbox: ${video.title} (Hash: ${torrentHash.slice(0, 12)}...)`);
    
    let torrentInfo;
    try {
      // * Import qBittorrent client instead of ruTorrent
      const { getTorrentInfo } = await import('./qbittorrentClient.js');
      torrentInfo = await getTorrentInfo(torrentHash);
      
      if (!torrentInfo) {
        console.log(`   ⏳ Torrent not found in qBittorrent yet (still loading metadata)...`);
        return { complete: false };
      }
      
      const progress = torrentInfo.progress; // * qBittorrent returns progress as 0-1
      const progressPercent = Math.floor(progress * 100);
      const seeders = torrentInfo.seeders || 0;
      
      if (progress < 1.0) {
        console.log(`   ⏳ Seedbox downloading: ${progressPercent}% complete (${seeders} seeders)`);
        
        // * Check for stalled torrent
        const stallCheck = await trackProgress(videoId, torrentHash, progress, seeders);
        
        if (stallCheck.stalled && stallCheck.canRetry) {
          console.log(`🔄 Torrent stalled, trying alternative torrent...`);
          
          // * Handle stall asynchronously (don't block the check)
          handleStalledTorrent(videoId, torrentHash).catch(err => {
            console.error(`❌ Failed to handle stall: ${err.message}`);
          });
          
          return { complete: false, stalled: true };
        } else if (stallCheck.stalled && !stallCheck.canRetry) {
          console.log(`❌ Max retries reached, marking as failed`);
          clearTracking(videoId);
          return { complete: false, failed: true };
        }
        
        // * Update database with seedbox download progress (show actual qBittorrent %)
        updateVideoStatus(videoId, 'downloading', {
          download_progress: progress // * Show actual qBittorrent progress (0-100%)
        });
        
        return { complete: false };
      }
      
      // * Download complete, clear tracking
      clearTracking(videoId);
      
      console.log(`   ✅ Torrent 100% complete on seedbox!`);
      console.log(`   📂 Path: ${torrentInfo.basePath}`);
      
    } catch (progressError) {
      console.log(`   ⚠️  Could not check progress via qBittorrent: ${progressError.message}`);
      console.log(`   📁 Falling back to file-based check...`);
      torrentInfo = null; // * Will use old file-based matching
    }
    
    // * STEP 2: Use basePath from qBittorrent API to find files (no guessing!)
    const sftp = await createSFTPConnection();
    
    let completePath, fileName, fileSize, directory;
    
    if (torrentInfo && torrentInfo.basePath) {
      // * Use exact path from qBittorrent API - no guessing required!
      // * qBittorrent paths are already clean, no HTML entity decoding needed
      let itemPath = torrentInfo.basePath;
      console.log(`📂 Using qBittorrent basePath: ${itemPath}`);
      
      // * Check if basePath is a directory or file
      try {
        const stat = await sftp.stat(itemPath);
        
        if (stat.isDirectory) {
          // * It's a directory, find the correct episode file (for season packs)
          const files = await sftp.list(itemPath);
          
          const videoFiles = files.filter(f => 
            f.type === '-' && (
              f.name.endsWith('.mkv') ||
              f.name.endsWith('.mp4') ||
              f.name.endsWith('.avi') ||
              f.name.endsWith('.mov')
            )
          );
          
          if (videoFiles.length > 0) {
            let selectedFile = null;
            
            // * Check if this is a season pack (type: 'season_pack')
            if (video.type === 'season_pack') {
              console.log(`   📦 Season pack detected - will process all episode files`);
              // * For season packs, we'll process all files later, just pick the first one for now
              selectedFile = videoFiles.sort((a, b) => b.size - a.size)[0];
              console.log(`   📁 Selected representative file: ${selectedFile.name}`);
            } else if (video.season && video.episode) {
              // * For individual TV episodes, match the specific episode number
              const episodePattern = new RegExp(`S0?${video.season}E0?${video.episode}[\\s\\.]`, 'i');
              selectedFile = videoFiles.find(f => episodePattern.test(f.name));
              
              if (selectedFile) {
                console.log(`   ✅ Matched episode file: ${selectedFile.name}`);
              } else {
                console.log(`   ⚠️  No exact episode match found, using largest file`);
                selectedFile = videoFiles.sort((a, b) => b.size - a.size)[0];
              }
            } else {
              // * For movies, use largest file
              selectedFile = videoFiles.sort((a, b) => b.size - a.size)[0];
            }
            
            completePath = `${itemPath}/${selectedFile.name}`;
            fileName = selectedFile.name;
            fileSize = selectedFile.size;
            directory = itemPath;
          } else {
            await sftp.end();
            console.log(`   ⏳ Directory found but no video files yet...`);
            return { complete: false };
          }
        } else {
          // * It's a file directly
          completePath = itemPath;
          fileName = basename(itemPath);
          fileSize = stat.size;
          directory = null;
        }
      } catch (statError) {
        // * Exact path doesn't exist - try fuzzy matching
        console.log(`   ⚠️  Exact path not found, trying fuzzy match...`);
        console.log(`   Looking for: ${basename(itemPath)}`);
        
        // * Check cache first
        const cacheKey = itemPath;
        const cached = fuzzyMatchCache.get(cacheKey);
        if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
          console.log(`   ✅ Using cached match: ${cached.name}`);
          completePath = cached.completePath;
          fileName = cached.fileName;
          fileSize = cached.fileSize;
          directory = cached.directory;
        } else {
          // * Cache miss or expired, do fuzzy matching with multiple strategies
          try {
            const allFiles = await sftp.list(SEEDBOX_CONFIG.downloads);
            const originalPath = basename(itemPath);
            
            // * Create multiple search patterns for better matching
            const searchPatterns = [
              originalPath.toLowerCase().replace(/[.\-_\s\[\]()]/g, ''), // Original normalized
              originalPath.toLowerCase().replace(/[.\-_\s\[\]()]/g, '').replace(/season/g, ''), // Remove "season"
              originalPath.toLowerCase().replace(/[.\-_\s\[\]()]/g, '').replace(/s\d+/g, ''), // Remove season numbers
              originalPath.toLowerCase().replace(/[.\-_\s\[\]()]/g, '').replace(/\d+/g, ''), // Remove all numbers
              originalPath.toLowerCase().replace(/[.\-_\s\[\]()]/g, '').replace(/1080p|720p|480p/g, ''), // Remove quality
              originalPath.toLowerCase().replace(/[.\-_\s\[\]()]/g, '').replace(/bluray|webrip|webdl/g, ''), // Remove quality types
            ];
            
            console.log(`   🔍 Searching among ${allFiles.length} items on seedbox...`);
            console.log(`   🎯 Using ${searchPatterns.length} search strategies`);
            
            // * Find best match using multiple strategies
            let bestMatch = null;
            let bestScore = 0;
            let bestStrategy = '';
          
            for (const searchName of searchPatterns) {
              if (!searchName || searchName.length < 3) continue; // Skip empty or too short patterns
              
              console.log(`   🔍 Strategy: "${searchName}"`);
          
          for (const file of allFiles) {
            const fileName = file.name.toLowerCase().replace(/[.\-_\s\[\]()]/g, '');
            
            // * Calculate similarity using substring matching
            let score = 0;
            let fileIndex = 0;
            for (let i = 0; i < searchName.length && fileIndex < fileName.length; i++) {
              const searchChar = searchName[i];
              for (let j = fileIndex; j < fileName.length; j++) {
                if (fileName[j] === searchChar) {
                  score++;
                  fileIndex = j + 1;
                  break;
                }
              }
            }
            
            const similarity = score / searchName.length;
            
                if (similarity > bestScore && similarity > 0.15) { // * At least 15% match
              bestScore = similarity;
              bestMatch = file;
                  bestStrategy = searchName;
                }
            }
          }
          
          if (bestMatch) {
            console.log(`   ✅ Found fuzzy match: ${bestMatch.name} (${(bestScore * 100).toFixed(1)}% similarity)`);
            console.log(`   🎯 Winning strategy: "${bestStrategy}"`);
            
            const matchPath = `${SEEDBOX_CONFIG.downloads}/${bestMatch.name}`;
            
            if (bestMatch.type === 'd') {
              // * It's a directory
              const dirFiles = await sftp.list(matchPath);
              const videoFiles = dirFiles.filter(f => 
                f.type === '-' && (
                  f.name.endsWith('.mkv') ||
                  f.name.endsWith('.mp4') ||
                  f.name.endsWith('.avi') ||
                  f.name.endsWith('.mov')
                )
              );
              
              if (videoFiles.length > 0) {
                let selectedFile = null;
                
                // * Check if this is a season pack (type: 'season_pack')
                if (video.type === 'season_pack') {
                  console.log(`   📦 Season pack detected - will process all episode files`);
                  // * For season packs, we'll process all files later, just pick the first one for now
                  selectedFile = videoFiles.sort((a, b) => b.size - a.size)[0];
                  console.log(`   📁 Selected representative file: ${selectedFile.name}`);
                } else if (video.season && video.episode) {
                  // * For individual TV episodes, match the specific episode number
                  const episodePattern = new RegExp(`S0?${video.season}E0?${video.episode}[\\s\\.]`, 'i');
                  selectedFile = videoFiles.find(f => episodePattern.test(f.name));
                  
                  if (selectedFile) {
                    console.log(`   ✅ Matched episode file: ${selectedFile.name}`);
                  } else {
                    console.log(`   ⚠️  No exact episode match found, using largest file`);
                    selectedFile = videoFiles.sort((a, b) => b.size - a.size)[0];
                  }
                } else {
                  // * For movies, use largest file
                  selectedFile = videoFiles.sort((a, b) => b.size - a.size)[0];
                }
                
                completePath = `${matchPath}/${selectedFile.name}`;
                fileName = selectedFile.name;
                fileSize = selectedFile.size;
                directory = matchPath;
              } else {
                await sftp.end();
                console.log(`   ⏳ Directory found but no video files yet...`);
                return { complete: false };
              }
            } else {
              // * It's a file
              completePath = matchPath;
              fileName = bestMatch.name;
              fileSize = bestMatch.size;
              directory = null;
            }
            
            // * Cache the successful match
            fuzzyMatchCache.set(cacheKey, {
              name: bestMatch.name,
              completePath,
              fileName,
              fileSize,
              directory,
              timestamp: Date.now()
            });
          } else {
            // * Show what files ARE available for debugging
            console.log(`   ❌ No match found with >30% similarity`);
            const topMatches = allFiles.map(f => {
              const fileName = f.name.toLowerCase().replace(/[.\-_\s\[\]()]/g, '');
              let maxSimilarity = 0;

              // Try all search patterns and take the best score
              for (const searchName of searchPatterns) {
                if (!searchName || searchName.length < 3) continue;

                let score = 0;
                let fileIndex = 0;
                for (let i = 0; i < searchName.length && fileIndex < fileName.length; i++) {
                  const searchChar = searchName[i];
                  for (let j = fileIndex; j < fileName.length; j++) {
                    if (fileName[j] === searchChar) {
                      score++;
                      fileIndex = j + 1;
                      break;
                    }
                  }
                }
                const similarity = score / searchName.length;
                maxSimilarity = Math.max(maxSimilarity, similarity);
              }

              return { name: f.name, similarity: maxSimilarity };
            }).sort((a, b) => b.similarity - a.similarity).slice(0, 5);
            
            console.log(`   📁 Top 5 closest matches:`);
            topMatches.forEach(m => {
              console.log(`      ${(m.similarity * 100).toFixed(1)}% - ${m.name.substring(0, 60)}...`);
            });
            
            await sftp.end();
            console.log(`   ❌ No matching files found on seedbox`);
            return { complete: false, error: 'File not found on seedbox' };
          }
          } catch (fuzzyError) {
            await sftp.end();
            console.log(`   ❌ Fuzzy match failed: ${fuzzyError.message}`);
            return { complete: false, error: fuzzyError.message };
          }
        }
      }
    } else {
      // * Fallback: No basePath available, return error
      await sftp.end();
      console.log(`   ❌ No basePath available from qBittorrent`);
      return { complete: false, error: 'No basePath from qBittorrent' };
    }
    
    await sftp.end();
    
    console.log(`✅ Torrent complete on seedbox!`);
    console.log(`   File: ${fileName}`);
    console.log(`   Size: ${(fileSize / 1024 / 1024 / 1024).toFixed(2)} GB`);
    
    return {
      complete: true,
      path: completePath,
      fileName: fileName,
      fileSize: fileSize,
      directory: directory
    };
    
  } catch (error) {
    // * Implement cooldown to reduce error spam
    const cooldownKey = `${videoId}-${torrentHash}`;
    const now = Date.now();
    const lastError = failedCheckCooldown.get(cooldownKey);
    
    // * Only log error if cooldown period has passed
    if (!lastError || (now - lastError) > COOLDOWN_TIME) {
      console.error(`❌ Failed to check seedbox completion:`, error.message);
      failedCheckCooldown.set(cooldownKey, now);
    }
    
    return {
      complete: false,
      error: error.message
    };
  }
}

/**
 * Download file from seedbox to VPS
 * @param {number} videoId - Video database ID
 * @param {string} remotePath - Full path on seedbox  
 * @param {string} localPath - Full path on VPS
 */
export async function downloadFromSeedbox(videoId, remotePath, localPath) {
  const video = getVideo(videoId);
  console.log(`📥 TRANSFERRING FROM SEEDBOX → VPS (Video ${videoId}: ${video.title})`);
  console.log(`   Remote: ${remotePath}`);
  console.log(`   Local: ${localPath}`);
  
  const sftp = await createSFTPConnection();
  let lastLoggedPercent = 0;
  const startTime = Date.now();
  
  try {
    // * Get file size
    const stat = await sftp.stat(remotePath);
    const totalBytes = stat.size;
    const totalGB = (totalBytes / 1024 / 1024 / 1024).toFixed(2);
    
    console.log(`   Size: ${totalGB} GB`);
    addLog(videoId, 'SEEDBOX_DOWNLOAD', `Starting SFTP transfer from seedbox to VPS (${totalGB} GB)`);
    
    // * Download with progress tracking
    await sftp.fastGet(remotePath, localPath, {
      step: (transferred, chunk, total) => {
        const percentage = Math.floor((transferred / total) * 100);
        
        // * Log every 10%
        if (percentage >= lastLoggedPercent + 10 && percentage > 0) {
          const elapsed = (Date.now() - startTime) / 1000;
          const speedMBps = (transferred / 1024 / 1024 / elapsed).toFixed(2);
          console.log(`   📥 SEEDBOX → VPS: ${percentage}% (${speedMBps} MB/s)`);
          lastLoggedPercent = percentage;
          
          // * Update database with VPS transfer progress (0-100%)
          updateVideoStatus(videoId, 'downloading', {
            download_progress: transferred / total // Show actual transfer progress (0-100%)
          });
        }
      }
    });
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    const avgSpeed = (totalBytes / 1024 / 1024 / duration).toFixed(2);
    
    console.log(`✅ SEEDBOX → VPS transfer complete!`);
    console.log(`   Time: ${duration}s`);
    console.log(`   Avg Speed: ${avgSpeed} MB/s`);
    
    addLog(videoId, 'SEEDBOX_DOWNLOAD', `Transfer complete (${avgSpeed} MB/s avg)`);
    
    return {
      success: true,
      path: localPath,
      size: totalBytes,
      duration,
      avgSpeed
    };
    
  } catch (error) {
    console.error(`❌ Transfer failed:`, error.message);
    addLog(videoId, 'SEEDBOX_ERROR', `Transfer failed: ${error.message}`);
    throw error;
  } finally {
    await sftp.end();
  }
}

/**
 * Download file from seedbox to VPS using rsync (MUCH FASTER!)
 * @param {number} videoId - Video database ID
 * @param {string} remotePath - Full path on seedbox  
 * @param {string} localPath - Full path on VPS
 */
/**
 * Download entire folder from seedbox (for season packs)
 */
export async function downloadFolderFromSeedbox(videoId, remoteFolder, localFolder) {
  const video = getVideo(videoId);
  console.log(`📦 TRANSFERRING FOLDER FROM SEEDBOX → VPS`);
  console.log(`   Video: ${videoId} - ${video.title}`);
  console.log(`   Remote folder: ${remoteFolder}`);
  console.log(`   Local folder: ${localFolder}`);
  
  // * Validate parameters
  if (!remoteFolder || typeof remoteFolder !== 'string') {
    throw new Error(`Invalid remoteFolder parameter: ${remoteFolder} (type: ${typeof remoteFolder})`);
  }
  if (!localFolder || typeof localFolder !== 'string') {
    throw new Error(`Invalid localFolder parameter: ${localFolder} (type: ${typeof localFolder})`);
  }
  
  const startTime = Date.now();
  
  try {
    addLog(videoId, 'SEASON_PACK_DOWNLOAD', 'Downloading season pack folder from seedbox');
    
    // * Ensure local folder exists
    await fs.mkdir(localFolder, { recursive: true });
    
    // * Escape shell arguments
    const escapeShellArg = (arg) => {
      return "'" + arg.replace(/'/g, "'\\''") + "'";
    };
    
    const escapedPassword = escapeShellArg(SEEDBOX_CONFIG.password);
    const escapedRemoteFolder = escapeShellArg(remoteFolder + '/'); // Trailing slash for folder contents
    const escapedLocalFolder = escapeShellArg(localFolder + '/');
    
    // * Build rsync command for folder download
    const rsyncCmd = [
      'rsync',
      '-avz',
      '--progress',
      '--partial',
      '--compress-level=1',
      '--bwlimit=0',
      `${SEEDBOX_CONFIG.username}@${SEEDBOX_CONFIG.host}:${escapedRemoteFolder}`,
      escapedLocalFolder
    ].join(' ');
    
    const fullCmd = `sshpass -p ${escapedPassword} ${rsyncCmd}`;
    
    console.log(`   🔧 Executing: rsync -avz (folder transfer)...`);
    
    const { stdout, stderr } = await execAsync(fullCmd, {
      maxBuffer: 1024 * 1024 * 50  // 50MB buffer for large folders
    });
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    // * Get folder size
    const { stdout: duOutput } = await execAsync(`du -sb "${localFolder}"`, { maxBuffer: 1024 * 1024 });
    const totalBytes = parseInt(duOutput.split('\t')[0]);
    const totalGB = (totalBytes / 1024 / 1024 / 1024).toFixed(2);
    const avgSpeed = totalBytes / 1024 / 1024 / duration;
    
    console.log(`✅ Folder transfer complete!`);
    console.log(`   ⏱️  Duration: ${duration}s`);
    console.log(`   📦 Size: ${totalGB} GB`);
    console.log(`   ⚡ Avg Speed: ${avgSpeed.toFixed(1)} MB/s`);
    
    addLog(videoId, 'SEASON_PACK_COMPLETE', `Folder transfer complete (${avgSpeed.toFixed(1)} MB/s avg)`);
    
    return {
      success: true,
      path: localFolder,
      size: totalBytes,
      duration,
      avgSpeed
    };
    
  } catch (error) {
    console.error(`❌ Folder transfer failed: ${error.message}`);
    addLog(videoId, 'SEASON_PACK_ERROR', `Folder transfer failed: ${error.message}`);
    throw new Error(`Failed to download season pack folder: ${error.message}`);
  }
}

export async function downloadFromSeedboxRsync(videoId, remotePath, localPath) {
  const video = getVideo(videoId);
  console.log(`📥 TRANSFERRING FROM SEEDBOX → VPS (Video ${videoId}: ${video.title})`);
  console.log(`   🚀 Using rsync for MAXIMUM SPEED...`);
  console.log(`   Remote: ${remotePath}`);
  console.log(`   Local: ${localPath}`);
  
  const startTime = Date.now();
  
  try {
    addLog(videoId, 'SEEDBOX_DOWNLOAD', 'Starting rsync transfer from seedbox to VPS');
    
    // * Escape special shell characters for safe command execution
    const escapeShellArg = (arg) => {
      // Replace single quotes with '\'' and wrap in single quotes
      // This is the safest method for shell escaping in bash
      return "'" + arg.replace(/'/g, "'\\''") + "'";
    };
    
    const escapedPassword = escapeShellArg(SEEDBOX_CONFIG.password);
    const escapedRemotePath = escapeShellArg(remotePath);
    const escapedLocalPath = escapeShellArg(localPath);
    
    // * Build rsync command with optimizations:
    // * -a: archive mode (preserves permissions, timestamps, etc.)
    // * -v: verbose output
    // * -z: compress during transfer (lighter than zlib, but still effective)
    // * --progress: show progress
    // * --partial: keep partially transferred files (resume support)
    // * --compress-level=1: light compression (fastest, CPU-friendly)
    // * --bwlimit=0: no bandwidth limit (use all available)
    const rsyncCmd = [
      'rsync',
      '-avz',
      '--progress',
      '--partial',
      '--compress-level=1',
      '--bwlimit=0',
      `${SEEDBOX_CONFIG.username}@${SEEDBOX_CONFIG.host}:${escapedRemotePath}`,
      escapedLocalPath
    ].join(' ');
    
    // * Use sshpass for password authentication
    const fullCmd = `sshpass -p ${escapedPassword} ${rsyncCmd}`;
    
    console.log(`   🔧 Executing: rsync -avz --compress-level=1 ...`);
    
    // * Execute rsync
    const { stdout, stderr } = await execAsync(fullCmd, {
      maxBuffer: 1024 * 1024 * 10  // * 10MB buffer for output
    });
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    // * Get file size
    const stat = await fs.stat(localPath);
    const totalBytes = stat.size;
    const totalGB = (totalBytes / 1024 / 1024 / 1024).toFixed(2);
    const avgSpeed = (totalBytes / 1024 / 1024 / duration).toFixed(2);
    
    console.log(`✅ rsync transfer complete!`);
    console.log(`   Size: ${totalGB} GB`);
    console.log(`   Time: ${duration}s`);
    console.log(`   🚀 Avg Speed: ${avgSpeed} MB/s`);
    
    addLog(videoId, 'SEEDBOX_DOWNLOAD', `rsync transfer complete (${avgSpeed} MB/s avg - FAST!)`);
    
    // * Update database (100% complete for transfer)
    updateVideoStatus(videoId, 'downloading', {
      download_progress: 1
    });
    
    return {
      success: true,
      path: localPath,
      size: totalBytes,
      duration,
      avgSpeed
    };
    
  } catch (error) {
    console.error(`❌ rsync transfer failed:`, error.message);
    console.error(`   stderr:`, error.stderr?.substring(0, 500) || 'N/A');
    addLog(videoId, 'SEEDBOX_ERROR', `rsync transfer failed: ${error.message}`);
    throw error;
  }
}

/**
 * Delete file/directory from seedbox
 * @param {number} videoId - Video database ID
 * @param {string} remotePath - Path to delete on seedbox
 */
export async function deleteSeedboxFile(videoId, remotePath) {
  console.log(`🗑️  Deleting from seedbox: ${basename(remotePath)}`);
  
  const sftp = await createSFTPConnection();
  
  try {
    const stat = await sftp.stat(remotePath);
    
    if (stat.isDirectory) {
      // * Remove directory recursively
      await sftp.rmdir(remotePath, true);
      console.log(`✅ Deleted directory: ${basename(remotePath)}`);
    } else {
      // * Remove file
      await sftp.delete(remotePath);
      console.log(`✅ Deleted file: ${basename(remotePath)}`);
    }
    
    addLog(videoId, 'SEEDBOX_CLEANUP', `Deleted from seedbox: ${basename(remotePath)}`);
    
    return true;
  } catch (error) {
    console.error(`❌ Delete failed:`, error.message);
    return false;
  } finally {
    await sftp.end();
  }
}

/**
 * Download torrent using seedbox
 * Main function that handles the complete workflow
 */
export async function downloadViaSeedbox(videoId) {
  try {
  const video = getVideo(videoId);
  
  if (!video) {
    throw new Error('Video not found');
  }
  
  console.log(`\n🌱 Downloading via seedbox: ${video.title}`);
    
    return await GracefulDegradation.retryWithBackoff(async () => {
      return await performDownload(videoId, video);
    }, 3, 5000); // 3 retries with 5 second base delay
    
  } catch (error) {
    console.error(`❌ Critical error in downloadViaSeedbox: ${error.message}`);
    await ErrorRecovery.handleGenericError(videoId, 'downloadViaSeedbox', error);
    throw error;
  }
}

async function performDownload(videoId, video) {

  // * 🚫 PENDING_SEARCH BYPASS: Skip download for movies with pending_search status
  if (video.status === 'pending_search') {
    console.log(`⏸️  SKIPPING DOWNLOAD: Video ${video.title} has pending_search status`);
    console.log(`   📋 Torrent search bypassed - will process later when search is fixed`);

    // * Mark as pending to prevent auto-retry
    updateVideoStatus(videoId, 'pending_search', {
      error_message: 'Torrent search bypassed - waiting for manual processing'
    });

    return { success: true, skipped: true, reason: 'pending_search' };
  }

  // * 🛡️ SMART VALIDATION: Prevent processing episodes without file paths
  if (video.type === 'tv' && (!video.file_path || video.file_path === 'UNDEFINED')) {
    console.log(`⚠️  VALIDATION FAILED: Episode ${video.title} has no file path - this indicates premature episode creation`);
    console.log(`   This episode was created before the season pack was downloaded`);
    console.log(`   Marking as failed to prevent upload errors...`);
    
    updateVideoStatus(videoId, 'failed', {
      error_message: 'Episode created before season pack download - file path undefined'
    });
    
    return { success: false, error: 'Episode created before season pack download' };
  }
  
  // * 🔥 DISABLED: SHARED TORRENT DELEGATION SYSTEM - CAUSING DEADLOCKS
  // * This system was causing 976 videos to wait for one "master" video
  // * Disabling to prevent infinite recursion deadlocks
  /*
  // * PERFECT FALLBACK SYSTEM: Check for shared torrent hash conflicts
  const allVideos = await SafeDatabase.getAllVideos([]);

  const sharedTorrentVideos = allVideos.filter(v =>
    v.torrent_hash === video.torrent_hash &&
    (v.status === 'downloading' || v.status === 'queued' || v.status === 'processing')
  );

  if (sharedTorrentVideos.length > 1) {
    console.log(`🔄 SHARED TORRENT DETECTED: ${sharedTorrentVideos.length} videos share the same torrent hash`);
    console.log(`   This is likely a season pack - implementing fallback system...`);

    // * Find the "master" video (lowest ID or first in queue)
    const masterVideo = sharedTorrentVideos.sort((a, b) => a.id - b.id)[0];

    if (videoId !== masterVideo.id) {
      console.log(`📦 FALLBACK: This is a season pack episode, delegating to master video (ID: ${masterVideo.id})`);

      // * Mark this video as waiting for master to complete
      updateVideoStatus(videoId, 'processing', {
        error_message: `Waiting for season pack master (ID: ${masterVideo.id}) to complete`
      });

      // * Check if master is already being processed
      if (masterVideo.status === 'downloading' || masterVideo.status === 'processing') {
        console.log(`⏳ Master video is already being processed, waiting...`);
        return { success: true, waiting: true, masterId: masterVideo.id };
      }

      // * Process master video instead
      console.log(`🔄 Processing master video instead...`);
      return await downloadViaSeedbox(masterVideo.id);
    } else {
      console.log(`👑 This is the master video, processing normally...`);
    }
  }
  */

  // * 🔄 CRITICAL FIX: Re-fetch video data for delegated episodes to get updated file paths
  // * This fixes the issue where delegated episodes have stale file_path data
  if (video.type === 'tv' && (!video.file_path || video.file_path === 'UNDEFINED')) {
    console.log(`🔄 Refreshing video data for delegated episode: ${video.title}`);
    const freshVideo = getVideo(videoId);

    if (freshVideo && freshVideo.file_path && freshVideo.file_path !== 'UNDEFINED') {
      console.log(`✅ Found updated file path in database: ${freshVideo.file_path}`);
      video = freshVideo; // Update the video object with fresh data
    }
  }

  try {
    // * Set started_at timestamp for elapsed/ETA calculations
    updateVideoStatus(videoId, 'downloading', { 
      download_progress: 0,
      started_at: new Date().toISOString()
    });
    
    // * SEASON PACK RACE CONDITION FIX: Check if torrent is actually complete before processing
    let torrentHash = video.torrent_hash;

    if (torrentHash) {
      const { hasOtherVideosUsingTorrent } = await import('./database.js');
      const isSeasonPackEpisode = hasOtherVideosUsingTorrent(torrentHash, videoId);

      if (isSeasonPackEpisode) {
        // * 🛡️ CRITICAL FIX: Skip torrent check if episode already has valid file_path
        // * This prevents episodes created by Python from being re-downloaded
        if (video.file_path && video.download_progress >= 1.0) {
          console.log(`✅ Episode already downloaded with valid file path, skipping torrent check`);
          console.log(`   File: ${video.file_path}`);
          console.log(`   This episode was created by Python script after season pack completed`);
          // * Skip to upload phase - no need to download again
          return { success: true, alreadyDownloaded: true, filePath: video.file_path };
        }

        console.log(`📦 Season pack episode detected, verifying torrent completion...`);

        try {
          const torrentInfo = await getTorrentInfo(torrentHash);

          if (!torrentInfo) {
            console.log(`⏳ Torrent not found yet (still being added), will retry later`);
            return; // * Exit early, let it retry later
          }

          // * AUTO-RESUME: Check if torrent is paused
          if (torrentInfo.state && (torrentInfo.state.toLowerCase().includes('paused') || torrentInfo.state === 'pausedUP' || torrentInfo.state === 'pausedDL')) {
            console.log(`   ▶️  Season pack torrent is paused, auto-resuming...`);

            try {
              const { resumeTorrent } = await import('./qbittorrentClient.js');
              await resumeTorrent(torrentHash);
              console.log(`   ✅ Torrent auto-resumed! Will check again next cycle.`);
              return; // * Exit, let it retry to check if resumed successfully
            } catch (resumeError) {
              console.log(`   ⚠️  Could not resume torrent: ${resumeError.message}`);
            }
          }

          const progress = torrentInfo.completedBytes / torrentInfo.sizeBytes;

          if (progress < 1.0) {
            const progressPercent = Math.floor(progress * 100);
            console.log(`⏳ Season pack torrent still downloading (${progressPercent}%), will process when complete`);

            // * Update progress for visibility (show actual qBittorrent %) for ALL videos with this torrent hash
            const allVideos = await SafeDatabase.getAllVideos([]);
            const allVideosWithHash = allVideos.filter(v => v.torrent_hash === torrentHash);
            allVideosWithHash.forEach(v => {
              updateVideoStatus(v.id, 'downloading', {
                download_progress: progress // Show actual qBittorrent progress (0-100%)
              });
            });

            return; // * Exit early, let it retry when torrent is complete
          }

          console.log(`✅ Season pack torrent 100% complete, proceeding with processing`);

        } catch (checkError) {
          console.log(`⚠️  Could not verify torrent status: ${checkError.message}`);
          console.log(`   Will attempt to proceed anyway...`);
        }
      }
    }
    
    // * Step 1: Search for torrent and try multiple if verification fails
    let magnetUrl = video.torrent_magnet;
    let torrentAdded = false;
    let maxTorrentAttempts = 3; // ! Try up to 3 different torrents if they fail verification
    let attempt = 0;
    
    // * Get year from TMDB if not present
    let year = video.year;
    if (!year && video.tmdb_id) {
      console.log(`📅 Fetching year from TMDB (ID: ${video.tmdb_id})...`);
      try {
        const movieDetails = await getMovieDetails(video.tmdb_id);
        if (movieDetails && movieDetails.release_date) {
          year = parseInt(movieDetails.release_date.substring(0, 4));
          console.log(`✅ Got year from TMDB: ${year}`);
        }
      } catch (e) {
        console.warn(`⚠️  Could not fetch TMDB year: ${e.message}`);
      }
    }
    
    // ! Try multiple torrents if verification fails (no peers)
    while (!torrentAdded && attempt < maxTorrentAttempts) {
      attempt++;
      
      if (!magnetUrl || !torrentHash || attempt > 1) {
        console.log(`🔍 ${attempt > 1 ? 'Searching for alternative torrent' : 'No torrent info found, searching'}...`);
        addLog(videoId, 'SEEDBOX_SEARCH', `Searching for torrent (attempt ${attempt}/${maxTorrentAttempts})`);
        
        try {
          const searchResult = await searchTorrentOnSeedbox(
            video.title, 
            year, 
            video.imdb_id,
            video.season,  // ! Pass season for TV shows
            video.episode  // ! Pass episode for TV shows
          );
          
          // ! Handle season pack downloads
          if (searchResult.isSeasonPack) {
            console.log(`📦 Season pack detected! ${searchResult.showName} S${searchResult.season.toString().padStart(2, '0')}`);
            console.log(`   ⏭️  Skipping premature episode creation - episodes will be created AFTER download completes`);
            console.log(`   🔄 Python script will extract individual episodes with valid file paths`);

            // * DON'T create episodes yet! They will be created by the Python script after download
            // * This prevents the "file_path undefined" error

            // * Continue with the season pack download process
            // * The magnet URL and hash will be used for the season pack download
          }
          
          magnetUrl = searchResult.magnetUrl;
          torrentHash = searchResult.infoHash;
          
          // * Update database with torrent info
          updateVideoStatus(videoId, 'downloading', {
            torrent_magnet: magnetUrl,
            torrent_hash: torrentHash
          });
          
          addLog(videoId, 'SEEDBOX_SEARCH', `Found: ${searchResult.title} (${searchResult.seeders} seeders)`);
        } catch (searchError) {
          console.error(`❌ Search failed (attempt ${attempt}): ${searchError.message}`);
          if (attempt >= maxTorrentAttempts) {
            throw new Error(`No torrents found after ${maxTorrentAttempts} attempts`);
          }
          
          // * If Prowlarr is overloaded (504 timeout), wait before retrying
          if (searchError.message.includes('504') || searchError.message.includes('timeout')) {
            const retryDelay = 15000; // * 15 seconds
            console.log(`⏳ Prowlarr overloaded, waiting ${retryDelay/1000}s before retry...`);
            await new Promise(resolve => setTimeout(resolve, retryDelay));
          } else {
            // * For other errors, shorter delay
            await new Promise(resolve => setTimeout(resolve, 3000));
          }
          
          continue; // * Try again
        }
      }
      
      // * Step 2: Try to add torrent to seedbox (with verification)
      try {
        await addTorrentToSeedbox(videoId, magnetUrl, torrentHash);
        torrentAdded = true; // ! Verification passed!
        console.log(`✅ Torrent verified and added successfully (attempt ${attempt})`);
      } catch (addError) {
        console.warn(`⚠️  Torrent failed verification (attempt ${attempt}/${maxTorrentAttempts}): ${addError.message}`);
        
        if (attempt >= maxTorrentAttempts) {
          throw new Error(`All ${maxTorrentAttempts} torrents failed verification (no peers)`);
        }
        
        // * Clear current torrent info to force new search
        magnetUrl = null;
        torrentHash = null;
        
        console.log(`🔄 Will try different torrent (attempt ${attempt + 1}/${maxTorrentAttempts})`);
      }
    }
    
    // * Step 3: Get torrent info to calculate dynamic timeout based on file size
    let estimatedSizeGB = 2; // * Default estimate
    try {
      const torrentInfo = await getTorrentInfo(torrentHash);
      if (torrentInfo && torrentInfo.size) {
        estimatedSizeGB = torrentInfo.size / 1024 / 1024 / 1024;
        console.log(`📊 Torrent size: ${estimatedSizeGB.toFixed(2)} GB`);
      }
    } catch (e) {
      console.log(`⚠️  Could not get torrent size, using default timeout`);
    }
    
    // * 🕐 DYNAMIC TIMEOUT: Adjust based on file size for better reliability
    // * Formula: min(180, max(30, fileSize / download_speed_baseline))
    // * Baseline: 50 MB/min (conservative for seedbox with good seeders)
    const baseTimeoutMinutes = Math.ceil(estimatedSizeGB * 1024 / 50); // Convert GB to MB, divide by 50 MB/min
    const timeoutMinutes = Math.min(180, Math.max(30, baseTimeoutMinutes)); // Clamp between 30-180 minutes
    const maxAttempts = Math.ceil(timeoutMinutes * 60 / 30); // Convert to 30-second intervals
    
    console.log(`⏱️  Dynamic timeout: ${timeoutMinutes} minutes (${maxAttempts} checks × 30s)`);
    console.log(`   Based on: ${estimatedSizeGB.toFixed(2)} GB @ 50 MB/min baseline`);
    
    // * Step 4: Wait for completion (poll every 30 seconds)
    console.log(`⏳ Waiting for seedbox to complete download...`);
    addLog(videoId, 'SEEDBOX_WAITING', `Waiting for torrent to complete on seedbox (timeout: ${timeoutMinutes}min)`);
    
    let attempts = 0;
    let completed = false;
    let remotePath = null;
    let fileSize = null;
    let directory = null;
    
    while (attempts < maxAttempts && !completed) {
      await new Promise(resolve => setTimeout(resolve, 30000)); // * Wait 30 seconds
      
      // * Re-fetch hash from database (in case stall detection changed it)
      const currentVideo = getVideo(videoId);
      if (!currentVideo) {
        console.log(`   ❌ Video ${videoId} no longer exists in database`);
        break;
      }
      
      const currentHash = currentVideo.torrent_hash || torrentHash;
      if (currentHash !== torrentHash) {
        console.log(`   🔄 Hash changed by stall detection: ${torrentHash.substring(0, 12)}... → ${currentHash.substring(0, 12)}...`);
        torrentHash = currentHash; // * Update to new hash
      }
      
      const status = await checkSeedboxCompletion(videoId, torrentHash);
      
      // * Check if video was deleted (e.g., by cleanup script)
      if (status.deleted) {
        console.log(`   ℹ️  Video was deleted, stopping download loop`);
        return; // * Exit download function
      }
      
      if (status.complete) {
        completed = true;
        remotePath = status.path;
        fileSize = status.fileSize;
        directory = status.directory;
        console.log(`✅ Seedbox download complete!`);
        console.log(`   File: ${status.fileName}`);
        console.log(`   Size: ${(fileSize / 1024 / 1024 / 1024).toFixed(2)} GB`);
        addLog(videoId, 'SEEDBOX_COMPLETE', `Download complete on seedbox`);
      } else if (status.stalled) {
        console.log(`   ⏳ Torrent stalled, stall detection will handle retry...`);
        attempts++; // * Continue loop, let stall detection do its job
      } else if (status.failed) {
        console.log(`   ❌ Max retry attempts reached, breaking loop`);
        break; // * Exit loop, stall detection already marked as failed
      } else {
        attempts++;
        if (attempts % 10 === 0) {
          console.log(`   ⏳ Still waiting... (${attempts * 30}s elapsed)`);
        }
      }
    }
    
    if (!completed) {
      throw new Error(`Seedbox download timeout (${timeoutMinutes} minutes for ${estimatedSizeGB.toFixed(2)}GB file)`);
    }
    
    // * Validate that we have a valid path before proceeding
    if (!remotePath && !directory) {
      throw new Error(`Torrent completed but no file path found. This usually means the torrent was deleted from seedbox or files are in an unexpected location.`);
    }
    
    // * Step 3.5: Check if this is a season pack or TV episode with a folder
    const { hasOtherVideosUsingTorrent } = await import('./database.js');
    const isSeasonPack = video.type === 'season_pack' || hasOtherVideosUsingTorrent(torrentHash, videoId);
    const isTVEpisodeFolder = video.type === 'tv' && video.season && video.episode && directory;
    
    let localPath;
    
    // * Process as season pack if: detected as pack OR TV episode in folder (proactive caching)
    if (isSeasonPack || isTVEpisodeFolder) {
      console.log(`📦 ${isSeasonPack ? 'Season pack detected' : 'TV episode in folder - caching for potential season pack'}...`);
      
      const seasonPackCacheModule = await import('./seasonPackCache.js');
      const seasonPackCache = seasonPackCacheModule.default;
      const { SEASON_PACK_DIR } = seasonPackCacheModule;
      
      let packFolder = seasonPackCache.hasSeasonPackFolder(torrentHash);
      
      // * For season packs (type: 'season_pack'), always download the folder if not cached
      if (!packFolder && directory) {
        // * MUTEX LOCK: Check if another episode is already downloading this folder
        if (activeFolderDownloads.has(torrentHash)) {
          console.log(`   ⏳ Another episode is downloading this folder, waiting...`);
          console.log(`   📦 Torrent hash: ${torrentHash.substring(0, 12)}...`);
          
          // * Wait for the download to complete (check every 5 seconds)
          const maxWaitTime = 30 * 60 * 1000; // 30 minutes max wait
          const checkInterval = 5000; // 5 seconds
          const startWait = Date.now();
          
          while (activeFolderDownloads.has(torrentHash)) {
            if (Date.now() - startWait > maxWaitTime) {
              throw new Error(`Timeout waiting for season pack folder download (30 min max)`);
            }
            
            await new Promise(resolve => setTimeout(resolve, checkInterval));
            
            // * Check if folder was registered in the meantime
            packFolder = seasonPackCache.hasSeasonPackFolder(torrentHash);
            if (packFolder) {
              console.log(`   ✅ Folder download completed by another episode!`);
              break;
            }
          }
          
          // * If still not found after waiting, throw error
          if (!packFolder) {
            throw new Error(`Season pack folder not found after waiting for download`);
          }
          
        } else {
          // * ACQUIRE LOCK: This episode will download the folder
          activeFolderDownloads.set(torrentHash, {
            downloading: true,
            videoId: videoId,
            startedAt: Date.now()
          });
          
          console.log(`   📥 Folder not cached, downloading from seedbox...`);
          console.log(`   🔒 Lock acquired by video ${videoId}`);
          
          try {
            const folderName = basename(directory);
            const localFolderPath = resolve(join(SEASON_PACK_DIR, folderName));
            
            console.log(`   📥 Downloading folder: ${folderName}`);
            console.log(`   💾 Local path: ${localFolderPath}`);
            
            // * Download entire folder via rsync
            await downloadFolderFromSeedbox(videoId, directory, localFolderPath);
            
            // * Register in cache
            packFolder = seasonPackCache.registerSeasonPackFolder({
              torrentHash,
              folderName,
              folderPath: localFolderPath,
              title: video.title,
              season: video.season,
              totalSize: fileSize,
              episodeCount: 99 // Will be updated as episodes process
            });
            
            console.log(`✅ Season pack folder downloaded and cached!`);
            
          } finally {
            // * RELEASE LOCK: Always release, even if download fails
            activeFolderDownloads.delete(torrentHash);
            console.log(`   🔓 Lock released for torrent ${torrentHash.substring(0, 12)}...`);
          }
        }
      } else if (packFolder) {
        console.log(`♻️  Season pack folder already on VPS: ${packFolder.folder_name}`);
      } else {
        // * No folder cached and no directory on seedbox
        // * This can happen if another episode already downloaded and deleted the folder
        throw new Error(`Season pack folder not found in cache or on seedbox. Hash: ${torrentHash.substring(0, 12)}... may have been cleaned up. Please retry or manually download.`);
      }
      
      // * For season packs (type: 'season_pack'), use the folder path directly
      if (video.type === 'season_pack') {
        console.log(`   📦 Season pack - using folder path for processing`);
        localPath = packFolder.folder_path;
      } else {
        // * Extract specific episode file using qBittorrent API (more reliable than fuzzy matching)
        const episodeFile = await seasonPackCache.getEpisodeFilePathFromQBittorrent(torrentHash, video.season, video.episode);
        
        if (!episodeFile) {
          throw new Error(`Could not find S${video.season.toString().padStart(2, '0')}E${video.episode.toString().padStart(2, '0')} in season pack folder`);
        }
        
        console.log(`   ✅ Found episode file: ${basename(episodeFile)}`);
        localPath = episodeFile;
      }
      
      // * Update progress to show file is ready on VPS (no transfer needed)
      updateVideoStatus(videoId, 'downloading', {
        download_progress: 1  // 100% - file is ready on VPS
      });
      addLog(videoId, 'SEASON_PACK_EXTRACT', 'Episode file extracted from season pack folder');
      
    } else {
      // * SINGLE VIDEO or MOVIE: Normal transfer
      if (!remotePath) {
        throw new Error(`Cannot download single file: remotePath is undefined. Torrent hash: ${torrentHash.substring(0, 12)}...`);
      }
      
    const localFileName = basename(remotePath);
      localPath = resolve(join(DOWNLOAD.PATH, localFileName));
      
      // * Reset progress to show entering VPS transfer phase
      updateVideoStatus(videoId, 'downloading', {
        download_progress: 0  // Reset to 0% for VPS transfer phase
      });
      addLog(videoId, 'VPS_TRANSFER_START', 'Starting transfer from seedbox to VPS');
    
    // * 🚀 Use rsync for MUCH faster transfers (50-100 MB/s vs 20-30 MB/s)
    await downloadFromSeedboxRsync(videoId, remotePath, localPath);
    }
    
    // * Step 5: Cleanup seedbox files and season pack folders
    if (isSeasonPack || isTVEpisodeFolder) {
      // * SEASON PACK or TV FOLDER: Handle folder cleanup
      const seasonPackCacheModule = await import('./seasonPackCache.js');
      const seasonPackCache = seasonPackCacheModule.default;
      
      // * Mark this episode as completed
      seasonPackCache.markEpisodeCompleted(torrentHash);
      
      // * Check if all episodes are done
      const { hasOtherVideosUsingTorrent } = await import('./database.js');
      const othersNeedTorrent = hasOtherVideosUsingTorrent(torrentHash, videoId);
      
      if (!othersNeedTorrent) {
        console.log(`✅ All episodes from season pack transferred!`);
        
        // * NOTE: Don't delete local folder yet - episodes still need to upload!
        // * Local folder will be cleaned up after upload completes
        console.log(`   📁 Keeping local folder for upload phase`);
        
        // * Delete from seedbox to free space
    if (directory) {
          try {
      await deleteSeedboxFile(videoId, directory);
          } catch (e) {
            console.log(`⚠️  Could not delete seedbox folder: ${e.message}`);
          }
        }
        
        // * Stop seeding
        await removeTorrent(torrentHash, false);
        console.log(`🛑 Season pack seedbox torrent stopped (local folder kept for upload)`);
        addLog(videoId, 'SEASON_PACK_SEEDBOX_CLEANUP', 'Seedbox cleaned, local folder kept for upload');
    } else {
        console.log(`♻️  Keeping season pack folder - other episodes still processing`);
        addLog(videoId, 'SEASON_PACK_KEEP', 'Season pack folder kept for other episodes');
      }
      
    } else {
      // * SINGLE VIDEO: Normal cleanup
      if (directory) {
        await deleteSeedboxFile(videoId, directory);
      } else {
      await deleteSeedboxFile(videoId, remotePath);
    }
    
      // * Stop seeding if no other videos need it
      try {
        const { hasOtherVideosUsingTorrent } = await import('./database.js');
        const othersUsingTorrent = hasOtherVideosUsingTorrent(torrentHash, videoId);
        
        if (othersUsingTorrent) {
          console.log(`♻️  Keeping torrent active - other episodes still need it`);
          addLog(videoId, 'SEEDBOX_KEEP', 'Torrent kept for other episodes');
        } else {
          console.log(`🛑 Stopping torrent seeding...`);
          await removeTorrent(torrentHash, false);
          console.log(`✅ Torrent stopped`);
          addLog(videoId, 'SEEDBOX_STOP', 'Torrent stopped after transfer');
        }
    } catch (error) {
      console.log(`⚠️  Could not stop torrent: ${error.message}`);
      }
    }
    
    // * Step 7: Update database with file info
    updateVideoStatus(videoId, 'downloading', {
      download_progress: 1,
      file_path: localPath,
      file_size: fileSize
    });
    
    console.log(`✅ Seedbox download complete: ${video.title}`);
    console.log(`   Local path: ${localPath}`);
    
    // * SEASON PACK COMPLETION: Check if it's actually a directory before processing
    if (video.type === 'season_pack') {
      console.log(`📦 SEASON PACK COMPLETION: Checking path type`);
      console.log(`   📁 Path: ${localPath}`);
      
      try {
        // * Check if the path is a file or directory
        const fs = await import('fs/promises');
        const path = await import('path');
        const stats = await fs.stat(localPath);
        
        if (stats.isFile()) {
          // * Single file - not a season pack, process as individual episode
          console.log(`⚠️  Single file detected, not a season pack: ${path.basename(localPath)}`);
          console.log(`   This appears to be a single episode, not a full season pack`);
          console.log(`   Processing as individual episode instead...`);
          
          // * Update the video type to 'tv' and process as regular episode
          updateVideoStatus(videoId, 'completed', {
            type: 'tv',
            file_path: localPath,
            download_progress: 1.0
          });
          
          console.log(`✅ Converted season pack to individual episode: ${video.title}`);
          
        } else if (stats.isDirectory()) {
          // * Directory - use Python script for episode extraction
          console.log(`📦 SEASON PACK COMPLETION: Using Python processor`);
          console.log(`   📁 Season pack folder: ${localPath}`);
          
          const { spawn } = await import('child_process');
          const pythonScript = './season-pack-processor.py';
          
          console.log(`🐍 Running Python season pack processor...`);
          
          const pythonProcess = spawn('python3', [pythonScript, videoId.toString(), localPath], {
            cwd: process.cwd(),
            stdio: ['pipe', 'pipe', 'pipe']
          });
          
          let pythonOutput = '';
          let pythonError = '';
          
          pythonProcess.stdout.on('data', (data) => {
            const output = data.toString();
            pythonOutput += output;
            console.log(`🐍 ${output.trim()}`);
          });
          
          pythonProcess.stderr.on('data', (data) => {
            const error = data.toString();
            pythonError += error;
            console.error(`🐍 ERROR: ${error.trim()}`);
          });
          
          // * Wait for Python script to complete
          const exitCode = await new Promise((resolve) => {
            pythonProcess.on('close', resolve);
          });
          
          if (exitCode === 0) {
            console.log(`✅ Python season pack processing completed successfully`);
          } else {
            throw new Error(`Python script failed with exit code ${exitCode}: ${pythonError}`);
          }
        } else {
          throw new Error(`Invalid path type: ${localPath} is neither a file nor directory`);
        }
        
      } catch (error) {
        console.error(`❌ Season pack processing failed: ${error.message}`);
        updateVideoStatus(videoId, 'failed', {
          error_message: `Season pack processing failed: ${error.message}`
        });
      }
    } else {
      // * Regular episode processing - check for shared torrent hash
      const allVideos = await SafeDatabase.getAllVideos([]);
      const allVideosWithHash = allVideos.filter(v => 
        v.torrent_hash === video.torrent_hash && 
        (v.status === 'downloading' || v.status === 'processing')
      );
      
      if (allVideosWithHash.length > 1) {
        console.log(`📦 SHARED TORRENT COMPLETION: Processing ${allVideosWithHash.length} episodes from shared torrent`);
        
        // * Find individual episode files in the season pack folder
        const episodeFiles = await findEpisodeFilesInSeasonPack(localPath);
        console.log(`   Found ${episodeFiles.length} episode files in shared torrent`);
        
        allVideosWithHash.forEach(episodeVideo => {
          if (episodeVideo.id !== videoId) {
            // * Find the specific episode file for this video
            const episodeFile = findEpisodeFileForVideo(episodeFiles, episodeVideo);
            
            if (episodeFile) {
              console.log(`   ✅ Found episode file for S${episodeVideo.season}E${episodeVideo.episode}: ${episodeFile.name}`);
              updateVideoStatus(episodeVideo.id, 'downloading', {
                download_progress: 1.0,
                file_path: episodeFile.path,
                file_size: episodeFile.size,
                error_message: `Shared torrent completed by master video (ID: ${videoId})`
              });
            } else {
              console.log(`   ❌ Could not find episode file for S${episodeVideo.season}E${episodeVideo.episode}`);
              updateVideoStatus(episodeVideo.id, 'failed', {
                error_message: `Episode file not found in shared torrent for S${episodeVideo.season}E${episodeVideo.episode}`
              });
            }
          }
        });
      }
    }
    
    return {
      success: true,
      filePath: localPath,
      fileSize: fileSize
    };
    
  } catch (error) {
    console.error(`❌ Seedbox download failed for video ${videoId}:`, error.message);
    
    await ErrorRecovery.handleGenericError(videoId, 'performDownload', error);
    
    throw error;
  }
}

/**
 * Find all episode files in a season pack folder
 */
async function findEpisodeFilesInSeasonPack(seasonPackPath) {
  try {
    const files = await fs.readdir(seasonPackPath);
    const episodeFiles = [];
    
    for (const file of files) {
      const filePath = join(seasonPackPath, file);
      const stats = await fs.stat(filePath);
      
      // * Only process video files (not directories)
      if (stats.isFile() && /\.(mkv|mp4|avi|mov|wmv|flv|webm)$/i.test(file)) {
        episodeFiles.push({
          name: file,
          path: filePath,
          size: stats.size
        });
      }
    }
    
    console.log(`   📁 Found ${episodeFiles.length} episode files in season pack`);
    episodeFiles.forEach(f => console.log(`      - ${f.name} (${(f.size / 1024 / 1024 / 1024).toFixed(2)} GB)`));
    
    return episodeFiles;
  } catch (error) {
    console.error(`❌ Error reading season pack folder ${seasonPackPath}:`, error.message);
    return [];
  }
}

/**
 * Find the specific episode file for a video based on season and episode number
 */
function findEpisodeFileForVideo(episodeFiles, video) {
  const season = video.season.toString().padStart(2, '0');
  const episode = video.episode.toString().padStart(2, '0');
  
  // * Try different patterns to match the episode file
  const patterns = [
    new RegExp(`S${season}E${episode}`, 'i'),  // S01E02
    new RegExp(`S${season}E${episode}[^0-9]`, 'i'),  // S01E02 followed by non-digit
    new RegExp(`Episode\\s*${video.episode}`, 'i'),  // Episode 2
    new RegExp(`E${episode}[^0-9]`, 'i'),  // E02 followed by non-digit
    new RegExp(`-\\s*E${episode}\\s*-`, 'i'),  // - E02 -
    new RegExp(`E${episode}\\.`, 'i')  // E02.
  ];
  
  for (const file of episodeFiles) {
    for (const pattern of patterns) {
      if (pattern.test(file.name)) {
        console.log(`   🎯 Matched episode file: ${file.name} (pattern: ${pattern})`);
        return file;
      }
    }
  }
  
  console.log(`   ❌ No episode file found for S${season}E${episode} in ${episodeFiles.length} files`);
  episodeFiles.forEach(f => console.log(`      Available: ${f.name}`));
  
  return null;
}

/**
 * Check if seedbox is enabled
 */
export function isSeedboxEnabled() {
  return SEEDBOX_CONFIG.enabled && SEEDBOX_CONFIG.password;
}

export default {
  searchTorrentOnSeedbox,
  addTorrentToSeedbox,
  checkSeedboxCompletion,
  downloadFromSeedbox,
  deleteSeedboxFile,
  downloadViaSeedbox,
  isSeedboxEnabled
};

