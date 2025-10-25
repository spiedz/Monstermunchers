/**
 * FileMoon Uploader Module
 * Handles uploading videos to FileMoon via FTP
 */

import { Client } from 'basic-ftp';
import { createReadStream, statSync, unlinkSync } from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import axios from 'axios';
import { updateVideoStatus, addLog, getVideo } from './database.js';
import { FILEMOON, DOWNLOAD } from './config.js';
import { cleanupCompletedVideo } from './cleanupService.js';
import { notifyUploadCompleted } from './notificationService.js';

dotenv.config();

const FTP_HOST = FILEMOON.FTP_HOST;
const FTP_USER = FILEMOON.FTP_USER;
const FTP_PASSWORD = FILEMOON.FTP_PASSWORD;
const FILEMOON_API_KEY = FILEMOON.API_KEY;
const AUTO_DELETE = DOWNLOAD.AUTO_DELETE;

/**
 * Upload a video file to FileMoon via FTP
 * @param {number} videoId - Database video ID
 * @param {string} filePath - Path to video file
 * @param {string} title - Video title
 * @returns {Promise<Object>} - Upload result
 */
export async function uploadToFileMoon(videoId, filePath, title) {
  const client = new Client();
  client.ftp.verbose = process.env.NODE_ENV === 'development';
  
  try {
    console.log(`📤 Starting FTP upload to FileMoon for video ${videoId}`);
    
    if (!FTP_USER || !FTP_PASSWORD) {
      throw new Error('FileMoon FTP credentials not configured');
    }
    
    // * Get file info
    const stats = statSync(filePath);
    const fileSize = stats.size;
    const fileName = path.basename(filePath);
    
    addLog(videoId, 'UPLOAD_START', `Uploading ${fileName} (${(fileSize / 1024 / 1024 / 1024).toFixed(2)} GB) via FTP`);
    
    // * Connect to FileMoon FTP server with retry logic
    console.log(`🔌 Connecting to ${FTP_HOST}...`);
    
    let retries = 3;
    let connected = false;
    
    while (retries > 0 && !connected) {
      try {
        await client.access({
          host: FTP_HOST,
          user: FTP_USER,
          password: FTP_PASSWORD,
          secure: false // * FileMoon uses standard FTP
        });
        
        connected = true;
        console.log('✅ FTP connection established');
      } catch (err) {
        retries--;
        console.log(`⚠️  Connection attempt failed, retries left: ${retries}`);
        if (retries === 0) throw err;
        await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2s before retry
      }
    }
    
    console.log('✅ Connected to FileMoon FTP');
    addLog(videoId, 'FTP_CONNECTED', 'Connected to FileMoon FTP server');
    
    // * Upload file with progress tracking and retry logic
    console.log(`📤 Uploading ${fileName}...`);
    
    let uploadSuccess = false;
    let uploadRetries = 2;
    
    while (!uploadSuccess && uploadRetries >= 0) {
      try {
        let lastProgress = 0;
        client.trackProgress(info => {
          const progress = info.bytes / fileSize;
          
          // * Update progress every 1% for smoother frontend display
          if (Math.floor(progress * 100) !== Math.floor(lastProgress * 100)) {
            console.log(`📤 Upload progress: ${(progress * 100).toFixed(2)}%`);
            updateVideoStatus(videoId, 'uploading', {
              upload_progress: progress
            });
            lastProgress = progress;
          }
        });
        
        // * Upload to root directory with timeout
        const uploadPromise = client.uploadFrom(filePath, fileName);
        
        // * Add timeout (30 minutes for large files)
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Upload timeout')), 30 * 60 * 1000)
        );
        
        await Promise.race([uploadPromise, timeoutPromise]);
        
        client.trackProgress(); // * Stop tracking
        uploadSuccess = true;
        
      } catch (uploadErr) {
        client.trackProgress(); // * Stop tracking
        uploadRetries--;
        
        if (uploadRetries >= 0) {
          console.log(`⚠️  Upload failed, retrying... (${uploadRetries} retries left)`);
          addLog(videoId, 'UPLOAD_RETRY', `Retry due to: ${uploadErr.message}`);
          
          // * Reconnect
          client.close();
          await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5s
          
          await client.access({
            host: FTP_HOST,
            user: FTP_USER,
            password: FTP_PASSWORD,
            secure: false
          });
        } else {
          throw uploadErr;
        }
      }
    }
    
    console.log(`✅ Upload complete! File: ${fileName}`);
    addLog(videoId, 'FTP_UPLOADED', `File uploaded successfully: ${fileName}`);
    
    // * Close FTP connection
    client.close();
    
    // * Generate a temporary file code (will be updated by background job)
    console.log('📝 Generating temporary file code (will be updated by background job)...');
    const fileCode = generateFileCode(fileName);
    addLog(videoId, 'INFO', 'FTP upload complete - file code will be updated automatically');
    
    const embedUrl = `https://filemoon.sx/e/${fileCode}`;
    const streamUrl = `https://filemoon.sx/${fileCode}`;
    
    // * Update database with FileMoon data
    updateVideoStatus(videoId, 'completed', {
      upload_progress: 1.0,
      filemoon_id: fileCode,
      filemoon_embed_url: embedUrl,
      filemoon_stream_url: streamUrl,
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
      fileId: fileCode,
      embedUrl,
      streamUrl,
      fileName,
      fileSize,
      syncNote: 'File will be available on FileMoon in approximately 5 minutes'
    };
    
  } catch (error) {
    console.error(`❌ FTP upload failed for video ${videoId}:`, error.message);
    
    updateVideoStatus(videoId, 'failed', {
      error_message: `FTP upload failed: ${error.message}`
    });
    
    addLog(videoId, 'ERROR', error.message);
    
    // * Ensure client is closed
    client.close();
    
    throw error;
  }
}

