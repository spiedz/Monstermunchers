/**
 * Optimized FTP Uploader for SeekStreaming
 * Enhanced version with better error handling, retry logic, and connection management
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

// * Enhanced configuration
const CONFIG = {
  MAX_RETRIES: 3,
  RETRY_DELAY: 5000, // 5 seconds
  CONNECTION_TIMEOUT: 30000, // 30 seconds
  UPLOAD_TIMEOUT: 3600000, // 1 hour
  CHUNK_SIZE: 1024 * 1024, // 1MB for progress tracking
  PROGRESS_UPDATE_INTERVAL: 5000 // Update progress every 5 seconds
};

/**
 * Get fresh FTP credentials from SeekStreaming with retry logic
 * @returns {Promise<Object>} - { host, user, password }
 */
async function getFTPCredentials(retryCount = 0) {
  try {
    console.log(`🔌 Fetching fresh FTP credentials from SeekStreaming... (attempt ${retryCount + 1})`);

    const response = await axios.get(`${API_BASE_URL}/video/upload/ftp`, {
      headers: {
        'api-token': API_KEY
      },
      timeout: CONFIG.CONNECTION_TIMEOUT
    });

    if (response.data && response.data.ftpUrl && response.data.ftpPassword) {
      const ftpUrl = new URL(response.data.ftpUrl);
      console.log('✅ FTP credentials obtained successfully');
      return {
        host: ftpUrl.hostname,
        user: response.data.ftpUser,
        password: response.data.ftpPassword
      };
    }

    throw new Error('Invalid FTP credentials response');

  } catch (error) {
    console.error(`❌ Failed to get FTP credentials (attempt ${retryCount + 1}):`, 
      error.response?.data || error.message);
    
    if (retryCount < CONFIG.MAX_RETRIES - 1) {
      console.log(`⏳ Retrying in ${CONFIG.RETRY_DELAY / 1000} seconds...`);
      await new Promise(resolve => setTimeout(resolve, CONFIG.RETRY_DELAY));
      return getFTPCredentials(retryCount + 1);
    }
    
    throw error;
  }
}

/**
 * Enhanced FTP upload with better error handling and progress tracking
 * @param {number} videoId - Database video ID
 * @param {string} filePath - Path to video file
 * @param {string} title - Video title
 * @returns {Promise<Object>} - Upload result
 */
