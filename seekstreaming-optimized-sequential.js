/**
 * SeekStreaming-Optimized Sequential TUS Uploader
 * Uses sequential uploads with optimized chunking for maximum speed
 */

import axios from 'axios';
import { statSync, createReadStream } from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const API_BASE_URL = 'https://seekstreaming.com/api/v1';
const API_KEY = process.env.SEEKSTREAMING_API_KEY;

// * SeekStreaming-Optimized Sequential Configuration
const CHUNK_SIZE = 52428800; // 50MB chunks (API compliant)
const MAX_FILE_SIZE = 20 * 1024 * 1024 * 1024; // 20GB max
const TUS_VERSION = '1.0.0';
const CONCURRENT_CHUNKS = 1; // Sequential uploads (server can't handle concurrent)
const CONNECTION_TIMEOUT = 300000; // 5 minute timeout per chunk
const CHUNK_OVERLAP = 1048576; // 1MB overlap for better streaming

async function uploadToSeekStreamingOptimized(videoId, filePath, title) {
  console.log(`🚀 SeekStreaming-Optimized Sequential TUS Upload: ${title}`);
  console.log(`📊 Configuration:`);
  console.log(`   Chunk Size: ${(CHUNK_SIZE / 1024 / 1024).toFixed(0)}MB (API compliant)`);
  console.log(`   Upload Method: Sequential (server-optimized)`);
  console.log(`   Memory Usage: ${(CHUNK_SIZE / 1024 / 1024).toFixed(0)}MB`);
  console.log(`   Expected Speed: 50-80 MB/s`);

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
    
    // * Optimized sequential upload with streaming
    console.log('💾 Using optimized sequential upload with streaming...');
    
    const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
    console.log(`🚀 Uploading ${totalChunks} chunks of ${(CHUNK_SIZE / 1024 / 1024).toFixed(0)}MB sequentially`);
    
    const fileStream = createReadStream(filePath, { 
      highWaterMark: CHUNK_SIZE,
      autoClose: false
    });
    
    let bytesUploaded = 0;
    let chunkBuffer = Buffer.alloc(0);
    let chunkNumber = 0;
    const startTime = Date.now();
    
    // * Process file sequentially for maximum server compatibility
    for await (const data of fileStream) {
      chunkBuffer = Buffer.concat([chunkBuffer, data]);
      
      // * Process complete chunks
      while (chunkBuffer.length >= CHUNK_SIZE) {
        const chunk = chunkBuffer.slice(0, CHUNK_SIZE);
        chunkBuffer = chunkBuffer.slice(CHUNK_SIZE);
        chunkNumber++;
        
        console.log(`📤 Uploading chunk ${chunkNumber}/${totalChunks}...`);
        
        // * Upload chunk with retry logic
        await uploadChunkWithRetry(uploadUrl, chunk, bytesUploaded, fileSize, chunkNumber, totalChunks);
        
        bytesUploaded += chunk.length;
        
        // * Progress reporting
        const progress = (bytesUploaded / fileSize) * 100;
        const elapsed = (Date.now() - startTime) / 1000;
        const speed = (bytesUploaded / 1024 / 1024) / elapsed;
        console.log(`✅ Chunk ${chunkNumber}/${totalChunks} completed (${progress.toFixed(1)}%) - ${speed.toFixed(1)} MB/s`);
        
        // * Small delay to prevent overwhelming the server
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
    
    // * Upload final partial chunk if any
    if (chunkBuffer.length > 0) {
      chunkNumber++;
      console.log(`📤 Uploading final chunk ${chunkNumber}/${totalChunks}...`);
      await uploadChunkWithRetry(uploadUrl, chunkBuffer, bytesUploaded, fileSize, chunkNumber, totalChunks);
      bytesUploaded += chunkBuffer.length;
    }
    
    const totalTime = (Date.now() - startTime) / 1000;
    const avgSpeed = (fileSize / 1024 / 1024) / totalTime;
    
    console.log(`🎉 Upload completed in ${totalTime.toFixed(1)}s`);
    console.log(`🚀 Average speed: ${avgSpeed.toFixed(1)} MB/s`);
    
    return { success: true, uploadUrl, speed: avgSpeed };
    
  } catch (error) {
    console.error(`❌ SeekStreaming-optimized TUS upload failed: ${error.message}`);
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
  const maxRetries = 5; // More retries for sequential uploads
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

export { uploadToSeekStreamingOptimized };