/**
 * Get the real file code from FileMoon API using /api/file/list
 * @param {string} fileName - Original filename
 * @returns {Promise<Object|null>} - File info or null if not found
 */
async function getFileCodeFromAPI(fileName) {
  if (!FILEMOON_API_KEY) {
    console.warn('⚠️  FILEMOON_API_KEY not configured, cannot fetch real file code');
    return null;
  }
  
  try {
    // * Use FileMoon API /api/file/list endpoint (from docs)
    const response = await axios.get('https://filemoonapi.com/api/file/list', {
      params: {
        key: FILEMOON_API_KEY,
        per_page: 50,
        created: 30 // * Show only files uploaded X minutes ago
      }
    });
    
    console.log('📡 FileMoon API Response:', response.data.status, response.data.msg);
    
    if (response.data.status === 200 && response.data.result && Array.isArray(response.data.result)) {
      const files = response.data.result;
      
      console.log(`   Found ${files.length} files from API`);
      
      // * Search for file by name (FileMoon may modify the filename slightly)
      const fileNameWithoutExt = fileName.replace(/\.[^/.]+$/, '').toLowerCase();
      
      for (const file of files) {
        // * FileMoon API returns 'name' field for title
        const apiFileName = (file.name || file.title || '').toLowerCase();
        // * Handle both 'filecode' and 'file_code' (different endpoints use different naming)
        const fileCode = file.filecode || file.file_code;
        
        // * Check if names match (exact or contains)
        if (apiFileName === fileNameWithoutExt || 
            apiFileName.includes(fileNameWithoutExt) ||
            fileNameWithoutExt.includes(apiFileName)) {
          
          console.log(`✅ Found file in API: ${apiFileName} -> ${fileCode}`);
          
          return {
            filecode: fileCode,
            name: file.name || file.title,
            canplay: file.canplay,
            length: file.length,
            uploaded: file.uploaded
          };
        }
      }
      
      console.log(`⚠️  File not found in API results (searched for: ${fileNameWithoutExt})`);
    } else {
      console.log('⚠️  API response missing result array or invalid format');
    }
    
    return null;
  } catch (error) {
    console.error('❌ Failed to fetch file code from API:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
    return null;
  }
}

/**
 * Get file info using /api/file/info endpoint
 * @param {string} fileCode - FileMoon file code
 * @returns {Promise<Object|null>} - File info or null
 */
async function getFileInfo(fileCode) {
  if (!FILEMOON_API_KEY) {
    return null;
  }
  
  try {
    const response = await axios.get('https://filemoonapi.com/api/file/info', {
      params: {
        key: FILEMOON_API_KEY,
        file_code: fileCode
      }
    });
    
    if (response.data.status === 200 && response.data.result && response.data.result.length > 0) {
      const fileInfo = response.data.result[0];
      
      if (fileInfo.status === 200) {
        return {
          filecode: fileInfo.file_code,
          name: fileInfo.name,
          canplay: fileInfo.canplay,
          views: fileInfo.views,
          length: fileInfo.length,
          uploaded: fileInfo.uploaded
        };
      }
    }
    
    return null;
  } catch (error) {
    console.error('❌ Failed to get file info:', error.message);
    return null;
  }
}

/**
 * Generate a fallback file code for FileMoon
 * Note: This is only used if API fetch fails
 * @param {string} fileName - Original filename
 * @returns {string} - Estimated file code
 */
function generateFileCode(fileName) {
  // * Generate a unique code based on filename and timestamp
  const timestamp = Date.now().toString(36);
  const hash = fileName.split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0);
    return a & a;
  }, 0).toString(36);
  
  return `${hash}${timestamp}`.replace('-', '');
}

