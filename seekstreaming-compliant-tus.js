/**
 * SeekStreaming-Compliant TUS Uploader
 * Uses chunk sizes that respect SeekStreaming's server limits
 */

import axios from 'axios';
import { statSync, createReadStream } from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const API_BASE_URL = 'https://seekstreaming.com/api/v1';
const API_KEY = process.env.SEEKSTREAMING_API_KEY;

// * SeekStreaming-Compliant Configuration
const CHUNK_SIZE = 52428800; // 50MB chunks (exactly as specified in API docs)
const MAX_FILE_SIZE = 20 * 1024 * 1024 * 1024; // 20GB max
const TUS_VERSION = '1.0.0';
const MAX_CONCURRENT_CHUNKS = 3; // 3 parallel chunks (150MB max in memory)
const CONNECTION_TIMEOUT = 300000; // 5 minute timeout per chunk

async function uploadToSeekStreamingCompliant(videoId, filePath, title) {
  console.log(`🚀 SeekStreaming-Compliant TUS Upload: ${title}`);
  console.log(`📊 Configuration:`);
  console.log(`   Chunk Size: ${(CHUNK_SIZE / 1024 / 1024).toFixed(0)}MB (API compliant)`);
  console.log(`   Parallel Chunks: ${MAX_CONCURRENT_CHUNKS}`);
  console.log(`   Max Memory Usage: ${(CHUNK_SIZE * MAX_CONCURRENT_CHUNKS / 1024 / 1024).toFixed(0)}MB`);
  console.log(`   Expected Speed: 50-100 MB/s`);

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
    
    // * Stream-based upload with API-compliant chunk sizes
    console.log('💾 Using stream-based upload with API-compliant chunk sizes...');
    
    const totalChunks = Math.ceil(fileSize / CHUNK_SIZE);
    console.log(`🚀 Uploading ${totalChunks} chunks of ${(CHUNK_SIZE / 1024 / 1024).toFixed(0)}MB each in parallel`);
    
    const fileStream = createReadStream(filePath, { highWaterMark: CHUNK_SIZE });
    let bytesUploaded = 0;
    let chunkBuffer = Buffer.alloc(0);
    let chunkNumber = 0;
    const uploadPromises = [];
    const startTime = Date.now();
    
    // * Process file in chunks
    for await (const data of fileStream) {
      chunkBuffer = Buffer.concat([chunkBuffer, data]);
      
      // * Process complete chunks
      while (chunkBuffer.length >= CHUNK_SIZE) {
        const chunk = chunkBuffer.slice(0, CHUNK_SIZE);
        chunkBuffer = chunkBuffer.slice(CHUNK_SIZE);
        chunkNumber++;
        
        const uploadPromise = uploadChunkWithRetry(uploadUrl, chunk, bytesUploaded, fileSize, chunkNumber, totalChunks)
          .then(() => {
            const progress = (bytesUploaded / fileSize) * 100;
            const elapsed = (Date.now() - startTime) / 1000;
            const speed = (bytesUploaded / 1024 / 1024) / elapsed;
            console.log(`✅ Chunk ${chunkNumber}/${totalChunks} (${progress.toFixed(1)}%) - ${speed.toFixed(1)} MB/s`);
          });
        
        uploadPromises.push(uploadPromise);
        bytesUploaded += chunk.length;
        
        // * Limit concurrent uploads to prevent server overload
        if (uploadPromises.length >= MAX_CONCURRENT_CHUNKS) {
          await Promise.all(uploadPromises.splice(0, MAX_CONCURRENT_CHUNKS));
        }
      }
    }
    
    // * Upload final partial chunk if any
    if (chunkBuffer.length > 0) {
      chunkNumber++;
      const uploadPromise = uploadChunkWithRetry(uploadUrl, chunkBuffer, bytesUploaded, fileSize, chunkNumber, totalChunks);
      uploadPromises.push(uploadPromise);
      bytesUploaded += chunkBuffer.length;
    }
    
    // * Wait for all remaining uploads
    await Promise.all(uploadPromises);
    
    const totalTime = (Date.now() - startTime) / 1000;
    const avgSpeed = (fileSize / 1024 / 1024) / totalTime;
    
    console.log(`🎉 Upload completed in ${totalTime.toFixed(1)}s`);
    console.log(`🚀 Average speed: ${avgSpeed.toFixed(1)} MB/s`);
    
    return { success: true, uploadUrl, speed: avgSpeed };
    
  } catch (error) {
    console.error(`❌ SeekStreaming-compliant TUS upload failed: ${error.message}`);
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

export { uploadToSeekStreamingCompliant };




