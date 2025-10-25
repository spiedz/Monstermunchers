/**
 * Failback Service
 * Comprehensive failback systems for handling various failure scenarios
 */

import chalk from 'chalk';
import { getAllVideos, updateVideoStatus, addLog } from './database.js';
import { searchMovie, searchTVEpisode, searchTVSeasonPack } from './jackettService.js';

/**
 * 🛡️ TORRENT FAILBACK: Find alternative torrents when primary fails
 */
export async function torrentFailback(videoId, reason = 'Primary torrent failed') {
  console.log(chalk.yellow(`\n🔄 TORRENT FAILBACK: Finding alternative torrent for video ${videoId}`));
  console.log(`   Reason: ${reason}`);
  
  try {
    const video = getAllVideos().find(v => v.id === videoId);
    if (!video) {
      throw new Error('Video not found');
    }
    
    addLog(videoId, 'FAILBACK_TORRENT', `Starting torrent failback: ${reason}`);
    
    // * Try different search strategies based on video type
    let alternativeTorrents = [];
    
    if (video.type === 'movie') {
      alternativeTorrents = await movieTorrentFailback(video);
    } else if (video.type === 'tv') {
      alternativeTorrents = await tvTorrentFailback(video);
    }
    
    if (alternativeTorrents.length === 0) {
      throw new Error('No alternative torrents found');
    }
    
    // * Select best alternative torrent
    const bestAlternative = selectBestAlternativeTorrent(alternativeTorrents, video);
    
    if (!bestAlternative) {
      throw new Error('No suitable alternative torrent found');
    }
    
    // * Update video with alternative torrent
    updateVideoStatus(videoId, 'queued', {
      torrent_magnet: bestAlternative.magnetUrl,
      torrent_hash: bestAlternative.infoHash,
      torrent_name: bestAlternative.title,
      failback_count: (video.failback_count || 0) + 1,
      failback_reason: reason
    });
    
    addLog(videoId, 'FAILBACK_TORRENT', `Alternative torrent found: ${bestAlternative.title.substring(0, 50)}...`);
    
    console.log(chalk.green(`✅ Torrent failback successful: ${bestAlternative.title.substring(0, 50)}...`));
    
    return {
      success: true,
      torrent: bestAlternative,
      failbackCount: (video.failback_count || 0) + 1
    };
    
  } catch (error) {
    console.error(chalk.red(`❌ Torrent failback failed: ${error.message}`));
    addLog(videoId, 'FAILBACK_TORRENT_ERROR', error.message);
    
    // * Mark as failed if no alternatives found
    updateVideoStatus(videoId, 'failed', {
      error_message: `Torrent failback failed: ${error.message}`,
      failback_attempted: true
    });
    
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Movie torrent failback strategies
 */
async function movieTorrentFailback(video) {
  const strategies = [
    // * Strategy 1: Search with year
    async () => {
      const searchTitle = video.year ? `${video.title} ${video.year}` : video.title;
      return await searchMovie(searchTitle);
    },
    
    // * Strategy 2: Search without year
    async () => {
      return await searchMovie(video.title);
    },
    
    // * Strategy 3: Search with different quality preferences
    async () => {
      const searchTitle = video.year ? `${video.title} ${video.year}` : video.title;
      return await searchMovie(searchTitle, { preferredQuality: '720p' });
    },
    
    // * Strategy 4: Search with different year variations
    async () => {
      if (video.year) {
        const altYear = video.year + 1;
        return await searchMovie(`${video.title} ${altYear}`);
      }
      return [];
    }
  ];
  
  const allResults = [];
  
  for (const strategy of strategies) {
    try {
      const results = await strategy();
      if (results && results.length > 0) {
        allResults.push(...results);
      }
    } catch (error) {
      console.log(chalk.gray(`   Strategy failed: ${error.message}`));
    }
  }
  
  return allResults;
}

/**
 * TV torrent failback strategies
 */
async function tvTorrentFailback(video) {
  const strategies = [
    // * Strategy 1: Search individual episode
    async () => {
      return await searchTVEpisode(video.title, video.season, video.episode);
    },
    
    // * Strategy 2: Search season pack
    async () => {
      return await searchTVSeasonPack(video.title, video.season);
    },
    
    // * Strategy 3: Search with different episode format
    async () => {
      const altTitle = video.title.replace(/[Ss]\d+[Ee]\d+/i, `S${video.season.toString().padStart(2, '0')}E${video.episode.toString().padStart(2, '0')}`);
      return await searchTVEpisode(altTitle, video.season, video.episode);
    },
    
    // * Strategy 4: Search with different quality
    async () => {
      return await searchTVEpisode(video.title, video.season, video.episode, { preferredQuality: '720p' });
    }
  ];
  
  const allResults = [];
  
  for (const strategy of strategies) {
    try {
      const results = await strategy();
      if (results && results.length > 0) {
        allResults.push(...results);
      }
    } catch (error) {
      console.log(chalk.gray(`   Strategy failed: ${error.message}`));
    }
  }
  
  return allResults;
}

/**
 * Select best alternative torrent
 */
function selectBestAlternativeTorrent(torrents, video) {
  if (!torrents || torrents.length === 0) return null;
  
  // * Filter out the original torrent (if hash is known)
  const filteredTorrents = torrents.filter(t => 
    !video.torrent_hash || t.infoHash !== video.torrent_hash
  );
  
  if (filteredTorrents.length === 0) return null;
  
  // * Sort by quality and seeders
  return filteredTorrents.sort((a, b) => {
    // * Prioritize higher seeders
    if (a.seeders !== b.seeders) {
      return b.seeders - a.seeders;
    }
    
    // * Prioritize better quality
    const qualityOrder = { 'BluRay': 4, 'WEB-DL': 3, 'WEBRip': 2, 'HDTV': 1, 'Unknown': 0 };
    const aQuality = qualityOrder[a.quality] || 0;
    const bQuality = qualityOrder[b.quality] || 0;
    
    if (aQuality !== bQuality) {
      return bQuality - aQuality;
    }
    
    // * Prefer smaller files (faster download)
    return a.size - b.size;
  })[0];
}

/**
 * 🛡️ UPLOAD FAILBACK: Try alternative upload methods
 */
export async function uploadFailback(videoId, reason = 'Primary upload failed') {
  console.log(chalk.yellow(`\n🔄 UPLOAD FAILBACK: Trying alternative upload for video ${videoId}`));
  console.log(`   Reason: ${reason}`);
  
  try {
    const video = getAllVideos().find(v => v.id === videoId);
    if (!video) {
      throw new Error('Video not found');
    }
    
    addLog(videoId, 'FAILBACK_UPLOAD', `Starting upload failback: ${reason}`);
    
    // * Try different upload strategies
    const strategies = [
      // * Strategy 1: Retry with different compression
      async () => {
        console.log(chalk.cyan(`   📤 Strategy 1: Retry with different compression`));
        return await retryUploadWithCompression(videoId);
      },
      
      // * Strategy 2: Try different upload service
      async () => {
        console.log(chalk.cyan(`   📤 Strategy 2: Try alternative upload service`));
        return await tryAlternativeUploadService(videoId);
      },
      
      // * Strategy 3: Split large files
      async () => {
        console.log(chalk.cyan(`   📤 Strategy 3: Split large file`));
        return await splitAndUpload(videoId);
      }
    ];
    
    for (const strategy of strategies) {
      try {
        const result = await strategy();
        if (result && result.success) {
          console.log(chalk.green(`✅ Upload failback successful`));
          return result;
        }
      } catch (error) {
        console.log(chalk.gray(`   Strategy failed: ${error.message}`));
      }
    }
    
    throw new Error('All upload strategies failed');
    
  } catch (error) {
    console.error(chalk.red(`❌ Upload failback failed: ${error.message}`));
    addLog(videoId, 'FAILBACK_UPLOAD_ERROR', error.message);
    
    updateVideoStatus(videoId, 'failed', {
      error_message: `Upload failback failed: ${error.message}`,
      failback_attempted: true
    });
    
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Retry upload with different compression
 */
async function retryUploadWithCompression(videoId) {
  // * This would implement different compression settings
  // * For now, just retry the original upload
  const { uploadToFileMoon } = await import('./filemoonUploader.js');
  return await uploadToFileMoon(videoId);
}

/**
 * Try alternative upload service
 */
async function tryAlternativeUploadService(videoId) {
  // * Try SeekStreaming as alternative
  const { uploadToSeekStreaming } = await import('./seekstreamingUploader.js');
  return await uploadToSeekStreaming(videoId);
}

/**
 * Split large files and upload
 */
async function splitAndUpload(videoId) {
  // * This would implement file splitting for large files
  // * For now, just retry the original upload
  const { uploadToFileMoon } = await import('./filemoonUploader.js');
  return await uploadToFileMoon(videoId);
}

/**
 * 🛡️ METADATA FAILBACK: Handle missing TMDB data
 */
export async function metadataFailback(videoId, reason = 'TMDB data missing') {
  console.log(chalk.yellow(`\n🔄 METADATA FAILBACK: Finding alternative metadata for video ${videoId}`));
  console.log(`   Reason: ${reason}`);
  
  try {
    const video = getAllVideos().find(v => v.id === videoId);
    if (!video) {
      throw new Error('Video not found');
    }
    
    addLog(videoId, 'FAILBACK_METADATA', `Starting metadata failback: ${reason}`);
    
    // * Try different metadata sources
    const strategies = [
      // * Strategy 1: Try different TMDB search terms
      async () => {
        return await searchTMDBWithVariations(video.title);
      },
      
      // * Strategy 2: Use IMDB as fallback
      async () => {
        return await searchIMDBMetadata(video.title);
      },
      
      // * Strategy 3: Use basic metadata from filename
      async () => {
        return await extractMetadataFromFilename(video.title);
      }
    ];
    
    for (const strategy of strategies) {
      try {
        const metadata = await strategy();
        if (metadata && metadata.tmdb_id) {
          // * Update video with alternative metadata
          updateVideoStatus(videoId, 'queued', {
            tmdb_id: metadata.tmdb_id,
            title: metadata.title || video.title,
            year: metadata.year || video.year,
            failback_metadata: true
          });
          
          addLog(videoId, 'FAILBACK_METADATA', `Alternative metadata found: ${metadata.title}`);
          
          console.log(chalk.green(`✅ Metadata failback successful: ${metadata.title}`));
          return { success: true, metadata };
        }
      } catch (error) {
        console.log(chalk.gray(`   Strategy failed: ${error.message}`));
      }
    }
    
    throw new Error('No alternative metadata found');
    
  } catch (error) {
    console.error(chalk.red(`❌ Metadata failback failed: ${error.message}`));
    addLog(videoId, 'FAILBACK_METADATA_ERROR', error.message);
    
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Search TMDB with different variations
 */
async function searchTMDBWithVariations(title) {
  const { searchTMDB } = await import('./tmdbService.js');
  
  const variations = [
    title,
    title.replace(/[Ss]\d+[Ee]\d+/i, ''), // Remove episode info
    title.replace(/\s*\(\d{4}\)/, ''), // Remove year
    title.split(' - ')[0], // Take first part before dash
    title.split(' S')[0] // Take part before season
  ];
  
  for (const variation of variations) {
    try {
      const result = await searchTMDB(variation.trim());
      if (result && result.id) {
        return result;
      }
    } catch (error) {
      // Continue to next variation
    }
  }
  
  return null;
}

/**
 * Search IMDB metadata (placeholder)
 */
async function searchIMDBMetadata(title) {
  // * This would implement IMDB search
  // * For now, return null
  return null;
}

/**
 * Extract metadata from filename
 */
async function extractMetadataFromFilename(filename) {
  // * Extract basic metadata from filename patterns
  const yearMatch = filename.match(/\((\d{4})\)/);
  const year = yearMatch ? parseInt(yearMatch[1]) : null;
  
  // * Clean up title
  let title = filename
    .replace(/[Ss]\d+[Ee]\d+.*/, '') // Remove episode info
    .replace(/\(\d{4}\)/, '') // Remove year
    .replace(/\./g, ' ') // Replace dots with spaces
    .trim();
  
  return {
    title,
    year,
    tmdb_id: null // No TMDB ID from filename
  };
}

/**
 * 🛡️ INTELLIGENT RETRY: Smart retry with exponential backoff
 */
export async function intelligentRetry(videoId, operation, maxRetries = 3) {
  const video = getAllVideos().find(v => v.id === videoId);
  if (!video) {
    throw new Error('Video not found');
  }
  
  const retryCount = video.retry_count || 0;
  
  if (retryCount >= maxRetries) {
    throw new Error(`Max retries (${maxRetries}) exceeded`);
  }
  
  // * Calculate delay with exponential backoff
  const baseDelay = 30000; // 30 seconds
  const delay = baseDelay * Math.pow(2, retryCount);
  
  console.log(chalk.yellow(`🔄 Intelligent retry ${retryCount + 1}/${maxRetries} for video ${videoId}`));
  console.log(`   Delay: ${delay / 1000} seconds`);
  
  // * Update retry count
  updateVideoStatus(videoId, 'queued', {
    retry_count: retryCount + 1,
    retry_delay: delay
  });
  
  // * Wait before retry
  await new Promise(resolve => setTimeout(resolve, delay));
  
  try {
    const result = await operation();
    
    // * Reset retry count on success
    updateVideoStatus(videoId, 'queued', {
      retry_count: 0,
      retry_delay: 0
    });
    
    return result;
    
  } catch (error) {
    addLog(videoId, 'INTELLIGENT_RETRY', `Retry ${retryCount + 1} failed: ${error.message}`);
    throw error;
  }
}

/**
 * 🛡️ GRACEFUL DEGRADATION: Handle partial failures
 */
export async function gracefulDegradation(videoId, partialSuccess = false) {
  console.log(chalk.yellow(`\n🔄 GRACEFUL DEGRADATION: Handling partial failure for video ${videoId}`));
  
  try {
    const video = getAllVideos().find(v => v.id === videoId);
    if (!video) {
      throw new Error('Video not found');
    }
    
    if (partialSuccess) {
      // * Mark as partially completed
      updateVideoStatus(videoId, 'completed', {
        partial_success: true,
        error_message: 'Partial success - some features may be limited'
      });
      
      addLog(videoId, 'GRACEFUL_DEGRADATION', 'Marked as partial success');
      
      console.log(chalk.green(`✅ Graceful degradation: Marked as partial success`));
      
      return {
        success: true,
        partial: true,
        message: 'Video processed with limitations'
      };
    } else {
      // * Try to salvage what we can
      const salvageResult = await salvageVideo(videoId);
      
      if (salvageResult.success) {
        console.log(chalk.green(`✅ Graceful degradation: Video salvaged`));
        return salvageResult;
      } else {
        throw new Error('Could not salvage video');
      }
    }
    
  } catch (error) {
    console.error(chalk.red(`❌ Graceful degradation failed: ${error.message}`));
    
    // * Mark as failed but with degradation info
    updateVideoStatus(videoId, 'failed', {
      error_message: `Graceful degradation failed: ${error.message}`,
      degradation_attempted: true
    });
    
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Salvage video from partial data
 */
async function salvageVideo(videoId) {
  const video = getAllVideos().find(v => v.id === videoId);
  
  // * Try to use whatever data we have
  if (video.file_path && video.file_size) {
    // * We have a file, try to process it
    updateVideoStatus(videoId, 'processing', {
      salvage_mode: true,
      error_message: 'Salvaging from partial data'
    });
    
    return {
      success: true,
      message: 'Video being salvaged from partial data'
    };
  } else if (video.torrent_hash) {
    // * We have torrent info, try to re-download
    updateVideoStatus(videoId, 'queued', {
      salvage_mode: true,
      error_message: 'Retrying download from torrent'
    });
    
    return {
      success: true,
      message: 'Video queued for re-download'
    };
  } else {
    return {
      success: false,
      error: 'No salvageable data found'
    };
  }
}

/**
 * 🛡️ COMPREHENSIVE FAILBACK: Master failback orchestrator
 */
export async function comprehensiveFailback(videoId, failureType, reason) {
  console.log(chalk.blue(`\n🛡️ COMPREHENSIVE FAILBACK: ${failureType} for video ${videoId}`));
  console.log(`   Reason: ${reason}`);
  
  const failbackStrategies = {
    'torrent_failed': () => torrentFailback(videoId, reason),
    'upload_failed': () => uploadFailback(videoId, reason),
    'metadata_failed': () => metadataFailback(videoId, reason),
    'download_timeout': () => intelligentRetry(videoId, () => torrentFailback(videoId, reason)),
    'partial_failure': () => gracefulDegradation(videoId, true)
  };
  
  const strategy = failbackStrategies[failureType];
  if (!strategy) {
    throw new Error(`Unknown failure type: ${failureType}`);
  }
  
  try {
    const result = await strategy();
    
    if (result.success) {
      console.log(chalk.green(`✅ Comprehensive failback successful for ${failureType}`));
    } else {
      console.log(chalk.yellow(`⚠️  Comprehensive failback partially successful for ${failureType}`));
    }
    
    return result;
    
  } catch (error) {
    console.error(chalk.red(`❌ Comprehensive failback failed for ${failureType}: ${error.message}`));
    
    // * Final fallback: graceful degradation
    return await gracefulDegradation(videoId, false);
  }
}



