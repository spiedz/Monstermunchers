#!/usr/bin/env node

/**
 * Script to delete all videos from SeekStreaming
 * 
 * This script will:
 * 1. Fetch all videos from SeekStreaming
 * 2. Delete them in batches
 * 
 * Usage: node clear-seekstreaming.js
 */

import 'dotenv/config';
import axios from 'axios';
import chalk from 'chalk';

// * Configuration
const SEEKSTREAMING_API_TOKEN = process.env.SEEKSTREAMING_API_TOKEN;
const SEEKSTREAMING_API_URL = 'https://seekstreaming.com/api/v1';
const BATCH_SIZE = 50; // * Delete in batches to avoid overwhelming the API
const DELAY_BETWEEN_BATCHES = 2000; // * 2 seconds delay

if (!SEEKSTREAMING_API_TOKEN) {
  console.error(chalk.red('❌ Error: SEEKSTREAMING_API_TOKEN not found in .env file'));
  process.exit(1);
}

/**
 * Fetch all videos from SeekStreaming
 */
async function fetchAllVideos() {
  console.log(chalk.blue('📥 Fetching all videos from SeekStreaming...'));
  
  let allVideos = [];
  let page = 1;
  let hasMore = true;
  
  try {
    while (hasMore) {
      const response = await axios.get(`${SEEKSTREAMING_API_URL}/video/manage`, {
        params: {
          page,
          perPage: 200 // * Max allowed per page
        },
        headers: {
          'api-token': SEEKSTREAMING_API_TOKEN
        }
      });
      
      const videos = response.data.data || [];
      const metadata = response.data.metadata || {};
      
      allVideos = allVideos.concat(videos);
      
      console.log(chalk.cyan(`  Page ${page}: Found ${videos.length} videos (Total: ${allVideos.length})`));
      
      // * Check if there are more pages
      hasMore = metadata.currentPage < metadata.maxPage;
      page++;
      
      // * Rate limiting
      if (hasMore) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    console.log(chalk.green(`✅ Found ${allVideos.length} total videos`));
    return allVideos;
    
  } catch (error) {
    console.error(chalk.red('❌ Error fetching videos:'), error.response?.data || error.message);
    throw error;
  }
}

/**
 * Delete videos in batches
 */
async function deleteVideosBatch(videoIds) {
  try {
    const response = await axios.delete(`${SEEKSTREAMING_API_URL}/video/manage`, {
      data: { ids: videoIds },
      headers: {
        'api-token': SEEKSTREAMING_API_TOKEN,
        'Content-Type': 'application/json'
      }
    });
    
    return true;
  } catch (error) {
    console.error(chalk.red(`❌ Error deleting batch:`), error.response?.data || error.message);
    return false;
  }
}

/**
 * Main function
 */
async function main() {
  console.log(chalk.yellow('⚠️  WARNING: This will delete ALL videos from SeekStreaming!'));
  console.log(chalk.yellow('⚠️  Press Ctrl+C within 5 seconds to cancel...\n'));
  
  // * Give user time to cancel
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  console.log(chalk.blue('🚀 Starting deletion process...\n'));
  
  try {
    // * Step 1: Fetch all videos
    const videos = await fetchAllVideos();
    
    if (videos.length === 0) {
      console.log(chalk.yellow('ℹ️  No videos found. Nothing to delete.'));
      return;
    }
    
    // * Step 2: Delete in batches
    const videoIds = videos.map(v => v.id);
    const batches = [];
    
    for (let i = 0; i < videoIds.length; i += BATCH_SIZE) {
      batches.push(videoIds.slice(i, i + BATCH_SIZE));
    }
    
    console.log(chalk.blue(`\n🗑️  Deleting ${videoIds.length} videos in ${batches.length} batches...\n`));
    
    let successCount = 0;
    let failCount = 0;
    
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      console.log(chalk.cyan(`  Batch ${i + 1}/${batches.length}: Deleting ${batch.length} videos...`));
      
      const success = await deleteVideosBatch(batch);
      
      if (success) {
        successCount += batch.length;
        console.log(chalk.green(`  ✅ Batch ${i + 1} deleted successfully`));
      } else {
        failCount += batch.length;
        console.log(chalk.red(`  ❌ Batch ${i + 1} failed`));
      }
      
      // * Delay between batches
      if (i < batches.length - 1) {
        console.log(chalk.gray(`  ⏳ Waiting ${DELAY_BETWEEN_BATCHES / 1000}s before next batch...\n`));
        await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_BATCHES));
      }
    }
    
    // * Summary
    console.log(chalk.blue('\n' + '='.repeat(50)));
    console.log(chalk.green(`✅ Successfully deleted: ${successCount} videos`));
    if (failCount > 0) {
      console.log(chalk.red(`❌ Failed to delete: ${failCount} videos`));
    }
    console.log(chalk.blue('='.repeat(50) + '\n'));
    
    console.log(chalk.green('🎉 Deletion complete!'));
    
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


