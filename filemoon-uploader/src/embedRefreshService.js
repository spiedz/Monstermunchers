/**
 * Background service to refresh embed URLs for completed videos
 * Checks SeekStreaming API periodically to get embed URLs
 */

import { getAllVideos, updateVideoStatus, addLog } from './database.js';
import axios from 'axios';

const CHECK_INTERVAL = 1 * 60 * 1000; // * Check every 1 minute (more chill)
const MAX_AGE_HOURS = 24; // * Only check videos completed in last 24 hours

/**
 * Get SeekStreaming videos list
 */
async function getSeekStreamingVideos() {
  const apiToken = process.env.SEEKSTREAMING_API_TOKEN;
  
  if (!apiToken) {
    console.warn('⚠️  SEEKSTREAMING_API_TOKEN not configured');
    return [];
  }
  
  try {
    const response = await axios.get('https://seekstreaming.com/api/v1/video/manage', {
      params: {
        perPage: 200,  // * Get last 200 videos
        status: 'Active'
      },
      headers: {
        'api-token': apiToken
      }
    });
    
    if (response.data && response.data.data) {
      return response.data.data;
    }
    
    return [];
  } catch (error) {
    console.error(`❌ Failed to fetch SeekStreaming videos:`, error.message);
    return [];
  }
}

/**
 * Match local video with SeekStreaming video by name
 */
function matchSeekStreamingVideo(localVideo, seekVideos) {
  const localName = (localVideo.title || '').toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim();
  
  // * For TV shows, include season/episode in matching
  const localKey = localVideo.season && localVideo.episode
    ? `${localName} s${localVideo.season}e${localVideo.episode}`
    : localName;
  
  for (const seekVideo of seekVideos) {
    const seekName = (seekVideo.name || '').toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .trim();
    
    // * Check if names match (fuzzy matching)
    if (seekName.includes(localName) || localName.includes(seekName)) {
      return seekVideo;
    }
  }
  
  return null;
}

/**
 * Check and refresh a single video's embed URL
 */
async function refreshVideoEmbed(video, seekVideos, quietMode = true) {
  try {
    // * Skip if already has embed URL
    if (video.embed_url && video.file_code) {
      return true;
    }

    // * Match with SeekStreaming video
    const seekVideo = matchSeekStreamingVideo(video, seekVideos);

    if (!seekVideo || !seekVideo.id) {
      return false;
    }

    // * Generate embed URL from SeekStreaming video ID
    const embedUrl = `https://seekstreaming.com/v/${seekVideo.id}`;
    const downloadUrl = seekVideo.downloadUrl || null;

    // * Update database with embed URL
    updateVideoStatus(video.id, 'completed', {
      file_code: seekVideo.id,
      embed_url: embedUrl,
      download_link: downloadUrl,
      file_size: seekVideo.size || video.file_size
    });

    addLog(video.id, 'EMBED_UPDATED', `SeekStreaming embed URL retrieved: ${embedUrl}`);

    return true;

  } catch (error) {
    if (!quietMode) {
      console.error(`❌ Error refreshing embed for video ${video.id}:`, error.message);
    }
    return false;
  }
}

/**
 * Background job to refresh embed URLs (chill mode with summary logging)
 */
async function checkAndRefreshEmbeds() {
  try {
    const allVideos = getAllVideos();

    // * Filter completed videos from last 24 hours without embed URLs
    const now = new Date();
    const cutoff = new Date(now - MAX_AGE_HOURS * 60 * 60 * 1000);

    const recentCompleted = allVideos.filter(v => {
      if (v.status !== 'completed') return false;
      if (v.embed_url && v.file_code) return false; // * Already has embed URL
      if (!v.completed_at) return false;

      const completedDate = new Date(v.completed_at);
      return completedDate > cutoff;
    });

    if (recentCompleted.length === 0) {
      // Only log this every 10 minutes to reduce noise
      if (Math.floor(Date.now() / 600000) % 10 === 0) {
        console.log('🔄 Embed check: No recent completed videos needing embed URLs');
      }
      return;
    }

    // * Fetch SeekStreaming videos once
    const seekVideos = await getSeekStreamingVideos();

    if (seekVideos.length === 0) {
      // Only log API issues every 5 minutes
      if (Math.floor(Date.now() / 300000) % 5 === 0) {
        console.log('⚠️  Embed check: Could not fetch SeekStreaming videos (API issue or no videos)');
      }
      return;
    }

    let updated = 0;
    let notFound = 0;

    for (const video of recentCompleted) {
      const result = await refreshVideoEmbed(video, seekVideos, true);
      if (result) {
        updated++;
      } else {
        notFound++;
      }

      // * Small delay between updates
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    // Only log summary when there are changes, or every 5 minutes
    if (updated > 0 || Math.floor(Date.now() / 300000) % 5 === 0) {
      console.log(`🔄 Embed check summary: ${updated} updated, ${notFound} waiting, ${recentCompleted.length} total checked`);
    }

  } catch (error) {
    // Only log errors every 5 minutes to reduce noise
    if (Math.floor(Date.now() / 300000) % 5 === 0) {
      console.error('❌ Embed check error:', error.message);
    }
  }
}

/**
 * Start the background refresh service
 */
export function startEmbedRefreshService() {
  console.log(`🔄 Starting SeekStreaming embed refresh service (chill mode - checks every ${CHECK_INTERVAL / 60000} minute with summary logging)`);

  // * Run immediately on start
  setTimeout(() => {
    console.log('🔄 Embed refresh: Running first check...');
    checkAndRefreshEmbeds();
  }, 30000); // * Wait 30 seconds after startup

  // * Then run periodically
  setInterval(() => {
    checkAndRefreshEmbeds();
  }, CHECK_INTERVAL);

  console.log('✅ SeekStreaming embed refresh service started (chill mode)');
}

export default {
  startEmbedRefreshService,
  refreshVideoEmbed
};