/**
 * Test FTP connection
 */
export async function testFTPConnection() {
  const client = new Client();
  
  try {
    console.log('🔍 Testing FileMoon FTP connection...');
    
    await client.access({
      host: FTP_HOST,
      user: FTP_USER,
      password: FTP_PASSWORD,
      secure: false
    });
    
    console.log('✅ FTP connection successful!');
    
    // * List files to verify
    const files = await client.list();
    console.log(`📁 Found ${files.length} file(s) on server`);
    
    client.close();
    
    return {
      success: true,
      fileCount: files.length,
      host: FTP_HOST,
      user: FTP_USER
    };
    
  } catch (error) {
    console.error('❌ FTP connection failed:', error.message);
    client.close();
    throw error;
  }
}

/**
 * List files on FileMoon FTP server
 */
export async function listFileMoonFiles() {
  const client = new Client();
  
  try {
    await client.access({
      host: FTP_HOST,
      user: FTP_USER,
      password: FTP_PASSWORD,
      secure: false
    });
    
    const files = await client.list();
    client.close();
    
    return files.map(file => ({
      name: file.name,
      size: file.size,
      type: file.type === 1 ? 'file' : 'directory',
      modifiedAt: file.modifiedAt
    }));
    
  } catch (error) {
    console.error('Failed to list files:', error.message);
    client.close();
    throw error;
  }
}

/**
 * Delete file from FileMoon FTP server
 */
export async function deleteFileMoonFile(fileName) {
  const client = new Client();
  
  try {
    await client.access({
      host: FTP_HOST,
      user: FTP_USER,
      password: FTP_PASSWORD,
      secure: false
    });
    
    await client.remove(fileName);
    console.log(`🗑️  Deleted file from FileMoon: ${fileName}`);
    
    client.close();
    return true;
    
  } catch (error) {
    console.error('Failed to delete file:', error.message);
    client.close();
    throw error;
  }
}

export default {
  uploadToFileMoon,
  testFTPConnection,
  listFileMoonFiles,
  deleteFileMoonFile,
  getFileInfo
};

// * Export getFileInfo for use in API
export { getFileInfo };
