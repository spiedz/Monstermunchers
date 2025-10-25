#!/usr/bin/env node
/**
 * Bulk Retry Failed Movies
 * Retries all failed movies to rebuild the 10k library
 */

import axios from 'axios';
import chalk from 'chalk';

const API_URL = 'http://91.98.78.170:3001';
const API_KEY = 'monstermunchers_secret_2025';
const BATCH_SIZE = 50; // Retry 50 at a time
const DELAY_BETWEEN_BATCHES = 5000; // 5 seconds

async function getFailedMovies() {
  try {
    const response = await axios.get(`${API_URL}/api/videos`, {
      params: {
        status: 'failed',
        type: 'movie',
        limit: 1000
      },
      headers: {
        'X-API-Key': API_KEY
      }
    });

    return response.data;
  } catch (error) {
    console.error(chalk.red(`❌ Error fetching failed movies: ${error.message}`));
    return [];
  }
}

async function retryVideo(videoId) {
  try {
    const response = await axios.post(
      `${API_URL}/api/videos/${videoId}/retry`,
      {},
      {
        headers: {
          'X-API-Key': API_KEY
        }
      }
    );

    return { success: true, id: videoId };
  } catch (error) {
    return { success: false, id: videoId, error: error.message };
  }
}

async function retryBatch(videos, batchNum, totalBatches) {
  console.log(chalk.cyan(`\n📦 Batch ${batchNum}/${totalBatches} (${videos.length} videos)`));
  console.log(chalk.gray('━'.repeat(50)));

  let successCount = 0;
  let failCount = 0;

  for (const video of videos) {
    process.stdout.write(chalk.gray(`  [${successCount + failCount + 1}/${videos.length}] Retrying ${video.title}...`));

    const result = await retryVideo(video.id);

    if (result.success) {
      successCount++;
      process.stdout.write(chalk.green(' ✓\n'));
    } else {
      failCount++;
      process.stdout.write(chalk.red(` ✗ (${result.error})\n`));
    }

    // Small delay between requests
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  console.log(chalk.gray('━'.repeat(50)));
  console.log(chalk.green(`✅ Success: ${successCount}`));
  console.log(chalk.red(`❌ Failed: ${failCount}`));

  return { successCount, failCount };
}

async function main() {
  console.log(chalk.bold.cyan('\n🔄 Bulk Retry Failed Movies'));
  console.log(chalk.cyan('━'.repeat(50)));
  console.log(chalk.gray(`API URL: ${API_URL}`));
  console.log(chalk.gray(`Batch size: ${BATCH_SIZE} videos`));
  console.log(chalk.cyan('━'.repeat(50)));

  // Fetch all failed movies
  console.log(chalk.blue('\n📥 Fetching failed movies...'));
  const failedMovies = await getFailedMovies();

  if (failedMovies.length === 0) {
    console.log(chalk.green('\n✨ No failed movies found! All clear.'));
    return;
  }

  console.log(chalk.yellow(`\n⚠️  Found ${failedMovies.length} failed movies`));

  // Calculate batches
  const totalBatches = Math.ceil(failedMovies.length / BATCH_SIZE);
  console.log(chalk.blue(`📊 Will process in ${totalBatches} batches of ${BATCH_SIZE}`));

  // Process in batches
  let totalSuccess = 0;
  let totalFailed = 0;

  for (let i = 0; i < failedMovies.length; i += BATCH_SIZE) {
    const batch = failedMovies.slice(i, i + BATCH_SIZE);
    const batchNum = Math.floor(i / BATCH_SIZE) + 1;

    const result = await retryBatch(batch, batchNum, totalBatches);
    totalSuccess += result.successCount;
    totalFailed += result.failCount;

    // Wait between batches (except for last batch)
    if (i + BATCH_SIZE < failedMovies.length) {
      console.log(chalk.gray(`\n⏳ Waiting ${DELAY_BETWEEN_BATCHES / 1000}s before next batch...\n`));
      await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_BATCHES));
    }
  }

  // Final summary
  console.log(chalk.bold.cyan('\n' + '━'.repeat(50)));
  console.log(chalk.bold.cyan('📊 FINAL SUMMARY'));
  console.log(chalk.cyan('━'.repeat(50)));
  console.log(chalk.green(`✅ Total retried successfully: ${totalSuccess}`));
  console.log(chalk.red(`❌ Total failed to retry: ${totalFailed}`));
  console.log(chalk.blue(`📋 Total processed: ${totalSuccess + totalFailed}`));
  console.log(chalk.cyan('━'.repeat(50)));
  console.log(chalk.green('\n✨ Done! Movies are now back in the queue.\n'));
}

main().catch(error => {
  console.error(chalk.red(`\n❌ Fatal error: ${error.message}`));
  process.exit(1);
});
