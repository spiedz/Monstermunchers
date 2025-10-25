/**
 * TUS Protocol Uploader for SeekStreaming
 * Handles uploading videos using TUS protocol with resume capability
 */

import axios from 'axios';
import { statSync, createReadStream } from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { updateVideoStatus, addLog, getVideo } from './database.js';
import { cleanupCompletedVideo } from './cleanupService.js';
import { notifyUploadCompleted } from './notificationService.js';
import { validateFileMatch, logValidation } from './fileValidator.js';

dotenv.config();

const API_BASE_URL = 'https://seekstreaming.com/api/v1';
const API_KEY = process.env.SEEKSTREAMING_API_KEY;

// * TUS Configuration - ULTRA OPTIMIZED FOR MAXIMUM SPEED
const CHUNK_SIZE = 209715200; // 200MB chunks for maximum speed (4x the minimum)
const MAX_FILE_SIZE = 20 * 1024 * 1024 * 1024; // 20GB max
const TUS_VERSION = '1.0.0'; // TUS protocol version
const MAX_CONCURRENT_CHUNKS = 5; // Upload 5 chunks in parallel for maximum throughput

/**
 * Get upload URL and access token from SeekStreaming TUS API
 * @returns {Promise<Object>} - { tusUrl, accessToken }
 */
async function getTUSUploadCredentials() {
  try {
    console.log('🔑 Getting TUS upload credentials...');
    
    const response = await axios.get(`${API_BASE_URL}/video/upload`, {
      headers: {
        'api-token': API_KEY,
        'Content-Type': 'application/json'
      },
      timeout: 30000
    });
    
    if (response.status === 200 && response.data) {
      console.log('✅ TUS credentials obtained');
      return {
        tusUrl: response.data.tusUrl,
        accessToken: response.data.accessToken
      };
    }
    
    throw new Error(`Unexpected response: ${response.status}`);
    
  } catch (error) {
    console.error('❌ Failed to get TUS upload credentials:', 
      error.response?.data || error.message);
    throw error;
  }
}

/**
 * Upload video using TUS protocol
 * @param {number} videoId - Database video ID
 * @param {string} filePath - Path to video file
 * @param {string} title - Video title
 * @returns {Promise<Object>} - Upload result
 */
export async function uploadToSeekStreamingTUS(videoId, filePath, title) {
  try {
    console.log(`\n📤 ==== UPLOADING TO SEEKSTREAMING (TUS) ==== (Video ${videoId}: ${title})`);
    
    if (!API_KEY) {
      throw new Error('SeekStreaming API key not configured');
    }
    
    // * Get file info
    const stats = statSync(filePath);
    const fileSize = stats.size;
    const fileName = path.basename(filePath);
    
    console.log(`   File: ${fileName}`);
    console.log(`   Size: ${(fileSize / 1024 / 1024 / 1024).toFixed(2)} GB`);
    console.log(`   Chunk Size: ${(CHUNK_SIZE / 1024 / 1024).toFixed(1)} MB`);
    
    // * Validate file size
    if (fileSize > MAX_FILE_SIZE) {
      throw new Error(`File too large: ${(fileSize / 1024 / 1024 / 1024).toFixed(2)}GB (max: 20GB)`);
    }
    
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
    
    addLog(videoId, 'UPLOAD_START', `Uploading ${fileName} (${(fileSize / 1024 / 1024 / 1024).toFixed(2)} GB) to SeekStreaming via TUS`);
    
    // * Get TUS credentials
    const { tusUrl, accessToken } = await getTUSUploadCredentials();
    
    updateVideoStatus(videoId, 'uploading', {
      upload_progress: 0
    });
    
    // * Create TUS upload
    const uploadResult = await performTUSUpload(
      videoId,
      filePath,
      fileName,
      fileSize,
      tusUrl,
      accessToken
    );
    
    // * Update final status
    updateVideoStatus(videoId, 'completed', {
      upload_progress: 1,
      embed_url: uploadResult.embedUrl,
      file_code: uploadResult.fileCode
    });
    
    addLog(videoId, 'UPLOAD_SUCCESS', `Upload completed successfully via TUS protocol`);
    
    // * Cleanup and notify
    await cleanupCompletedVideo(videoId);
    await notifyUploadCompleted(videoId, title);
    
    console.log(`✅ Upload completed: ${uploadResult.embedUrl}`);
    return uploadResult;
    
  } catch (error) {
    console.error(`❌ TUS Upload failed for ${title}:`, error.message);
    
    updateVideoStatus(videoId, 'failed', {
      error_message: `TUS upload failed: ${error.message}`
    });
    
    addLog(videoId, 'UPLOAD_ERROR', `TUS upload failed: ${error.message}`);
    
    throw error;
  }
}

