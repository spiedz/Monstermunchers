/**
 * SeekStreaming Uploader Module
 * Handles uploading videos to SeekStreaming via API
 */

import axios from 'axios';
import { statSync, createReadStream } from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import ftp from 'basic-ftp';
import { updateVideoStatus, addLog, getVideo } from './database.js';
import { cleanupCompletedVideo } from './cleanupService.js';
import { notifyUploadCompleted } from './notificationService.js';
import { validateFileMatch, logValidation } from './fileValidator.js';

dotenv.config();

const API_BASE_URL = 'https://seekstreaming.com/api/v1';
const API_KEY = process.env.SEEKSTREAMING_API_KEY;
const AUTO_DELETE = process.env.AUTO_DELETE_AFTER_UPLOAD !== 'false';

/**
 * Get fresh FTP credentials from SeekStreaming
 * Returns FTP endpoint, user, and password (valid for 2 hours)
 */
async function getFTPCredentials() {
  try {
    console.log('🔌 Fetching fresh FTP credentials from SeekStreaming...');
    
    const response = await axios.get(`${API_BASE_URL}/video/upload/ftp`, {
      headers: {
        'api-token': API_KEY
      }
    });
    
    if (response.data && response.data.ftpUrl && response.data.ftpPassword) {
      // * Parse FTP URL to get host
      const ftpHost = response.data.ftpUrl.replace('ftp://', '');
      console.log(`✅ Got fresh FTP credentials. Host: ${ftpHost}`);
      return {
        host: ftpHost,
        user: response.data.ftpUser || 'accessToken',
        password: response.data.ftpPassword
      };
    }
    
    throw new Error('Invalid response from SeekStreaming FTP API');
  } catch (error) {
    console.error('❌ Failed to get FTP credentials:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Upload video to SeekStreaming
 * @param {number} videoId - Database video ID
 * @param {string} filePath - Path to video file
 * @param {string} title - Video title
 * @returns {Promise<Object>} - Upload result
 */
export async function uploadToSeekStreaming(videoId, filePath, title) {
  try {
    console.log(`\n📤 ==== UPLOADING TO SEEKSTREAMING ==== (Video ${videoId}: ${title})`);
    
    if (!API_KEY) {
      throw new Error('SeekStreaming API key not configured');
    }
    
    // * Get file info
    const stats = statSync(filePath);
    const fileSize = stats.size;
    const fileName = path.basename(filePath);
    
    console.log(`   File: ${fileName}`);
    console.log(`   Size: ${(fileSize / 1024 / 1024 / 1024).toFixed(2)} GB`);
    
    // * Validate file matches expected video
    const video = getVideo(videoId);
    const validation = validateFileMatch(filePath, title, video.torrent_hash || '');
    logValidation(videoId, title, filePath, validation);
    
    if (!validation.valid) {
      console.log(`⚠️  WARNING: File name doesn't match title well (${(validation.confidence * 100).toFixed(0)}% match)`);
      console.log(`   Expected: ${title}`);
      console.log(`   Got: ${fileName}`);
      console.log(`   Proceeding anyway, but this may be the wrong file!`);
      addLog(videoId, 'VALIDATION_WARNING', `File validation low confidence: ${validation.reason}`);
    }
    
    addLog(videoId, 'UPLOAD_START', `Uploading ${fileName} (${(fileSize / 1024 / 1024 / 1024).toFixed(2)} GB) to SeekStreaming`);
    
    // * Get fresh FTP credentials
    const { host, user, password } = await getFTPCredentials();
    
    console.log(`🔌 Connecting to SeekStreaming FTP...`);
    
    updateVideoStatus(videoId, 'uploading', {
      upload_progress: 0
    });
    
    // * Connect to FTP server
    const client = new ftp.Client();
    client.ftp.verbose = false;
    
    try {
      await client.access({
        host,
        user,
        password,
        secure: false,
        passive: true  // * 🚀 OPTIMIZATION: Force passive mode for better routing
      });
      
      // * 🚀 OPTIMIZATION: Enable TCP optimizations for faster transfers
      if (client.ftp.socket) {
        client.ftp.socket.setKeepAlive(true);
        client.ftp.socket.setNoDelay(true);
      }
      
      console.log('✅ FTP connection established to SeekStreaming (optimized mode)');
      
      // * Upload file with progress tracking
      // * 🚀 OPTIMIZATION: Update every 5% instead of 1% (less overhead)
      client.trackProgress(info => {
        const progress = info.bytesOverall / fileSize;
        
        // * Update progress every 5% instead of 1% for better performance
        if (Math.floor(progress * 20) !== Math.floor((progress - 0.05) * 20)) {
          const mbTransferred = (info.bytesOverall / 1024 / 1024).toFixed(2);
          const mbTotal = (fileSize / 1024 / 1024).toFixed(2);
          console.log(`📤 VPS → SEEKSTREAMING: ${(progress * 100).toFixed(0)}% (${mbTransferred} / ${mbTotal} MB)`);
          updateVideoStatus(videoId, 'uploading', {
            upload_progress: progress
          });
        }
      });
      
      // * Check if file already exists (resume capability)
      let remoteFileSize = 0;
      let startByte = 0;
      
      // * Get current video status to check if fresh upload was requested
      const currentVideo = getVideo(videoId);
      const requestedFreshUpload = currentVideo.upload_progress === 0;
      
      try {
        remoteFileSize = await client.size(fileName);
        
        // * If user requested fresh upload (upload_progress = 0), delete partial file
        if (requestedFreshUpload && remoteFileSize > 0) {
          console.log('🗑️  Fresh upload requested - deleting partial file on server...');
          await client.remove(fileName);
          console.log('✅ Partial file deleted, starting fresh upload from 0%');
          remoteFileSize = 0;
          startByte = 0;
          addLog(videoId, 'UPLOAD_FRESH', 'Deleted partial file and starting fresh upload from 0%');
        } else if (remoteFileSize > 0 && remoteFileSize < fileSize) {
          console.log(`🔄 Found partial upload: ${(remoteFileSize / 1024 / 1024).toFixed(2)} MB of ${(fileSize / 1024 / 1024).toFixed(2)} MB`);
          console.log(`⚡ Resuming from ${(remoteFileSize / fileSize * 100).toFixed(2)}%`);
          startByte = remoteFileSize;
          
          // * Update database with resume progress
          updateVideoStatus(videoId, 'uploading', {
            upload_progress: remoteFileSize / fileSize
          });
          
          addLog(videoId, 'UPLOAD_RESUME', `Resuming upload from ${(remoteFileSize / 1024 / 1024).toFixed(2)} MB`);
        } else if (remoteFileSize === fileSize) {
          console.log('✅ File already fully uploaded!');
          addLog(videoId, 'UPLOAD_SKIP', 'File already exists on server, skipping upload');
        } else if (remoteFileSize > fileSize) {
          // * Remote file is larger? Delete and re-upload
          console.log('⚠️  Remote file is larger than local, deleting and re-uploading...');
          await client.remove(fileName);
          remoteFileSize = 0;
          startByte = 0;
        }
      } catch (error) {
        // * File doesn't exist, normal upload
        console.log('📤 Starting fresh upload (file not found on server)');
      }
      
      if (remoteFileSize < fileSize) {
        console.log(`📤 Uploading ${fileName}${startByte > 0 ? ` (resuming from byte ${startByte})` : ''}...`);
        
        // * Use appendFrom for resume or uploadFrom for fresh upload
        if (startByte > 0) {
          // ! RESUME UPLOAD
          await client.appendFrom(filePath, fileName, { startAt: startByte });
        } else {
          // ! FRESH UPLOAD
          await client.uploadFrom(filePath, fileName);
        }
      }
      
      client.trackProgress();
      console.log('✅ FTP upload complete!');
      
    } finally {
      client.close();
    }
    
    // * Get video info from SeekStreaming API to get the video code
    console.log('🔍 Fetching video info from SeekStreaming...');
    
    // * Retry logic: SeekStreaming needs time to process the uploaded file
    let videoCode = null;
    const maxRetries = 12; // ! Try for up to 2 minutes
    const retryDelay = 10000; // ! 10 seconds between attempts
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`🔍 Checking SeekStreaming (attempt ${attempt}/${maxRetries})...`);
      
      try {
        const listResponse = await axios.get(`${API_BASE_URL}/video/manage`, {
          headers: {
            'api-token': API_KEY
          },
          params: {
            perPage: 20, // ! Check more videos
            sort: 'created_at',
            order: 'desc'
          }
        });
        
        if (listResponse.data && listResponse.data.data && Array.isArray(listResponse.data.data)) {
          // * Find video by filename OR title (we rename the video after upload)
          const matchingVideo = listResponse.data.data.find(v => {
            const videoName = v.name || '';
            const baseFileName = fileName.replace(/\.[^/.]+$/, '');
            return videoName === fileName || 
                   videoName.includes(baseFileName) ||
                   videoName === baseFileName ||
                   videoName === title || // ! Also check by clean title
                   videoName.toLowerCase().includes(title.toLowerCase()); // ! Case-insensitive title match
          });
          
          if (matchingVideo) {
            videoCode = matchingVideo.id;
            console.log(`✅ Found video on SeekStreaming: ${videoCode}`);
            console.log(`   Video name: ${matchingVideo.name}`);
            break; // ! Success - exit retry loop
          }
        }
        
        // * Not found yet
        if (attempt < maxRetries) {
          console.log(`⏳ Video not found yet, waiting ${retryDelay/1000}s before retry...`);
          await new Promise(resolve => setTimeout(resolve, retryDelay));
        }
        
      } catch (error) {
        console.error(`⚠️  Error checking SeekStreaming:`, error.message);
        if (attempt === maxRetries) {
          throw error;
        }
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      }
    }
    
    // ! If we still don't have a video code after all retries, this is a FAILURE
    if (!videoCode) {
      throw new Error(`Video upload failed: File uploaded to FTP but never appeared on SeekStreaming after ${maxRetries * retryDelay / 1000} seconds. SeekStreaming may have rejected the file.`);
    }
    
    // * Rename video on SeekStreaming to use clean title (not torrent filename)
    try {
      console.log(`✏️ Renaming video to: ${title}`);
      await axios.patch(`${API_BASE_URL}/video/manage/${videoCode}`, {
        name: title
      }, {
        headers: {
          'api-token': API_KEY,
          'Content-Type': 'application/json'
        }
      });
      console.log(`✅ Video renamed to: ${title}`);
      addLog(videoId, 'RENAME', `Renamed video on SeekStreaming to: ${title}`);
    } catch (renameError) {
      console.error(`⚠️ Could not rename video:`, renameError.response?.data || renameError.message);
      // * Non-fatal error - continue with upload completion
    }
    
    const embedUrl = `https://monstermunchers.embedseek.xyz/#${videoCode}`;
    const streamUrl = `https://seekstreaming.com/f/${videoCode}`;
    const seekStreamingEmbedUrl = `https://seekstreaming.com/v/${videoCode}`;
    
    // * Update database with completed status
    updateVideoStatus(videoId, 'completed', {
      upload_progress: 1.0,
      filemoon_id: videoCode,
      filemoon_embed_url: embedUrl,  // ! Use monstermunchers.embedseek.xyz format
      filemoon_stream_url: streamUrl,
      file_code: videoCode,  // ! New column for public API
      embed_url: embedUrl,  // ! Use monstermunchers.embedseek.xyz format (not seekstreaming.com/v)
      completed_at: new Date().toISOString()
    });
    
    addLog(videoId, 'COMPLETED', `Upload successful! Embed URL: ${embedUrl}`);
    
    // * Get full video object for notifications
    const completedVideo = getVideo(videoId);
    
    // * Send notification
    if (completedVideo) {
      notifyUploadCompleted(completedVideo);
    }
    
    // * Delete local files if configured
    if (AUTO_DELETE && completedVideo) {
      cleanupCompletedVideo(completedVideo);
    }
    
    return {
      videoCode,
      embedUrl,
      streamUrl,
      fileName,
      fileSize
    };
    
  } catch (error) {
    console.error(`❌ SeekStreaming upload failed for video ${videoId}:`, error.message);
    
    updateVideoStatus(videoId, 'failed', {
      error_message: `SeekStreaming upload failed: ${error.message}`
    });
    
    addLog(videoId, 'ERROR', `Upload failed: ${error.message}`);
    
    throw error;
  }
}

/**
 * Get video info from SeekStreaming
 */
export async function getSeekStreamingVideoInfo(videoId) {
  try {
    const response = await axios.get(`${API_BASE_URL}/video/manage/${videoId}`, {
      headers: {
        'api-token': API_KEY
      }
    });
    
    return response.data;
  } catch (error) {
    console.error(`❌ Failed to get video info for ${videoId}:`, error.message);
    return null;
  }
}

/**
 * List all videos on SeekStreaming
 */
export async function listSeekStreamingVideos() {
  try {
    const response = await axios.get(`${API_BASE_URL}/video/manage`, {
      headers: {
        'api-token': API_KEY
      }
    });
    
    return response.data;
  } catch (error) {
    console.error('❌ Failed to list videos:', error.message);
    return [];
  }
}

export default {
  uploadToSeekStreaming,
  getSeekStreamingVideoInfo,
  listSeekStreamingVideos
};

