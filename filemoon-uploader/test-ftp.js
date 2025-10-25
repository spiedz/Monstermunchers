/**
 * Quick FTP Connection Test
 * Tests FileMoon FTP credentials
 */

import { Client } from 'basic-ftp';
import dotenv from 'dotenv';

dotenv.config();

const FTP_HOST = process.env.FILEMOON_FTP_HOST || 'ftp.filemoon.sx';
const FTP_USER = process.env.FILEMOON_FTP_USER;
const FTP_PASSWORD = process.env.FILEMOON_FTP_PASSWORD;

async function testConnection() {
  const client = new Client();
  client.ftp.verbose = true; // Show detailed logs
  
  try {
    console.log('🔍 Testing FileMoon FTP connection...');
    console.log(`📍 Host: ${FTP_HOST}`);
    console.log(`👤 User: ${FTP_USER}`);
    console.log('');
    
    await client.access({
      host: FTP_HOST,
      user: FTP_USER,
      password: FTP_PASSWORD,
      secure: false
    });
    
    console.log('✅ Successfully connected to FileMoon FTP!');
    console.log('');
    
    // List files
    console.log('📁 Listing files on server...');
    const files = await client.list();
    
    if (files.length === 0) {
      console.log('   No files found (this is normal for a new account)');
    } else {
      console.log(`   Found ${files.length} file(s):`);
      files.forEach(file => {
        const size = (file.size / 1024 / 1024).toFixed(2);
        console.log(`   - ${file.name} (${size} MB)`);
      });
    }
    
    console.log('');
    console.log('✅ FTP test completed successfully!');
    console.log('🚀 You can now start uploading videos.');
    
    client.close();
    process.exit(0);
    
  } catch (error) {
    console.error('❌ FTP connection failed!');
    console.error('Error:', error.message);
    console.error('');
    console.error('Troubleshooting:');
    console.error('1. Check your .env file has correct credentials');
    console.error('2. Verify your internet connection');
    console.error('3. Ensure firewall allows FTP (port 21)');
    
    client.close();
    process.exit(1);
  }
}

testConnection();





