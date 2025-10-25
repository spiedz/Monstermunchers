/**
 * Season Pack Service
 * Automated season pack discovery, download, and episode extraction
 */

import { searchTVSeasonPack, selectBestTorrent } from './jackettService.js';
import { getMovieDetails, getTVShowDetails, getSeasonDetails } from './tmdbService.js';
import { addVideo, updateVideoStatus, videoExists, getAllVideos } from './database.js';
import chalk from 'chalk';

/**
 * Process a season pack request
 * Searches for season pack, downloads it, and creates entries for all episodes
 * 
 * @param {string} title - TV show title
 * @param {number} tmdbId - TMDB ID for the show
 * @param {number} season - Season number
 * @returns {Promise<Object>} - Result with episode count and torrent info
 */
export async function processSeasonPack(title, tmdbId, season) {
  try {
    console.log(chalk.blue(`\n📦 Processing Season Pack Request`));
    console.log(`   Show: ${title}`);
    console.log(`   TMDB ID: ${tmdbId}`);
    console.log(`   Season: ${season}`);
    
    // * Step 1: Get episode count from TMDB
    console.log(chalk.cyan(`\n🔍 Fetching season details from TMDB...`));
    const seasonDetails = await getSeasonDetails(tmdbId, season);
    
    if (!seasonDetails || !seasonDetails.episodes) {
      throw new Error('Could not fetch season details from TMDB');
    }
    
    const episodeCount = seasonDetails.episodes.length;
    console.log(chalk.green(`✅ Found ${episodeCount} episodes in Season ${season}`));
    
    // * Step 2: Search for season pack
    console.log(chalk.cyan(`\n🔍 Searching for season pack torrents...`));
    const torrents = await searchTVSeasonPack(title, season);
    
    if (!torrents || torrents.length === 0) {
      throw new Error('No season pack torrents found');
    }
    
    console.log(chalk.yellow(`📋 Found ${torrents.length} potential season packs`));
    
    // * Step 3: Filter for 1080p only, then select best torrent
    const torrents1080p = torrents.filter(t => {
      const is1080p = /1080p/i.test(t.title);
      if (!is1080p) {
        console.log(chalk.gray(`   ⏭️  Skipping ${t.title.substring(0, 50)}... - Not 1080p`));
      }
      return is1080p;
    });
    
    console.log(chalk.cyan(`📺 Found ${torrents1080p.length} 1080p torrents (filtered from ${torrents.length} total)`));
    
    const bestTorrent = selectBestTorrent(torrents1080p.length > 0 ? torrents1080p : torrents, {
      searchTitle: `${title} S${season.toString().padStart(2, '0')}`,
      minSeeders: 5,
      preferredQuality: '1080p',
      maxSizeGB: 100, // * Season packs can be large
      minSizeGB: 2    // * Minimum reasonable size
    });
    
    if (!bestTorrent) {
      throw new Error('No suitable season pack found after filtering');
    }
    
    console.log(chalk.green(`\n✅ Selected Season Pack:`));
    console.log(`   Title: ${bestTorrent.title}`);
    console.log(`   Seeders: ${bestTorrent.seeders}`);
    console.log(`   Size: ${(bestTorrent.size / 1024 / 1024 / 1024).toFixed(2)} GB`);
    console.log(`   Quality: ${bestTorrent.quality || 'Unknown'}`);
    
    // * Step 4: Create a single "master" season pack entry instead of individual episodes
    console.log(chalk.cyan(`\n📝 Creating master season pack entry for Season ${season}...`));
    
    const seasonPackTitle = `${title} S${season.toString().padStart(2, '0')} Season Pack`;
    
    // * Check if season pack already exists
    const existingSeasonPack = getAllVideos().find(v => 
      v.title === seasonPackTitle && 
      v.tmdb_id === tmdbId && 
      v.type === 'season_pack' && 
      v.season === season
    );
    
    if (existingSeasonPack) {
      console.log(chalk.gray(`   ⏭️  Season ${season} pack already exists, skipping`));
      return {
        success: true,
        episodeCount,
        created: 0,
        skipped: episodeCount,
        torrent: {
          title: bestTorrent.title,
          hash: bestTorrent.infoHash,
          magnet: bestTorrent.magnetUrl,
          seeders: bestTorrent.seeders,
          size: bestTorrent.size
        },
        episodes: []
      };
    }
    
    // * Create master season pack entry
    const seasonPackId = addVideo({
      title: seasonPackTitle,
      tmdb_id: tmdbId,
      type: 'season_pack',
      season: season,
      episode: null,
      torrent_magnet: bestTorrent.magnetUrl,
      torrent_hash: bestTorrent.infoHash,
      priority: 5,
      status: 'queued',
      episode_count: episodeCount
    });
    
    console.log(chalk.green(`   ✅ Created season pack entry (ID: ${seasonPackId}) for ${episodeCount} episodes`));
    console.log(chalk.yellow(`   Note: Individual episodes will be created after season pack download completes`));
    
    console.log(chalk.green(`\n✅ Season Pack Processing Complete!`));
    console.log(`   Created: 1 season pack for ${episodeCount} episodes`);
    console.log(`   Torrent: ${bestTorrent.infoHash.substring(0, 12)}...`);
    
    return {
      success: true,
      episodeCount,
      created: 1, // * Count as 1 season pack, not individual episodes
      skipped: 0,
      torrent: {
        title: bestTorrent.title,
        hash: bestTorrent.infoHash,
        magnet: bestTorrent.magnetUrl,
        seeders: bestTorrent.seeders,
        size: bestTorrent.size
      },
      episodes: [] // * No individual episodes created yet
    };
    
  } catch (error) {
    console.error(chalk.red(`❌ Season pack processing failed: ${error.message}`));
    throw error;
  }
}

