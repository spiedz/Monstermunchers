#!/usr/bin/env node

/**
 * Test TUS upload to SeekStreaming
 * This script tests the new TUS protocol upload method
 */

import { uploadToSeekStreamingTUS } from './src/tusUploader.js';
import { getVideo } from './src/database.js';
import dotenv from 'dotenv';

dotenv.config();

async function testTUSUpload() {
  console.log('🧪 Testing TUS Upload to SeekStreaming');
  console.log('=====================================');
  
  try {
    // * Get a test video (preferably one that's ready to upload)
    const testVideo = getVideo(4009); // Dexter S07E02 from your list
    
    if (!testVideo) {
      console.log('❌ No test video found. Please provide a valid video ID.');
      return;
    }
    
    console.log(`📹 Test Video: ${testVideo.title}`);
    console.log(`📁 File Path: ${testVideo.file_path}`);
    console.log(`📊 Status: ${testVideo.status}`);
    
    if (!testVideo.file_path || testVideo.file_path === 'UNDEFINED') {
      console.log('❌ Test video has no valid file path. Cannot test upload.');
      return;
    }
    
    // * Test the TUS upload
    console.log('\n🚀 Starting TUS upload test...');
    const result = await uploadToSeekStreamingTUS(
      testVideo.id,
      testVideo.file_path,
      testVideo.title
    );
    
    console.log('\n✅ TUS Upload Test Completed!');
    console.log(`🔗 Embed URL: ${result.embedUrl}`);
    console.log(`📋 File Code: ${result.fileCode}`);
    
  } catch (error) {
    console.error('\n❌ TUS Upload Test Failed:');
    console.error(error.message);
    console.error('\n💡 This might be due to:');
    console.error('   1. API key configuration');
    console.error('   2. File path issues');
    console.error('   3. Network connectivity');
    console.error('   4. SeekStreaming API changes');
  }
}

// * Run test
testTUSUpload();




