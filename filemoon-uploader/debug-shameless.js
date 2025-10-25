/**
 * * Debug Shameless Episodes
 * * Check current status and identify stuck episodes
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🔍 Debugging Shameless Episodes...\n'));

// * Get all Shameless episodes
const shamelessEpisodes = db.prepare(`
  SELECT id, title, season, episode, status, download_progress, 
         started_at, completed_at, error_message, torrent_hash
  FROM videos 
  WHERE title LIKE '%Shameless%' 
  ORDER BY season, episode
`).all();

console.log(chalk.yellow(`📊 Found ${shamelessEpisodes.length} Shameless episodes:\n`));

// * Group by season
const bySeason = {};
shamelessEpisodes.forEach(ep => {
  if (!bySeason[ep.season]) bySeason[ep.season] = [];
  bySeason[ep.season].push(ep);
});

// * Show status by season
Object.keys(bySeason).sort((a, b) => parseInt(a) - parseInt(b)).forEach(season => {
  const episodes = bySeason[season];
  const statusCounts = {};
  
  episodes.forEach(ep => {
    statusCounts[ep.status] = (statusCounts[ep.status] || 0) + 1;
  });
  
  console.log(chalk.cyan(`📺 Season ${season} (${episodes.length} episodes):`));
  Object.entries(statusCounts).forEach(([status, count]) => {
    const color = status === 'completed' ? 'green' : 
                  status === 'downloading' ? 'yellow' : 
                  status === 'failed' ? 'red' : 'gray';
    console.log(chalk[color](`   ${status}: ${count}`));
  });
  
  // * Show stuck episodes (downloading for more than 2 hours)
  const stuck = episodes.filter(ep => {
    if (ep.status !== 'downloading') return false;
    if (!ep.started_at) return true; // No start time = stuck
    
    const startTime = new Date(ep.started_at).getTime();
    const now = Date.now();
    const hoursElapsed = (now - startTime) / (1000 * 60 * 60);
    
    return hoursElapsed > 2; // Stuck for more than 2 hours
  });
  
  if (stuck.length > 0) {
    console.log(chalk.red(`   🚨 STUCK EPISODES (${stuck.length}):`));
    stuck.forEach(ep => {
      const startTime = new Date(ep.started_at).getTime();
      const now = Date.now();
      const hoursElapsed = ((now - startTime) / (1000 * 60 * 60)).toFixed(1);
      
      console.log(chalk.red(`      S${ep.season}E${ep.episode}: ${hoursElapsed}h (${ep.download_progress}%)`));
      if (ep.error_message) {
        console.log(chalk.gray(`         Error: ${ep.error_message}`));
      }
    });
  }
  
  console.log('');
});

// * Check for episodes with same torrent hash (season pack conflicts)
console.log(chalk.yellow('🔍 Checking for torrent hash conflicts:\n'));

const hashGroups = {};
shamelessEpisodes.forEach(ep => {
  if (ep.torrent_hash) {
    if (!hashGroups[ep.torrent_hash]) hashGroups[ep.torrent_hash] = [];
    hashGroups[ep.torrent_hash].push(ep);
  }
});

Object.entries(hashGroups).forEach(([hash, episodes]) => {
  if (episodes.length > 1) {
    console.log(chalk.yellow(`📦 Torrent Hash ${hash.substring(0, 12)}... (${episodes.length} episodes):`));
    episodes.forEach(ep => {
      const status = ep.status === 'completed' ? '✅' : 
                    ep.status === 'downloading' ? '⏳' : 
                    ep.status === 'failed' ? '❌' : '⏸️';
      console.log(chalk.gray(`   ${status} S${ep.season}E${ep.episode} - ${ep.status}`));
    });
    console.log('');
  }
});

// * Show recent errors
console.log(chalk.yellow('🚨 Recent Errors:\n'));

const recentErrors = db.prepare(`
  SELECT id, title, season, episode, error_message, updated_at
  FROM videos 
  WHERE title LIKE '%Shameless%' 
    AND error_message IS NOT NULL 
    AND updated_at > datetime('now', '-24 hours')
  ORDER BY updated_at DESC
  LIMIT 10
`).all();

if (recentErrors.length === 0) {
  console.log(chalk.green('✅ No recent errors found'));
} else {
  recentErrors.forEach(ep => {
    console.log(chalk.red(`❌ S${ep.season}E${ep.episode}: ${ep.error_message}`));
    console.log(chalk.gray(`   ${ep.updated_at}`));
  });
}

db.close();

console.log(chalk.cyan('\n🔧 Recommended Actions:'));
console.log(chalk.yellow('1. Reset stuck episodes: node reset-stuck-shameless.js'));
console.log(chalk.yellow('2. Check qBittorrent status: node check-qbittorrent-status.js'));
console.log(chalk.yellow('3. Force resume torrents: node force-resume-torrents.js'));