/**
 * Process a complete series pack (all seasons)
 * Detects S01-S05 style packs and creates entries for all seasons
 */
export async function processCompleteSeries(title, tmdbId, detectedSeasons) {
  try {
    console.log(chalk.blue(`\n📦 Processing Complete Series - Individual Season Packs`));
    console.log(`   Show: ${title}`);
    console.log(`   TMDB ID: ${tmdbId}`);
    console.log(`   Detected Seasons: ${detectedSeasons.join(', ')}`);
    
    // * 🛡️ DATA VALIDATION: Validate season data before processing
    if (!Array.isArray(detectedSeasons) || detectedSeasons.length === 0) {
      throw new Error('Invalid season data provided');
    }
    
    if (!tmdbId || typeof tmdbId !== 'number') {
      throw new Error('Invalid TMDB ID provided');
    }
    
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      throw new Error('Invalid title provided');
    }
    
    console.log(chalk.green(`✅ Data validation passed`));
    
    let totalCreated = 0;
    let totalSkipped = 0;
    const seasonTorrents = [];
    
    // * Process each season individually
    for (const season of detectedSeasons) {
      console.log(chalk.cyan(`\n🔍 Processing Season ${season}...`));
      
      // * Get season details from TMDB
      const seasonDetails = await getSeasonDetails(tmdbId, season);
      
      if (!seasonDetails || !seasonDetails.episodes) {
        console.log(chalk.yellow(`⚠️  Could not fetch details for Season ${season}, skipping`));
        continue;
      }
      
      const episodeCount = seasonDetails.episodes.length;
      console.log(chalk.green(`✅ Found ${episodeCount} episodes in Season ${season}`));
      
      // * Search for individual season pack for this specific season
      console.log(chalk.cyan(`🔍 Searching for Season ${season} pack...`));
      const torrents = await searchTVSeasonPack(title, season);
      
      if (!torrents || torrents.length === 0) {
        console.log(chalk.red(`❌ No torrents found for Season ${season}, skipping`));
        continue;
      }
      
      console.log(chalk.yellow(`📋 Found ${torrents.length} torrents for Season ${season}`));
      
      // * Filter for 1080p season packs
      const torrents1080p = torrents.filter(t => {
        const is1080p = /1080p/i.test(t.title);
        const isSeasonPack = /S\d{1,2}/i.test(t.title) && !/S\d{1,2}\s*[-\.to]+\s*S\d{1,2}/i.test(t.title); // Single season, not range
        return is1080p && isSeasonPack;
      });
      
      console.log(chalk.cyan(`📺 Found ${torrents1080p.length} 1080p season packs for Season ${season}`));
      
      // * Select best torrent for this season
      const bestTorrent = selectBestTorrent(torrents1080p.length > 0 ? torrents1080p : torrents, {
        searchTitle: `${title} S${season.toString().padStart(2, '0')}`,
        minSeeders: 5,
        preferredQuality: '1080p',
        maxSizeGB: 20, // Max 20GB per season
        minSizeGB: 1    // Min 1GB per season
      });
      
      // * 🛡️ TORRENT HASH VALIDATION: Ensure torrent is valid and season-appropriate
      if (!bestTorrent || !bestTorrent.infoHash) {
        console.log(chalk.red(`❌ No valid torrent found for Season ${season}, skipping`));
        continue;
      }
      
      // * Validate torrent hash format (should be 40 characters)
      if (bestTorrent.infoHash.length !== 40) {
        console.log(chalk.red(`❌ Invalid torrent hash format for Season ${season}, skipping`));
        continue;
      }
      
      console.log(chalk.green(`✅ Valid torrent found for Season ${season}: ${bestTorrent.infoHash.substring(0, 12)}...`));
      
      if (!bestTorrent) {
        console.log(chalk.red(`❌ No suitable torrent found for Season ${season}, skipping`));
        continue;
      }
      
      console.log(chalk.green(`✅ Selected Season ${season} Pack:`));
      console.log(`   Title: ${bestTorrent.title}`);
      console.log(`   Seeders: ${bestTorrent.seeders}`);
      console.log(`   Size: ${(bestTorrent.size / 1024 / 1024 / 1024).toFixed(2)} GB`);
      
      // * Store torrent info for this season
      seasonTorrents.push({
        season,
        torrent: bestTorrent
      });
      
      // * 🛡️ DUPLICATE DETECTION: Check for existing episodes with same torrent hash
      const existingEpisodesWithHash = getAllVideos().filter(v => 
        v.torrent_hash === bestTorrent.infoHash && 
        v.tmdb_id === tmdbId && 
        v.type === 'tv' && 
        v.season === season
      );
      
      if (existingEpisodesWithHash.length > 0) {
        console.log(chalk.yellow(`⚠️  Found ${existingEpisodesWithHash.length} existing episodes with same torrent hash for Season ${season}`));
        console.log(chalk.yellow(`   This might indicate duplicate season data - skipping Season ${season}`));
        continue;
      }
      
      // * Create a single "master" season pack entry instead of individual episodes
      console.log(chalk.cyan(`📝 Creating master season pack entry for Season ${season}...`));
      
      const seasonPackTitle = `${title} S${season.toString().padStart(2, '0')} Season Pack`;
      
      // * Check if season pack already exists
      const existingSeasonPack = getAllVideos().find(v => 
        v.title === seasonPackTitle && 
        v.tmdb_id === tmdbId && 
        v.type === 'season_pack' && 
        v.season === season
      );
      
      if (existingSeasonPack) {
        console.log(chalk.gray(`   ⏭️  Season ${season} pack already exists, skipping`));
        totalSkipped += episodeCount;
        continue;
      }
      
      // * Create master season pack entry
      const seasonPackId = addVideo({
        title: seasonPackTitle,
        tmdb_id: tmdbId,
        type: 'season_pack',
        season: season,
        episode: null,
        torrent_magnet: bestTorrent.magnetUrl,
        torrent_hash: bestTorrent.infoHash,
        priority: 5,
        status: 'queued',
        episode_count: episodeCount
      });
      
      console.log(chalk.green(`   ✅ Created season pack entry (ID: ${seasonPackId}) for ${episodeCount} episodes`));
      totalCreated += 1; // * Count as 1 season pack, not individual episodes
    }
    
    console.log(chalk.green(`\n✅ Complete Series Processing Complete!`));
    console.log(`   Total Created: ${totalCreated} season packs across ${seasonTorrents.length} seasons`);
    console.log(`   Total Skipped: ${totalSkipped} episodes (already exist)`);
    console.log(chalk.yellow(`   Note: Individual episodes will be created after season packs download and complete`));
    
    // * Show summary of found torrents
    if (seasonTorrents.length > 0) {
      console.log(chalk.blue(`\n📋 Season Pack Summary:`));
      seasonTorrents.forEach(({ season, torrent }) => {
        console.log(`   Season ${season}: ${torrent.title.substring(0, 50)}... (${torrent.seeders} seeders)`);
      });
    }
    
    return {
      success: true,
      totalSeasons: seasonTorrents.length,
      totalEpisodes: totalCreated + totalSkipped,
      created: totalCreated,
      skipped: totalSkipped,
      seasonTorrents: seasonTorrents.map(({ season, torrent }) => ({
        season,
        torrent: {
          title: torrent.title,
          hash: torrent.infoHash,
          magnet: torrent.magnetUrl,
          seeders: torrent.seeders,
          size: torrent.size
        }
      }))
    };
    
  } catch (error) {
    console.error(chalk.red(`❌ Complete series processing failed: ${error.message}`));
    throw error;
  }
}