/**
 * Perform the actual TUS upload with resume capability
 * @param {number} videoId - Database video ID
 * @param {string} filePath - Path to video file
 * @param {string} fileName - File name
 * @param {number} fileSize - File size in bytes
 * @param {string} tusUrl - TUS server URL
 * @param {string} accessToken - Access token
 * @returns {Promise<Object>} - Upload result
 */
async function performTUSUpload(videoId, filePath, fileName, fileSize, tusUrl, accessToken) {
  let uploadOffset = 0;
  let uploadUrl = null;
  
  try {
    // * Create TUS upload session
    console.log('🔗 Creating TUS upload session...');
    
    // * Create metadata string in TUS format: "key1 value1,key2 value2"
    // * Order matters! filename and filetype first, then accessToken
    const metadata = [
      `filename ${Buffer.from(fileName).toString('base64')}`,
      `filetype ${Buffer.from('video/mp4').toString('base64')}`,
      `accessToken ${Buffer.from(accessToken).toString('base64')}`
      // folderId is optional, skip for now
    ].join(',');
    
    console.log(`📋 TUS Metadata: ${metadata}`);
    
    const createResponse = await axios.post(tusUrl, null, {
      headers: {
        'Tus-Resumable': TUS_VERSION,
        'Upload-Length': fileSize.toString(),
        'Upload-Metadata': metadata
      },
      timeout: 30000
    });
    
    if (createResponse.status === 201 && createResponse.headers.location) {
      uploadUrl = createResponse.headers.location;
      console.log(`✅ TUS upload session created: ${uploadUrl}`);
    } else {
      throw new Error(`Failed to create TUS upload session: ${createResponse.status}`);
    }
    
    // * Check if we can resume an existing upload
    try {
      const headResponse = await axios.head(uploadUrl, {
        headers: {
          'Tus-Resumable': TUS_VERSION
        },
        timeout: 10000
      });
      
      if (headResponse.status === 200 && headResponse.headers['upload-offset']) {
        uploadOffset = parseInt(headResponse.headers['upload-offset']);
        console.log(`🔄 Resuming upload from offset: ${uploadOffset} bytes`);
      }
    } catch (resumeError) {
      console.log('📝 Starting fresh upload (no resume point found)');
    }
    
    // * Optimized parallel chunk upload implementation
    console.log(`📤 Starting optimized parallel upload from byte ${uploadOffset}...`);
    
    // * Read entire file into memory for parallel processing (more efficient for large files)
    const fileBuffer = await new Promise((resolve, reject) => {
      const chunks = [];
      const stream = createReadStream(filePath, { start: uploadOffset });
      
      stream.on('data', chunk => chunks.push(chunk));
      stream.on('error', reject);
      stream.on('end', () => resolve(Buffer.concat(chunks)));
    });
    
    const totalChunks = Math.ceil(fileBuffer.length / CHUNK_SIZE);
    console.log(`📊 Uploading ${totalChunks} chunks of ${(CHUNK_SIZE / 1024 / 1024).toFixed(0)}MB each in parallel`);
    
    // * Upload chunks in parallel batches
    const uploadPromises = [];
    let completedChunks = 0;
    
    for (let i = 0; i < totalChunks; i++) {
      const chunkStart = i * CHUNK_SIZE;
      const chunkEnd = Math.min(chunkStart + CHUNK_SIZE, fileBuffer.length);
      const chunk = fileBuffer.slice(chunkStart, chunkEnd);
      const chunkOffset = uploadOffset + chunkStart;
      
      // * Create upload promise for this chunk
      const uploadPromise = uploadChunkWithRetry(uploadUrl, chunk, chunkOffset, fileSize, i + 1, totalChunks)
        .then(() => {
          completedChunks++;
          const progress = (completedChunks / totalChunks);
          const mbUploaded = ((uploadOffset + chunkEnd) / 1024 / 1024).toFixed(2);
          const mbTotal = (fileSize / 1024 / 1024).toFixed(2);
          
          console.log(`📤 TUS Upload: ${(progress * 100).toFixed(1)}% (${mbUploaded} / ${mbTotal} MB) - Chunk ${completedChunks}/${totalChunks}`);
          
          updateVideoStatus(videoId, 'uploading', {
            upload_progress: progress
          });
        });
      
      uploadPromises.push(uploadPromise);
      
      // * Limit concurrent uploads
      if (uploadPromises.length >= MAX_CONCURRENT_CHUNKS) {
        await Promise.all(uploadPromises.splice(0, MAX_CONCURRENT_CHUNKS));
      }
    }
    
    // * Wait for all remaining uploads to complete
    await Promise.all(uploadPromises);
    
    console.log(`✅ All ${totalChunks} chunks uploaded successfully`);
    
    // * Verify upload completion
    const finalHeadResponse = await axios.head(uploadUrl, {
      headers: {
        'Tus-Resumable': TUS_VERSION
      },
      timeout: 10000
    });
    
    const finalOffset = parseInt(finalHeadResponse.headers['upload-offset'] || '0');
    
    if (finalOffset !== fileSize) {
      throw new Error(`Upload verification failed: expected ${fileSize} bytes, got ${finalOffset}`);
    }
    
    console.log('✅ TUS upload completed successfully');
    
    // * Get the final video URL (this might need to be adjusted based on SeekStreaming's response)
    // * For now, we'll construct a placeholder URL
    const fileCode = uploadUrl.split('/').pop(); // * Extract file code from upload URL
    
    return {
      embedUrl: `https://seekstreaming.com/e/${fileCode}`,
      fileCode: fileCode,
      uploadUrl: uploadUrl
    };
    
  } catch (error) {
    console.error('❌ TUS upload error:', error.message);
    throw error;
  }
}

