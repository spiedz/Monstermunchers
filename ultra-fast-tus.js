/**
 * ULTRA FAST TUS Uploader for SeekStreaming
 * Maximum speed optimization with aggressive parallelization
 */

import axios from 'axios';
import { statSync, readFileSync } from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const API_BASE_URL = 'https://seekstreaming.com/api/v1';
const API_KEY = process.env.SEEKSTREAMING_API_KEY;

// * ULTRA OPTIMIZED Configuration for MAXIMUM SPEED
const CHUNK_SIZE = 314572800; // 300MB chunks (6x minimum for maximum throughput)
const MAX_FILE_SIZE = 20 * 1024 * 1024 * 1024; // 20GB max
const TUS_VERSION = '1.0.0';
const MAX_CONCURRENT_CHUNKS = 8; // 8 parallel chunks for maximum bandwidth utilization
const CONNECTION_TIMEOUT = 300000; // 5 minute timeout per chunk

async function uploadToSeekStreamingUltraFast(videoId, filePath, title) {
  console.log(`🚀 ULTRA FAST TUS Upload: ${title}`);
  console.log(`📊 Configuration:`);
  console.log(`   Chunk Size: ${(CHUNK_SIZE / 1024 / 1024).toFixed(0)}MB`);
  console.log(`   Parallel Chunks: ${MAX_CONCURRENT_CHUNKS}`);
  console.log(`   Expected Speed: 100-200+ MB/s`);

  try {
    // * Get TUS credentials
    const { tusUrl, accessToken } = await getTUSUploadCredentials();
    
    // * Get file stats
    const stats = statSync(filePath);
    const fileSize = stats.size;
    const fileName = path.basename(filePath);
    
    console.log(`📁 File: ${fileName} (${(fileSize / 1024 / 1024 / 1024).toFixed(2)}GB)`);
    
    // * Create TUS upload session
    const uploadUrl = await createTUSSession(tusUrl, accessToken, fileName, fileSize);
    
    // * Read entire file into memory for maximum speed
    console.log('💾 Loading file into memory for ultra-fast uploads...');
    const fileBuffer = readFileSync(filePath);
    
    // * Calculate chunks and upload in parallel
    const totalChunks = Math.ceil(fileBuffer.length / CHUNK_SIZE);
    console.log(`🚀 Uploading ${totalChunks} chunks of ${(CHUNK_SIZE / 1024 / 1024).toFixed(0)}MB each in parallel`);
    
    const uploadPromises = [];
    let completedChunks = 0;
    const startTime = Date.now();
    
    // * Create all chunk upload promises
    for (let i = 0; i < totalChunks; i++) {
      const chunkOffset = i * CHUNK_SIZE;
      const chunkEnd = Math.min(chunkOffset + CHUNK_SIZE, fileBuffer.length);
      const chunk = fileBuffer.slice(chunkOffset, chunkEnd);
      
      const uploadPromise = uploadChunkWithRetry(uploadUrl, chunk, chunkOffset, fileSize, i + 1, totalChunks)
        .then(() => {
          completedChunks++;
          const progress = (completedChunks / totalChunks) * 100;
          const elapsed = (Date.now() - startTime) / 1000;
          const speed = (chunkOffset / 1024 / 1024) / elapsed;
          console.log(`✅ Chunk ${completedChunks}/${totalChunks} (${progress.toFixed(1)}%) - ${speed.toFixed(1)} MB/s`);
        });
      
      uploadPromises.push(uploadPromise);
      
      // * Limit concurrent uploads to prevent overwhelming the server
      if (uploadPromises.length >= MAX_CONCURRENT_CHUNKS) {
        await Promise.all(uploadPromises.splice(0, MAX_CONCURRENT_CHUNKS));
      }
    }
    
    // * Wait for all remaining uploads
    await Promise.all(uploadPromises);
    
    const totalTime = (Date.now() - startTime) / 1000;
    const avgSpeed = (fileSize / 1024 / 1024) / totalTime;
    
    console.log(`🎉 Upload completed in ${totalTime.toFixed(1)}s`);
    console.log(`🚀 Average speed: ${avgSpeed.toFixed(1)} MB/s`);
    
    return { success: true, uploadUrl, speed: avgSpeed };
    
  } catch (error) {
    console.error(`❌ Ultra-fast TUS upload failed: ${error.message}`);
    throw error;
  }
}

async function getTUSUploadCredentials() {
  const response = await axios.get(`${API_BASE_URL}/video/upload`, {
    headers: { 'api-token': API_KEY },
    timeout: 30000
  });
  
  if (response.status === 200 && response.data) {
    return {
      tusUrl: response.data.tusUrl,
      accessToken: response.data.accessToken
    };
  }
  
  throw new Error(`Failed to get credentials: ${response.status}`);
}

async function createTUSSession(tusUrl, accessToken, fileName, fileSize) {
  const metadata = [
    `filename ${Buffer.from(fileName).toString('base64')}`,
    `filetype ${Buffer.from('video/mp4').toString('base64')}`,
    `accessToken ${Buffer.from(accessToken).toString('base64')}`
  ].join(',');
  
  const response = await axios.post(tusUrl, null, {
    headers: {
      'Tus-Resumable': TUS_VERSION,
      'Upload-Length': fileSize.toString(),
      'Upload-Metadata': metadata
    },
    timeout: 30000
  });
  
  if (response.status === 201 && response.headers.location) {
    return response.headers.location;
  }
  
  throw new Error(`Failed to create TUS session: ${response.status}`);
}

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
        timeout: CONNECTION_TIMEOUT,
        maxContentLength: Infinity,
        maxBodyLength: Infinity
      });
      
      if (response.status === 204) {
        return;
      }
      
      throw new Error(`Unexpected response: ${response.status}`);
      
    } catch (error) {
      retryCount++;
      if (retryCount >= maxRetries) {
        throw error;
      }
      
      const delay = Math.pow(2, retryCount) * 1000;
      console.log(`⚠️ Chunk ${chunkNumber} failed, retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

export { uploadToSeekStreamingUltraFast };