export async function uploadToSeekStreamingOptimized(videoId, filePath, title) {
  let client = null;
  let uploadStartTime = Date.now();
  
  try {
    console.log(`\n📤 ==== OPTIMIZED UPLOAD TO SEEKSTREAMING ==== (Video ${videoId}: ${title})`);
    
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
    
    addLog(videoId, 'UPLOAD_START', `Starting optimized upload of ${fileName} (${(fileSize / 1024 / 1024 / 1024).toFixed(2)} GB) to SeekStreaming`);
    
    // * Get fresh FTP credentials with retry
    const { host, user, password } = await getFTPCredentials();
    
    console.log(`🔌 Connecting to SeekStreaming FTP with enhanced settings...`);
    
    updateVideoStatus(videoId, 'uploading', {
      upload_progress: 0
    });
    
    // * Create FTP client with enhanced settings
    client = new ftp.Client(CONFIG.UPLOAD_TIMEOUT);
    client.ftp.verbose = false;
    
    // * Enhanced connection with retry logic
    await connectWithRetry(client, { host, user, password }, videoId);
    
    // * Enhanced progress tracking
    let lastProgressUpdate = Date.now();
    let lastBytesTransferred = 0;
    
    client.trackProgress(info => {
      const now = Date.now();
      const bytesTransferred = info.bytesOverall;
      const progress = bytesTransferred / fileSize;
      
      // * Update progress every 5 seconds or every 5%
      if (now - lastProgressUpdate >= CONFIG.PROGRESS_UPDATE_INTERVAL || 
          Math.floor(progress * 20) !== Math.floor(((bytesTransferred - CONFIG.CHUNK_SIZE) / fileSize) * 20)) {
        
        const mbTransferred = (bytesTransferred / 1024 / 1024).toFixed(2);
        const mbTotal = (fileSize / 1024 / 1024).toFixed(2);
        const transferRate = ((bytesTransferred - lastBytesTransferred) / (now - lastProgressUpdate)) * 1000 / 1024 / 1024; // MB/s
        
        console.log(`📤 FTP Upload: ${(progress * 100).toFixed(1)}% (${mbTransferred} / ${mbTotal} MB) @ ${transferRate.toFixed(1)} MB/s`);
        
        updateVideoStatus(videoId, 'uploading', {
          upload_progress: progress
        });
        
        lastProgressUpdate = now;
        lastBytesTransferred = bytesTransferred;
      }
    });
    
    // * Check for existing file and resume capability
    let remoteFileSize = 0;
    let startByte = 0;
    
    try {
      remoteFileSize = await client.size(fileName);
      if (remoteFileSize > 0 && remoteFileSize < fileSize) {
        startByte = remoteFileSize;
        console.log(`🔄 Resuming upload from byte ${startByte} (${(startByte / 1024 / 1024).toFixed(2)} MB)`);
        addLog(videoId, 'UPLOAD_RESUME', `Resuming upload from byte ${startByte}`);
      } else if (remoteFileSize === fileSize) {
        console.log('✅ File already exists and is complete');
        addLog(videoId, 'UPLOAD_COMPLETE', 'File already uploaded successfully');
        return {
          embedUrl: `https://seekstreaming.com/e/${fileName.replace(/\.[^/.]+$/, '')}`,
          fileCode: fileName.replace(/\.[^/.]+$/, ''),
          uploadUrl: `ftp://${host}/${fileName}`
        };
      }
    } catch (sizeError) {
      console.log('📝 Starting fresh upload (no existing file found)');
    }
    
    // * Upload file with enhanced error handling
    const fileStream = createReadStream(filePath, { start: startByte });
    
    console.log(`📤 Starting ${startByte > 0 ? 'resumed ' : ''}upload...`);
    await client.uploadFrom(fileStream, fileName);
    
    // * Verify upload completion
    const finalSize = await client.size(fileName);
    if (finalSize !== fileSize) {
      throw new Error(`Upload verification failed: expected ${fileSize} bytes, got ${finalSize}`);
    }
    
    const uploadTime = (Date.now() - uploadStartTime) / 1000;
    const avgSpeed = (fileSize / 1024 / 1024) / uploadTime; // MB/s
    
    console.log(`✅ Upload completed successfully in ${uploadTime.toFixed(1)}s (avg: ${avgSpeed.toFixed(1)} MB/s)`);
    
    // * Update final status
    updateVideoStatus(videoId, 'completed', {
      upload_progress: 1,
      embed_url: `https://seekstreaming.com/e/${fileName.replace(/\.[^/.]+$/, '')}`,
      file_code: fileName.replace(/\.[^/.]+$/, '')
    });
    
    addLog(videoId, 'UPLOAD_SUCCESS', `Upload completed successfully in ${uploadTime.toFixed(1)}s at ${avgSpeed.toFixed(1)} MB/s`);
    
    // * Cleanup and notify
    await cleanupCompletedVideo(videoId);
    await notifyUploadCompleted(videoId, title);
    
    const result = {
      embedUrl: `https://seekstreaming.com/e/${fileName.replace(/\.[^/.]+$/, '')}`,
      fileCode: fileName.replace(/\.[^/.]+$/, ''),
      uploadUrl: `ftp://${host}/${fileName}`,
      uploadTime: uploadTime,
      avgSpeed: avgSpeed
    };
    
    console.log(`✅ Upload result: ${result.embedUrl}`);
    return result;
    
  } catch (error) {
    console.error(`❌ Optimized upload failed for ${title}:`, error.message);
    
    updateVideoStatus(videoId, 'failed', {
      error_message: `Optimized upload failed: ${error.message}`
    });
    
    addLog(videoId, 'UPLOAD_ERROR', `Optimized upload failed: ${error.message}`);
    
    throw error;
  } finally {
    // * Always close FTP connection
    if (client) {
      try {
        client.close();
        console.log('🔌 FTP connection closed');
      } catch (closeError) {
        console.warn('⚠️  Warning: Error closing FTP connection:', closeError.message);
      }
    }
  }
}

/**
 * Enhanced FTP connection with retry logic
 * @param {Object} client - FTP client
 * @param {Object} credentials - { host, user, password }
 * @param {number} videoId - Video ID for logging
 */
async function connectWithRetry(client, credentials, videoId, retryCount = 0) {
  try {
    await client.access({
      host: credentials.host,
      user: credentials.user,
      password: credentials.password,
      secure: false,
      passive: true, // * Force passive mode for better routing
      timeout: CONFIG.CONNECTION_TIMEOUT
    });
    
    // * Enable TCP optimizations for faster transfers
    if (client.ftp.socket) {
      client.ftp.socket.setKeepAlive(true);
      client.ftp.socket.setNoDelay(true);
    }
    
    console.log('✅ Enhanced FTP connection established to SeekStreaming');
    addLog(videoId, 'FTP_CONNECT_SUCCESS', 'Enhanced FTP connection established');
    
  } catch (error) {
    console.error(`❌ FTP connection failed (attempt ${retryCount + 1}):`, error.message);
    
    if (retryCount < CONFIG.MAX_RETRIES - 1) {
      console.log(`⏳ Retrying FTP connection in ${CONFIG.RETRY_DELAY / 1000} seconds...`);
      await new Promise(resolve => setTimeout(resolve, CONFIG.RETRY_DELAY));
      return connectWithRetry(client, credentials, videoId, retryCount + 1);
    }
    
    addLog(videoId, 'FTP_CONNECT_ERROR', `FTP connection failed after ${CONFIG.MAX_RETRIES} attempts: ${error.message}`);
    throw new Error(`FTP connection failed after ${CONFIG.MAX_RETRIES} attempts: ${error.message}`);
  }
}

export default {
  uploadToSeekStreamingOptimized
};