/**
 * Validate and search for season pack by TMDB ID
 * 
 * @param {number} tmdbId - TMDB ID
 * @param {number} season - Season number
 * @returns {Promise<Object>} - Season pack info
 */
export async function searchSeasonPackByTMDB(tmdbId, season) {
  try {
    // * Get show details from TMDB
    const showDetails = await getTVShowDetails(tmdbId);
    
    if (!showDetails) {
      throw new Error(`TV show not found with TMDB ID: ${tmdbId}`);
    }
    
    const title = showDetails.name;
    
    // * Validate season exists
    const seasonDetails = await getSeasonDetails(tmdbId, season);
    
    if (!seasonDetails) {
      throw new Error(`Season ${season} not found for ${title}`);
    }
    
    // * Search for season pack
    const result = await processSeasonPack(title, tmdbId, season);
    
    return result;
    
  } catch (error) {
    console.error(chalk.red(`❌ Season pack search failed: ${error.message}`));
    throw error;
  }
}

/**
 * Search for complete series pack by TMDB ID
 * Automatically detects all seasons and creates entries for all episodes
 */
export async function searchCompleteSeriesByTMDB(tmdbId) {
  try {
    // * Get show details from TMDB
    const showDetails = await getTVShowDetails(tmdbId);
    
    if (!showDetails) {
      throw new Error(`TV show not found with TMDB ID: ${tmdbId}`);
    }
    
    const title = showDetails.name;
    const totalSeasons = showDetails.number_of_seasons || 1;
    
    console.log(chalk.blue(`📺 ${title} has ${totalSeasons} seasons`));
    
    // * Create array of all seasons
    const allSeasons = Array.from({ length: totalSeasons }, (_, i) => i + 1);
    
    // * Process complete series
    const result = await processCompleteSeries(title, tmdbId, allSeasons);
    
    return result;
    
  } catch (error) {
    console.error(chalk.red(`❌ Complete series search failed: ${error.message}`));
    throw error;
  }
}

