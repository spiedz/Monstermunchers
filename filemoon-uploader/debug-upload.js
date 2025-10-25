#!/usr/bin/env node

import { initDatabase, getVideosByStatus } from './src/database.js';
import { uploadToSeekStreaming } from './src/seekstreamingUploader.js';
import chalk from 'chalk';

async function debugUpload() {
  console.log(chalk.blue('🔍 Debugging upload process...'));
  
  await initDatabase();
  
  // Get uploading videos
  const uploadingVideos = getVideosByStatus('uploading');
  console.log(chalk.cyan(`Found ${uploadingVideos.length} videos with 'uploading' status:`));
  
  for (const video of uploadingVideos) {
    console.log(`  - ${video.title} (ID: ${video.id})`);
    console.log(`    Download: ${(video.download_progress * 100).toFixed(1)}%`);
    console.log(`    Upload: ${(video.upload_progress * 100).toFixed(1)}%`);
    console.log(`    File: ${video.file_path ? 'Yes' : 'No'}`);
  }
  
  // Try to upload the first one
  if (uploadingVideos.length > 0) {
    const video = uploadingVideos[0];
    console.log(chalk.yellow(`\n🧪 Testing upload for: ${video.title}`));
    
    try {
      const result = await uploadToSeekStreaming(video.id, video.file_path, video.title);
      console.log(chalk.green('✅ Upload test successful!'));
      console.log(result);
    } catch (error) {
      console.error(chalk.red('❌ Upload test failed:'), error.message);
    }
  }
}

debugUpload().catch(console.error);