/**
 * Upload a single chunk via TUS protocol with enhanced retry logic
 * @param {string} uploadUrl - TUS upload URL
 * @param {Buffer} chunk - Chunk data
 * @param {number} offset - Upload offset
 * @param {number} fileSize - Total file size
 * @param {number} chunkNumber - Chunk number for logging
 * @param {number} totalChunks - Total chunks for logging
 */
async function uploadChunkWithRetry(uploadUrl, chunk, offset, fileSize, chunkNumber, totalChunks) {
  const maxRetries = 3;
  let retryCount = 0;
  
  while (retryCount < maxRetries) {
    try {
      const response = await axios.patch(uploadUrl, chunk, {
        headers: {
          'Tus-Resumable': TUS_VERSION,
          'Content-Type': 'application/offset+octet-stream',
          'Upload-Offset': offset.toString()
        },
        timeout: 120000, // * 2 minute timeout per chunk
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      });
      
      if (response.status === 204) {
        return; // * Success
      } else {
        throw new Error(`Unexpected response: ${response.status}`);
      }
      
    } catch (error) {
      retryCount++;
      console.warn(`⚠️  Chunk ${chunkNumber}/${totalChunks} upload failed (attempt ${retryCount}/${maxRetries}):`, error.message);
      
      if (retryCount >= maxRetries) {
        throw new Error(`Failed to upload chunk ${chunkNumber} after ${maxRetries} attempts: ${error.message}`);
      }
      
      // * Wait before retry with exponential backoff
      await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
    }
  }
}

/**
 * Upload a single chunk via TUS protocol (legacy function)
 * @param {string} uploadUrl - TUS upload URL
 * @param {Buffer} chunk - Chunk data
 * @param {number} offset - Upload offset
 * @param {number} fileSize - Total file size
 */
async function uploadChunk(uploadUrl, chunk, offset, fileSize) {
  const maxRetries = 3;
  let retryCount = 0;
  
  while (retryCount < maxRetries) {
    try {
      const response = await axios.patch(uploadUrl, chunk, {
        headers: {
          'Tus-Resumable': TUS_VERSION,
          'Content-Type': 'application/offset+octet-stream',
          'Upload-Offset': offset.toString()
        },
        timeout: 60000, // * 60 second timeout per chunk
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      });
      
      if (response.status === 204) {
        return; // * Success
      } else {
        throw new Error(`Unexpected response: ${response.status}`);
      }
      
    } catch (error) {
      retryCount++;
      console.warn(`⚠️  Chunk upload failed (attempt ${retryCount}/${maxRetries}):`, error.message);
      
      if (retryCount >= maxRetries) {
        throw new Error(`Failed to upload chunk after ${maxRetries} attempts: ${error.message}`);
      }
      
      // * Wait before retry
      await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
    }
  }
}

export default {
  uploadToSeekStreamingTUS
};