/**
 * Process a completed season pack and create individual episode entries
 * This is called when a season pack download completes
 * 
 * @param {number} seasonPackId - ID of the completed season pack
 * @param {string} seasonPackPath - Path to the downloaded season pack folder
 * @returns {Promise<Object>} - Result with created episode count
 */
export async function processSeasonPackCompletion(seasonPackId, seasonPackPath) {
  try {
    console.log(chalk.blue(`\n📦 Processing Season Pack Completion`));
    console.log(`   Season Pack ID: ${seasonPackId}`);
    console.log(`   Path: ${seasonPackPath}`);
    
    // * 🛡️ VALIDATION: Ensure season pack path exists and is accessible
    const fs = await import('fs/promises');
    try {
      await fs.access(seasonPackPath);
      console.log(chalk.green(`✅ Season pack path verified: ${seasonPackPath}`));
    } catch (error) {
      throw new Error(`Season pack path does not exist or is not accessible: ${seasonPackPath}`);
    }
    
    // * Get the season pack video record
    const seasonPackVideo = getAllVideos().find(v => v.id === seasonPackId);
    if (!seasonPackVideo) {
      throw new Error('Season pack video not found');
    }
    
    // * 🛡️ VALIDATION: Ensure this is actually a season pack type
    if (seasonPackVideo.type !== 'season_pack') {
      throw new Error(`Invalid video type for season pack completion: ${seasonPackVideo.type}`);
    }
    
    console.log(`   Show: ${seasonPackVideo.title}`);
    console.log(`   Season: ${seasonPackVideo.season}`);
    console.log(`   Episode Count: ${seasonPackVideo.episode_count}`);
    
    // * Get season details from TMDB
    const seasonDetails = await getSeasonDetails(seasonPackVideo.tmdb_id, seasonPackVideo.season);
    if (!seasonDetails || !seasonDetails.episodes) {
      throw new Error('Could not fetch season details from TMDB');
    }
    
    const episodeCount = seasonDetails.episodes.length;
    console.log(chalk.green(`✅ Found ${episodeCount} episodes in Season ${seasonPackVideo.season}`));
    
    // * Check if path is a single file or directory
    const path = await import('path');
    const stats = await fs.stat(seasonPackPath);
    
    let episodeFiles = [];
    
    if (stats.isFile()) {
      // * Single file - not a season pack, just one episode
      console.log(chalk.yellow(`⚠️  Single file detected, not a season pack: ${path.basename(seasonPackPath)}`));
      console.log(chalk.yellow(`   This appears to be a single episode, not a full season pack`));
      
      episodeFiles.push({
        name: path.basename(seasonPackPath),
        path: seasonPackPath,
        size: stats.size
      });
      
      console.log(chalk.blue(`   Processing as single episode instead of season pack`));
    } else if (stats.isDirectory()) {
      // * Directory - scan for episode files
      console.log(chalk.blue(`📁 Scanning directory for episode files...`));
      
      const files = await fs.readdir(seasonPackPath);
      
      for (const file of files) {
        const filePath = path.join(seasonPackPath, file);
        const fileStats = await fs.stat(filePath);
        
        if (fileStats.isFile() && /\.(mkv|mp4|avi|mov|wmv|flv|webm)$/i.test(file)) {
          episodeFiles.push({
            name: file,
            path: filePath,
            size: fileStats.size
          });
        }
      }
    } else {
      throw new Error(`Invalid path type: ${seasonPackPath} is neither a file nor directory`);
    }
    
    console.log(chalk.yellow(`📁 Found ${episodeFiles.length} episode files`));
    
    // * Create individual episode entries
    let createdCount = 0;
    let skippedCount = 0;
    
    // * If we have only one file, it's likely a single episode, not a season pack
    if (episodeFiles.length === 1 && stats.isFile()) {
      console.log(chalk.blue(`📝 Single episode detected - creating single episode entry`));
      
      // * Try to extract episode number from filename
      const fileName = episodeFiles[0].name;
      const episodeMatch = fileName.match(/S\d+E(\d+)/i);
      const episodeNumber = episodeMatch ? parseInt(episodeMatch[1]) : 1;
      
      const episodeTitle = `${seasonPackVideo.title.replace(' Season Pack', '')} S${seasonPackVideo.season.toString().padStart(2, '0')}E${episodeNumber.toString().padStart(2, '0')}`;
      
      // * Check if episode already exists
      if (videoExists(seasonPackVideo.tmdb_id, 'tv', seasonPackVideo.season, episodeNumber)) {
        console.log(chalk.gray(`   ⏭️  ${episodeTitle} already exists, skipping`));
        skippedCount++;
      } else {
        // * Create single episode entry
        const episodeId = addVideo({
          title: episodeTitle,
          tmdb_id: seasonPackVideo.tmdb_id,
          type: 'tv',
          season: seasonPackVideo.season,
          episode: episodeNumber,
          torrent_magnet: seasonPackVideo.torrent_magnet,
          torrent_hash: seasonPackVideo.torrent_hash,
          file_path: episodeFiles[0].path,
          file_size: episodeFiles[0].size,
          status: 'downloading',
          download_progress: 1.0,
          priority: 5
        });
        
        console.log(chalk.green(`   ✅ Created ${episodeTitle} (ID: ${episodeId}) - File: ${episodeFiles[0].name}`));
        createdCount++;
      }
    } else {
      // * Multiple files - process as season pack
      console.log(chalk.blue(`📝 Multiple files detected - processing as season pack`));
      
      for (let episode = 1; episode <= episodeCount; episode++) {
        const episodeTitle = `${seasonPackVideo.title.replace(' Season Pack', '')} S${seasonPackVideo.season.toString().padStart(2, '0')}E${episode.toString().padStart(2, '0')}`;
        
        // * Check if episode already exists
        if (videoExists(seasonPackVideo.tmdb_id, 'tv', seasonPackVideo.season, episode)) {
          console.log(chalk.gray(`   ⏭️  ${episodeTitle} already exists, skipping`));
          skippedCount++;
          continue;
        }
        
        // * Find the matching episode file
        const season = seasonPackVideo.season.toString().padStart(2, '0');
        const episodeNum = episode.toString().padStart(2, '0');
        
        const patterns = [
          new RegExp(`S${season}E${episodeNum}`, 'i'),
          new RegExp(`S${season}E${episodeNum}[^0-9]`, 'i'),
          new RegExp(`Episode\\s*${episode}`, 'i'),
          new RegExp(`E${episodeNum}[^0-9]`, 'i'),
          new RegExp(`-\\s*E${episodeNum}\\s*-`, 'i'),
          new RegExp(`E${episodeNum}\\.`, 'i')
        ];
        
        let matchedFile = null;
        for (const file of episodeFiles) {
          for (const pattern of patterns) {
            if (pattern.test(file.name)) {
              matchedFile = file;
              break;
            }
          }
          if (matchedFile) break;
        }
        
        if (matchedFile) {
        // * 🛡️ VALIDATE EPISODE CREATION: Ensure season pack is complete before creating episodes
        const { validateEpisodeCreation } = await import('./episodeValidationService.js');
        const episodeData = {
          torrent_hash: seasonPackVideo.torrent_hash,
          type: 'tv',
          season: seasonPackVideo.season,
          episode: episode
        };
        
        const creationValidation = validateEpisodeCreation(episodeData);
        if (!creationValidation.valid) {
          console.log(chalk.red(`   ❌ Cannot create ${episodeTitle}: ${creationValidation.error}`));
          skippedCount++;
          continue;
        }
        
        // * Create episode entry with file path
        const episodeId = addVideo({
          title: episodeTitle,
          tmdb_id: seasonPackVideo.tmdb_id,
          type: 'tv',
          season: seasonPackVideo.season,
          episode: episode,
          torrent_magnet: seasonPackVideo.torrent_magnet,
          torrent_hash: seasonPackVideo.torrent_hash,
          file_path: matchedFile.path,
          file_size: matchedFile.size,
          status: 'downloading',
          download_progress: 1.0,
          priority: 5
        });
          
          console.log(chalk.green(`   ✅ Created ${episodeTitle} (ID: ${episodeId}) - File: ${matchedFile.name}`));
          createdCount++;
        } else {
          console.log(chalk.red(`   ❌ Could not find episode file for ${episodeTitle}`));
          skippedCount++;
        }
      }
    }
    
    console.log(chalk.green(`\n✅ Season Pack Processing Complete!`));
    console.log(`   Created: ${createdCount} episodes`);
    console.log(`   Skipped: ${skippedCount} episodes`);
    
    return {
      success: true,
      created: createdCount,
      skipped: skippedCount,
      total: episodeCount
    };
    
  } catch (error) {
    console.error(chalk.red(`❌ Season pack completion processing failed: ${error.message}`));
    throw error;
  }
}

export default {
  processSeasonPack,
  searchSeasonPackByTMDB,
  processCompleteSeries,
  searchCompleteSeriesByTMDB,
  processSeasonPackCompletion
};

