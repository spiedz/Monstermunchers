#!/usr/bin/env node

/**
 * Simple TUS Upload Test
 * Testing with minimal implementation to debug the 403 issue
 */

import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const API_KEY = '65a98599584477089deab199';
const API_BASE_URL = 'https://seekstreaming.com/api/v1';

async function testTUSUpload() {
  console.log('🧪 Testing TUS Upload with Simple Implementation');
  console.log('===============================================');
  
  try {
    // * Step 1: Get TUS credentials
    console.log('🔑 Getting TUS credentials...');
    const credentialsResponse = await axios.get(`${API_BASE_URL}/video/upload`, {
      headers: {
        'api-token': API_KEY
      }
    });
    
    const { tusUrl, accessToken } = credentialsResponse.data;
    console.log('✅ TUS credentials obtained:');
    console.log(`   TUS URL: ${tusUrl}`);
    console.log(`   Access Token: ${accessToken.substring(0, 20)}...`);
    
    // * Step 2: Create TUS upload session with minimal metadata
    console.log('\n🔗 Creating TUS upload session...');
    
    // * Try different metadata formats
    const testCases = [
      // Case 1: Simple format
      {
        name: 'Simple format',
        metadata: `filename dGVzdC5tcDQ=,filetype dmlkZW8vbXA0,accessToken ${Buffer.from(accessToken).toString('base64')}`
      },
      // Case 2: Different order
      {
        name: 'Different order',
        metadata: `accessToken ${Buffer.from(accessToken).toString('base64')},filename dGVzdC5tcDQ=,filetype dmlkZW8vbXA0`
      },
      // Case 3: Without accessToken in metadata (maybe it's passed differently)
      {
        name: 'Without accessToken in metadata',
        metadata: `filename dGVzdC5tcDQ=,filetype dmlkZW8vbXA0`
      },
      // Case 4: Raw accessToken (not base64 encoded)
      {
        name: 'Raw accessToken',
        metadata: `accessToken ${accessToken},filename dGVzdC5tcDQ=,filetype dmlkZW8vbXA0`
      }
    ];
    
    for (const testCase of testCases) {
      console.log(`\n📋 Testing ${testCase.name}:`);
      console.log(`   Metadata: ${testCase.metadata}`);
      
      try {
        const createResponse = await axios.post(tusUrl, null, {
          headers: {
            'Tus-Resumable': '1.0.0',
            'Upload-Length': '1000000',
            'Upload-Metadata': testCase.metadata
          },
          timeout: 10000
        });
        
        console.log(`   ✅ SUCCESS: Status ${createResponse.status}`);
        console.log(`   Location: ${createResponse.headers.location}`);
        
        // * If successful, try to upload a small chunk
        if (createResponse.status === 201 && createResponse.headers.location) {
          console.log('   🚀 Attempting to upload test chunk...');
          const uploadUrl = createResponse.headers.location;
          
          const testChunk = Buffer.from('test data');
          const uploadResponse = await axios.patch(uploadUrl, testChunk, {
            headers: {
              'Tus-Resumable': '1.0.0',
              'Content-Type': 'application/offset+octet-stream',
              'Upload-Offset': '0'
            },
            timeout: 10000
          });
          
          console.log(`   📤 Upload chunk status: ${uploadResponse.status}`);
          return; // * Exit on first success
        }
        
      } catch (error) {
        console.log(`   ❌ FAILED: ${error.response?.status} ${error.response?.data?.message || error.message}`);
      }
    }
    
    // * Step 3: Try with Authorization header instead of metadata
    console.log('\n🔗 Testing with Authorization header...');
    try {
      const createResponse = await axios.post(tusUrl, null, {
        headers: {
          'Tus-Resumable': '1.0.0',
          'Upload-Length': '1000000',
          'Upload-Metadata': 'filename dGVzdC5tcDQ=,filetype dmlkZW8vbXA0',
          'Authorization': `Bearer ${accessToken}`
        },
        timeout: 10000
      });
      
      console.log(`✅ SUCCESS with Authorization header: ${createResponse.status}`);
      console.log(`Location: ${createResponse.headers.location}`);
      
    } catch (error) {
      console.log(`❌ Authorization header failed: ${error.response?.status} ${error.response?.data?.message || error.message}`);
    }
    
    // * Step 4: Try with api-token header
    console.log('\n🔗 Testing with api-token header...');
    try {
      const createResponse = await axios.post(tusUrl, null, {
        headers: {
          'Tus-Resumable': '1.0.0',
          'Upload-Length': '1000000',
          'Upload-Metadata': 'filename dGVzdC5tcDQ=,filetype dmlkZW8vbXA0',
          'api-token': API_KEY
        },
        timeout: 10000
      });
      
      console.log(`✅ SUCCESS with api-token header: ${createResponse.status}`);
      console.log(`Location: ${createResponse.headers.location}`);
      
    } catch (error) {
      console.log(`❌ api-token header failed: ${error.response?.status} ${error.response?.data?.message || error.message}`);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// * Run test
testTUSUpload();




