#!/usr/bin/env node

/**
 * TUS Speed Comparison Test
 * Compare different TUS configurations for speed
 */

import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const API_KEY = '65a98599584477089deab199';
const API_BASE_URL = 'https://seekstreaming.com/api/v1';

async function testTUSConfigurations() {
  console.log('🚀 TUS Speed Configuration Comparison');
  console.log('=====================================');
  
  try {
    // * Get TUS credentials
    console.log('🔑 Getting TUS credentials...');
    const startTime = Date.now();
    
    const credentialsResponse = await axios.get(`${API_BASE_URL}/video/upload`, {
      headers: {
        'api-token': API_KEY
      }
    });
    
    const credentialTime = Date.now() - startTime;
    const { tusUrl, accessToken } = credentialsResponse.data;
    
    console.log(`✅ TUS credentials obtained in ${credentialTime}ms`);
    
    // * Test configurations
    const configurations = [
      { name: 'Minimum (50MB)', chunkSize: 52428800, concurrent: 1 },
      { name: 'Current (100MB)', chunkSize: 104857600, concurrent: 3 },
      { name: 'Optimized (200MB)', chunkSize: 209715200, concurrent: 5 },
      { name: 'Ultra Fast (300MB)', chunkSize: 314572800, concurrent: 8 }
    ];
    
    console.log('\n📊 Configuration Comparison:');
    console.log('=============================');
    
    for (const config of configurations) {
      const chunksPerGB = Math.ceil(1073741824 / config.chunkSize); // 1GB in chunks
      const estimatedSpeed = config.chunkSize * config.concurrent / 1048576; // MB/s theoretical
      
      console.log(`\n${config.name}:`);
      console.log(`   Chunk Size: ${(config.chunkSize / 1048576).toFixed(0)}MB`);
      console.log(`   Concurrent: ${config.concurrent}`);
      console.log(`   Chunks per GB: ${chunksPerGB}`);
      console.log(`   Theoretical Speed: ${estimatedSpeed.toFixed(1)} MB/s`);
      
      if (config.concurrent > 1) {
        console.log(`   ⚡ Parallel uploads for maximum throughput`);
      }
    }
    
    console.log('\n🎯 Recommendations:');
    console.log('===================');
    console.log('• Use 300MB chunks with 8 parallel uploads for maximum speed');
    console.log('• Expected speed: 100-200+ MB/s with good connection');
    console.log('• Larger chunks reduce overhead and improve efficiency');
    console.log('• Parallel uploads utilize full bandwidth capacity');
    
    // * Test session creation speed
    console.log('\n🔗 Testing session creation speed...');
    const sessionStartTime = Date.now();
    
    const metadata = [
      `filename ${Buffer.from('speed-test.mp4').toString('base64')}`,
      `filetype ${Buffer.from('video/mp4').toString('base64')}`,
      `accessToken ${Buffer.from(accessToken).toString('base64')}`
    ].join(',');
    
    const createResponse = await axios.post(tusUrl, null, {
      headers: {
        'Tus-Resumable': '1.0.0',
        'Upload-Length': '1048576000', // 1GB test
        'Upload-Metadata': metadata
      },
      timeout: 30000
    });
    
    const sessionTime = Date.now() - sessionStartTime;
    
    if (createResponse.status === 201) {
      console.log(`✅ TUS session created in ${sessionTime}ms`);
      console.log(`📍 Upload URL: ${createResponse.headers.location}`);
    }
    
  } catch (error) {
    console.error('❌ Speed test failed:', error.message);
  }
}

// * Run comparison test
testTUSConfigurations();




