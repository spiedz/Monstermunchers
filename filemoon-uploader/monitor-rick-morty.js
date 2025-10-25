/**
 * * Rick and Morty Download Monitor
 * * Monitors Rick and Morty downloads and reports any errors
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🔍 Monitoring Rick and Morty Downloads...\n'));

// * Get Rick and Morty episodes
const rickMortyEpisodes = db.prepare(`
  SELECT id, title, season, episode, status, download_progress, 
         started_at, error_message, updated_at
  FROM videos 
  WHERE title LIKE '%Rick%Morty%' OR title LIKE '%rick%morty%'
  ORDER BY season, episode
`).all();

if (rickMortyEpisodes.length === 0) {
  console.log(chalk.yellow('⚠️ No Rick and Morty episodes found in database'));
  db.close();
  process.exit(0);
}

console.log(chalk.yellow(`📊 Found ${rickMortyEpisodes.length} Rick and Morty episodes:\n`));

// * Group by status
const byStatus = {};
rickMortyEpisodes.forEach(ep => {
  if (!byStatus[ep.status]) byStatus[ep.status] = [];
  byStatus[ep.status].push(ep);
});

// * Show status breakdown
Object.entries(byStatus).forEach(([status, episodes]) => {
  const color = status === 'completed' ? 'green' : 
                status === 'downloading' ? 'yellow' : 
                status === 'queued' ? 'blue' : 
                status === 'failed' ? 'red' : 'gray';
  
  console.log(chalk[color](`📺 ${status.toUpperCase()}: ${episodes.length} episodes`));
  
  episodes.forEach(ep => {
    const progress = ep.download_progress ? `${(ep.download_progress * 100).toFixed(1)}%` : '0%';
    let timeInfo = '';
    
    if (ep.started_at) {
      const startTime = new Date(ep.started_at).getTime();
      const now = Date.now();
      const minutesElapsed = ((now - startTime) / (1000 * 60)).toFixed(1);
      timeInfo = ` (${minutesElapsed}m)`;
    }
    
    console.log(chalk.gray(`   S${ep.season}E${ep.episode}: ${progress}${timeInfo}`));
    
    if (ep.error_message) {
      console.log(chalk.red(`      ❌ Error: ${ep.error_message}`));
    }
  });
  console.log('');
});

// * Check for stuck episodes (>10 minutes with 0% progress)
const stuckEpisodes = rickMortyEpisodes.filter(ep => {
  if (ep.status !== 'downloading') return false;
  if (!ep.started_at) return true;
  if (ep.download_progress > 0) return false;
  
  const startTime = new Date(ep.started_at).getTime();
  const now = Date.now();
  const minutesElapsed = (now - startTime) / (1000 * 60);
  
  return minutesElapsed > 10; // Stuck for more than 10 minutes
});

if (stuckEpisodes.length > 0) {
  console.log(chalk.red('🚨 STUCK EPISODES (>10min, 0% progress):'));
  stuckEpisodes.forEach(ep => {
    const startTime = new Date(ep.started_at).getTime();
    const now = Date.now();
    const minutesElapsed = ((now - startTime) / (1000 * 60)).toFixed(1);
    
    console.log(chalk.red(`   S${ep.season}E${ep.episode}: ${minutesElapsed}m (0%)`));
  });
  console.log('');
}

// * Check for recent errors
const recentErrors = db.prepare(`
  SELECT title, season, episode, error_message, updated_at
  FROM videos 
  WHERE (title LIKE '%Rick%Morty%' OR title LIKE '%rick%morty%')
    AND error_message IS NOT NULL 
    AND updated_at > datetime('now', '-1 hour')
  ORDER BY updated_at DESC
`).all();

if (recentErrors.length > 0) {
  console.log(chalk.red('🚨 RECENT ERRORS:'));
  recentErrors.forEach(ep => {
    const time = new Date(ep.updated_at).toLocaleString();
    console.log(chalk.red(`   S${ep.season}E${ep.episode}: ${ep.error_message}`));
    console.log(chalk.gray(`   ${time}`));
  });
  console.log('');
} else {
  console.log(chalk.green('✅ No recent errors found'));
}

// * Show overall progress
const completed = byStatus.completed?.length || 0;
const downloading = byStatus.downloading?.length || 0;
const queued = byStatus.queued?.length || 0;
const failed = byStatus.failed?.length || 0;
const total = rickMortyEpisodes.length;

console.log(chalk.cyan('📈 Overall Progress:'));
console.log(chalk.green(`   ✅ Completed: ${completed}/${total}`));
console.log(chalk.yellow(`   ⏳ Downloading: ${downloading}/${total}`));
console.log(chalk.blue(`   📋 Queued: ${queued}/${total}`));
if (failed > 0) {
  console.log(chalk.red(`   ❌ Failed: ${failed}/${total}`));
}

const progressPercent = ((completed / total) * 100).toFixed(1);
console.log(chalk.cyan(`   📊 Progress: ${progressPercent}%`));

db.close();

console.log(chalk.cyan('\n💡 Run this script again to monitor progress'));




