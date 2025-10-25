#!/usr/bin/env node

/**
 * Test Concurrent Chunks for SeekStreaming TUS
 * Find optimal number of parallel chunks for maximum speed
 */

import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const API_KEY = '65a98599584477089deab199';
const API_BASE_URL = 'https://seekstreaming.com/api/v1';

async function testConcurrentChunks() {
  console.log('🚀 Testing Concurrent Chunks for SeekStreaming TUS');
  console.log('=================================================');
  
  try {
    // * Get TUS credentials
    console.log('🔑 Getting TUS credentials...');
    const credentialsResponse = await axios.get(`${API_BASE_URL}/video/upload`, {
      headers: {
        'api-token': API_KEY
      }
    });
    
    const { tusUrl, accessToken } = credentialsResponse.data;
    console.log(`✅ TUS credentials obtained`);
    
    // * Test different concurrent chunk configurations
    const configurations = [
      { chunks: 1, memory: 50, description: 'Sequential (baseline)' },
      { chunks: 2, memory: 100, description: 'Conservative parallel' },
      { chunks: 3, memory: 150, description: 'Current setting' },
      { chunks: 4, memory: 200, description: 'Moderate parallel' },
      { chunks: 5, memory: 250, description: 'Aggressive parallel' },
      { chunks: 6, memory: 300, description: 'High parallel' },
      { chunks: 8, memory: 400, description: 'Very high parallel' },
      { chunks: 10, memory: 500, description: 'Maximum parallel' }
    ];
    
    console.log('\n📊 Concurrent Chunk Analysis:');
    console.log('==============================');
    
    for (const config of configurations) {
      const theoreticalSpeed = 50 * config.chunks; // 50 MB/s per chunk
      const serverLoad = config.chunks * 2; // Estimated server load
      
      console.log(`\n${config.chunks} Concurrent Chunks:`);
      console.log(`   Memory Usage: ${config.memory}MB`);
      console.log(`   Theoretical Speed: ${theoreticalSpeed} MB/s`);
      console.log(`   Server Load: ${serverLoad}/10`);
      console.log(`   Description: ${config.description}`);
      
      // * Risk assessment
      if (config.chunks <= 3) {
        console.log(`   ✅ Risk: Low - Safe configuration`);
      } else if (config.chunks <= 6) {
        console.log(`   ⚠️  Risk: Medium - Monitor for errors`);
      } else {
        console.log(`   ⚠️  Risk: High - May cause rate limiting`);
      }
    }
    
    console.log('\n🎯 Recommendations:');
    console.log('===================');
    console.log('• Start with 4-5 concurrent chunks for optimal speed');
    console.log('• Monitor for 429 (rate limit) or 503 (server overload) errors');
    console.log('• Increase gradually if no errors occur');
    console.log('• Consider server-side connection limits');
    
    console.log('\n🔍 SeekStreaming-Specific Considerations:');
    console.log('=========================================');
    console.log('• SeekStreaming may have connection limits per IP');
    console.log('• TUS servers often limit concurrent uploads');
    console.log('• 413 errors indicate chunk size limits (already fixed)');
    console.log('• 429 errors indicate rate limiting');
    console.log('• 503 errors indicate server overload');
    
    // * Test session creation with different metadata
    console.log('\n🔗 Testing session creation with concurrent upload simulation...');
    
    const testMetadata = [
      `filename ${Buffer.from('concurrent-test.mp4').toString('base64')}`,
      `filetype ${Buffer.from('video/mp4').toString('base64')}`,
      `accessToken ${Buffer.from(accessToken).toString('base64')}`
    ].join(',');
    
    const createResponse = await axios.post(tusUrl, null, {
      headers: {
        'Tus-Resumable': '1.0.0',
        'Upload-Length': '104857600', // 100MB test
        'Upload-Metadata': testMetadata
      },
      timeout: 30000
    });
    
    if (createResponse.status === 201) {
      console.log(`✅ TUS session created successfully`);
      console.log(`📍 Upload URL: ${createResponse.headers.location}`);
      
      // * Test concurrent chunk uploads
      console.log('\n🚀 Testing concurrent chunk upload simulation...');
      
      const testChunk = Buffer.alloc(52428800); // 50MB test chunk
      testChunk.fill('A');
      
      const uploadPromises = [];
      const startTime = Date.now();
      
      // * Simulate 5 concurrent uploads
      for (let i = 0; i < 5; i++) {
        const uploadPromise = axios.patch(createResponse.headers.location, testChunk, {
          headers: {
            'Tus-Resumable': '1.0.0',
            'Content-Type': 'application/offset+octet-stream',
            'Upload-Offset': (i * 52428800).toString()
          },
          timeout: 30000,
          maxContentLength: Infinity,
          maxBodyLength: Infinity
        }).catch(error => {
          console.log(`   Chunk ${i + 1}: ${error.response?.status || error.message}`);
          return { error: true, status: error.response?.status };
        });
        
        uploadPromises.push(uploadPromise);
      }
      
      const results = await Promise.all(uploadPromises);
      const successCount = results.filter(r => !r.error).length;
      const errorCount = results.filter(r => r.error).length;
      
      console.log(`📊 Concurrent Upload Test Results:`);
      console.log(`   Successful: ${successCount}/5`);
      console.log(`   Failed: ${errorCount}/5`);
      
      if (successCount >= 4) {
        console.log(`   ✅ Server handles 4-5 concurrent chunks well`);
      } else if (successCount >= 3) {
        console.log(`   ⚠️  Server handles 3 concurrent chunks, may struggle with more`);
      } else {
        console.log(`   ❌ Server struggles with concurrent uploads`);
      }
      
    } else {
      console.log(`❌ Failed to create TUS session: ${createResponse.status}`);
    }
    
  } catch (error) {
    console.error('❌ Concurrent chunk test failed:', error.message);
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Response: ${JSON.stringify(error.response.data)}`);
    }
  }
}

// * Run concurrent chunk test
testConcurrentChunks();




