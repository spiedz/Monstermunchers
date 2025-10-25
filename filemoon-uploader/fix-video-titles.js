#!/usr/bin/env node

/**
 * Script to fix video titles on SeekStreaming
 * 
 * This script will:
 * 1. Get all completed videos from local database
 * 2. Check if they have clean titles
 * 3. Rename them on SeekStreaming to use the correct title
 * 
 * Usage: node fix-video-titles.js
 */

import 'dotenv/config';
import axios from 'axios';
import chalk from 'chalk';
import { getAllVideos } from './src/database.js';

// * Configuration
const SEEKSTREAMING_API_TOKEN = process.env.SEEKSTREAMING_API_TOKEN;
const SEEKSTREAMING_API_URL = 'https://seekstreaming.com/api/v1';

if (!SEEKSTREAMING_API_TOKEN) {
  console.error(chalk.red('❌ Error: SEEKSTREAMING_API_TOKEN not found in .env file'));
  process.exit(1);
}

/**
 * Rename video on SeekStreaming
 */
async function renameVideo(videoCode, newTitle) {
  try {
    const response = await axios.patch(
      `${SEEKSTREAMING_API_URL}/video/manage/${videoCode}`,
      { name: newTitle },
      {
        headers: {
          'api-token': SEEKSTREAMING_API_TOKEN,
          'Content-Type': 'application/json'
        }
      }
    );
    
    return true;
  } catch (error) {
    console.error(chalk.red(`❌ Error renaming video ${videoCode}:`), error.response?.data || error.message);
    return false;
  }
}

/**
 * Main function
 */
async function main() {
  console.log(chalk.blue('🔍 Fetching completed videos from database...\n'));
  
  try {
    // * Get all completed videos
    const completedVideos = getAllVideos({ status: 'completed' });
    
    if (completedVideos.length === 0) {
      console.log(chalk.yellow('ℹ️  No completed videos found.'));
      return;
    }
    
    console.log(chalk.green(`✅ Found ${completedVideos.length} completed videos\n`));
    
    let renamedCount = 0;
    let failedCount = 0;
    let skippedCount = 0;
    
    for (const video of completedVideos) {
      const videoCode = video.filemoon_id;
      const cleanTitle = video.title;
      
      if (!videoCode) {
        console.log(chalk.gray(`⏭️  Skipping "${cleanTitle}" - no SeekStreaming ID`));
        skippedCount++;
        continue;
      }
      
      console.log(chalk.cyan(`\n📹 Processing: ${cleanTitle}`));
      console.log(chalk.gray(`   Video ID: ${videoCode}`));
      
      // * Rename the video
      const success = await renameVideo(videoCode, cleanTitle);
      
      if (success) {
        console.log(chalk.green(`   ✅ Renamed to: ${cleanTitle}`));
        renamedCount++;
      } else {
        console.log(chalk.red(`   ❌ Failed to rename`));
        failedCount++;
      }
      
      // * Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // * Summary
    console.log(chalk.blue('\n' + '='.repeat(50)));
    console.log(chalk.green(`✅ Successfully renamed: ${renamedCount} videos`));
    if (skippedCount > 0) {
      console.log(chalk.gray(`⏭️  Skipped: ${skippedCount} videos`));
    }
    if (failedCount > 0) {
      console.log(chalk.red(`❌ Failed to rename: ${failedCount} videos`));
    }
    console.log(chalk.blue('='.repeat(50) + '\n'));
    
    console.log(chalk.green('🎉 Done!'));
    
  } catch (error) {
    console.error(chalk.red('\n❌ Fatal error:'), error.message);
    process.exit(1);
  }
}

// * Run the script
main().catch(error => {
  console.error(chalk.red('❌ Unhandled error:'), error);
  process.exit(1);
});


