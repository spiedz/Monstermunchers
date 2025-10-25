/**
 * * Check Active Processing
 * * Shows current active episodes and any errors
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🔍 Checking Active Processing...\n'));

// * Get active episodes
const activeEpisodes = db.prepare(`
  SELECT id, title, season, episode, status, download_progress, 
         started_at, error_message, updated_at
  FROM videos 
  WHERE status IN ('downloading', 'uploading', 'processing')
  ORDER BY updated_at DESC
`).all();

if (activeEpisodes.length === 0) {
  console.log(chalk.green('✅ No active processing episodes found'));
} else {
  console.log(chalk.yellow(`📊 Found ${activeEpisodes.length} active episodes:\n`));
  
  activeEpisodes.forEach(ep => {
    const status = ep.status === 'downloading' ? '⏳' : 
                  ep.status === 'uploading' ? '⬆️' : 
                  ep.status === 'processing' ? '⚙️' : '❓';
    
    const progress = ep.download_progress ? `${(ep.download_progress * 100).toFixed(1)}%` : '0%';
    
    let timeInfo = '';
    if (ep.started_at) {
      const startTime = new Date(ep.started_at).getTime();
      const now = Date.now();
      const minutesElapsed = ((now - startTime) / (1000 * 60)).toFixed(1);
      timeInfo = ` (${minutesElapsed}m)`;
    }
    
    console.log(chalk.cyan(`${status} ${ep.title} S${ep.season}E${ep.episode}`));
    console.log(chalk.gray(`   Status: ${ep.status} | Progress: ${progress}${timeInfo}`));
    
    if (ep.error_message) {
      console.log(chalk.red(`   Error: ${ep.error_message}`));
    }
    
    console.log('');
  });
}

// * Check for recent errors
console.log(chalk.yellow('🚨 Recent Errors (Last 2 hours):\n'));

const recentErrors = db.prepare(`
  SELECT title, season, episode, status, error_message, updated_at
  FROM videos 
  WHERE error_message IS NOT NULL 
    AND updated_at > datetime('now', '-2 hours')
  ORDER BY updated_at DESC
  LIMIT 10
`).all();

if (recentErrors.length === 0) {
  console.log(chalk.green('✅ No recent errors found'));
} else {
  recentErrors.forEach(ep => {
    const time = new Date(ep.updated_at).toLocaleString();
    console.log(chalk.red(`❌ ${ep.title} S${ep.season}E${ep.episode}`));
    console.log(chalk.gray(`   ${ep.error_message}`));
    console.log(chalk.gray(`   ${time}`));
    console.log('');
  });
}

// * Check for stuck episodes
console.log(chalk.yellow('⏰ Stuck Episodes (>30 minutes):\n'));

const stuckEpisodes = db.prepare(`
  SELECT title, season, episode, status, started_at, download_progress
  FROM videos 
  WHERE status IN ('downloading', 'uploading', 'processing')
    AND started_at IS NOT NULL
    AND (julianday('now') - julianday(started_at)) > 0.5  -- More than 30 minutes
`).all();

if (stuckEpisodes.length === 0) {
  console.log(chalk.green('✅ No stuck episodes found'));
} else {
  stuckEpisodes.forEach(ep => {
    const startTime = new Date(ep.started_at).getTime();
    const now = Date.now();
    const minutesElapsed = ((now - startTime) / (1000 * 60)).toFixed(1);
    const progress = ep.download_progress ? `${(ep.download_progress * 100).toFixed(1)}%` : '0%';
    
    console.log(chalk.red(`🚨 ${ep.title} S${ep.season}E${ep.episode}`));
    console.log(chalk.gray(`   Stuck for ${minutesElapsed} minutes (${progress})`));
    console.log('');
  });
}

// * Check timeout monitoring
console.log(chalk.yellow('⏱️ Timeout Monitoring:\n'));

const timeoutStats = db.prepare(`
  SELECT COUNT(*) as total,
         COUNT(CASE WHEN status = 'downloading' THEN 1 END) as downloading,
         COUNT(CASE WHEN status = 'uploading' THEN 1 END) as uploading,
         COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing
  FROM timeout_monitoring
`).get();

if (timeoutStats.total > 0) {
  console.log(chalk.cyan(`📊 Monitored episodes: ${timeoutStats.total}`));
  console.log(chalk.gray(`   Downloading: ${timeoutStats.downloading}`));
  console.log(chalk.gray(`   Uploading: ${timeoutStats.uploading}`));
  console.log(chalk.gray(`   Processing: ${timeoutStats.processing}`));
} else {
  console.log(chalk.gray('No episodes currently being monitored for timeouts'));
}

db.close();

console.log(chalk.cyan('\n💡 Run "node quick-fix.js" to fix any issues found'));




