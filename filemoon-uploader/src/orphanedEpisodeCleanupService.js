/**
 * Orphaned Episode Cleanup Service
 * Automatically detects and cleans up episodes with missing or invalid file paths
 * Runs periodically to maintain database integrity
 */

import chalk from 'chalk';
import cron from 'node-cron';
import { cleanupOrphanedEpisodes, monitorFilePathIssues } from './episodeValidationService.js';

/**
 * Run orphaned episode cleanup
 * @returns {Object} - Cleanup results
 */
export async function runOrphanedEpisodeCleanup() {
  try {
    console.log(chalk.blue('🧹 Starting orphaned episode cleanup...'));
    
    // * Monitor for file path issues first
    const monitoring = monitorFilePathIssues();
    
    // * Clean up orphaned episodes
    const cleanedCount = cleanupOrphanedEpisodes();
    
    const result = {
      success: true,
      issues_found: monitoring.issues_found,
      episodes_cleaned: cleanedCount,
      timestamp: new Date().toISOString()
    };
    
    if (cleanedCount > 0) {
      console.log(chalk.green(`✅ Orphaned episode cleanup complete: ${cleanedCount} episodes cleaned`));
    } else {
      console.log(chalk.gray('✅ Orphaned episode cleanup complete: No episodes needed cleaning'));
    }
    
    return result;
  } catch (error) {
    console.error(chalk.red(`❌ Orphaned episode cleanup failed: ${error.message}`));
    return {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
}

/**
 * Schedule orphaned episode cleanup to run every hour
 */
export function scheduleOrphanedEpisodeCleanup() {
  // * Run cleanup every hour at minute 0
  const cronExpression = '0 * * * *';
  
  console.log(chalk.blue('📅 Scheduling orphaned episode cleanup every hour'));
  
  cron.schedule(cronExpression, async () => {
    console.log(chalk.blue(`\n🕐 Running scheduled orphaned episode cleanup...`));
    await runOrphanedEpisodeCleanup();
  }, {
    scheduled: true,
    timezone: "UTC"
  });
  
  // * Also run immediately on startup
  setTimeout(async () => {
    console.log(chalk.blue('🚀 Running initial orphaned episode cleanup...'));
    await runOrphanedEpisodeCleanup();
  }, 30000); // * Wait 30 seconds after startup
}

export default {
  runOrphanedEpisodeCleanup,
  scheduleOrphanedEpisodeCleanup
};
