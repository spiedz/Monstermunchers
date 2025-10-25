/**
 * * Setup Automated Monitoring
 * * Sets up cron jobs and monitoring for the system
 */

import { exec } from 'child_process';
import chalk from 'chalk';

console.log(chalk.cyan('🔧 Setting up Automated Monitoring...\n'));

// * Create the cron jobs
const cronJobs = [
  '# Timeout monitoring - check every 5 minutes',
  '*/5 * * * * cd /root/filemoon-uploader && node timeout-checker.js >> /var/log/timeout-checker.log 2>&1',
  '',
  '# Error recovery - run every hour',
  '0 * * * * cd /root/filemoon-uploader && node error-recovery.js >> /var/log/error-recovery.log 2>&1',
  '',
  '# Cleanup old timeout records - daily at 2 AM',
  '0 2 * * * cd /root/filemoon-uploader && node -e "const db = require(\'better-sqlite3\')(\'./server/database/videos.db\'); db.prepare(\'DELETE FROM timeout_monitoring WHERE created_at < datetime(\\"now\\", \\"-7 days\\")\').run(); db.close();" >> /var/log/timeout-cleanup.log 2>&1',
  '',
  '# Ghost torrent cleanup - every 30 minutes',
  '*/30 * * * * cd /root/filemoon-uploader && node ghostTorrentCleanup.js >> /var/log/ghost-cleanup.log 2>&1'
];

console.log(chalk.yellow('📋 Cron Jobs to Add:\n'));
cronJobs.forEach(job => {
  if (job.startsWith('#')) {
    console.log(chalk.gray(job));
  } else if (job === '') {
    console.log('');
  } else {
    console.log(chalk.cyan(job));
  }
});

// * Create a script to add cron jobs
const addCronScript = `#!/bin/bash
echo "Adding monitoring cron jobs..."

# Backup existing crontab
crontab -l > /tmp/crontab_backup_$(date +%Y%m%d_%H%M%S) 2>/dev/null || true

# Add new cron jobs
(crontab -l 2>/dev/null; echo "") | cat - /root/filemoon-uploader/cron-setup.txt | crontab -

echo "✅ Cron jobs added successfully!"
echo "📋 Current crontab:"
crontab -l
`;

import { writeFileSync } from 'fs';
writeFileSync('./add-cron-jobs.sh', addCronScript);

console.log(chalk.green('\n✅ Created add-cron-jobs.sh script'));

// * Create a monitoring dashboard script
const dashboardScript = `
/**
 * * System Monitoring Dashboard
 * * Shows current system status and recent activity
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('📊 System Monitoring Dashboard\\n'));

// * Get current status counts
const statusCounts = db.prepare(\`
  SELECT status, COUNT(*) as count
  FROM videos 
  GROUP BY status
  ORDER BY status
\`).all();

console.log(chalk.yellow('📈 Current Status:'));
statusCounts.forEach(row => {
  const color = row.status === 'completed' ? 'green' : 
                row.status === 'queued' ? 'blue' : 
                row.status === 'downloading' ? 'yellow' : 
                row.status === 'uploading' ? 'cyan' : 'red';
  console.log(chalk[color](\`   \${row.status}: \${row.count}\`));
});

// * Get recent activity (last 24 hours)
const recentActivity = db.prepare(\`
  SELECT title, season, episode, status, updated_at, error_message
  FROM videos 
  WHERE updated_at > datetime('now', '-24 hours')
    AND status IN ('completed', 'failed')
  ORDER BY updated_at DESC
  LIMIT 10
\`).all();

if (recentActivity.length > 0) {
  console.log(chalk.yellow('\\n🕐 Recent Activity (Last 24h):'));
  recentActivity.forEach(video => {
    const status = video.status === 'completed' ? '✅' : '❌';
    const time = new Date(video.updated_at).toLocaleString();
    console.log(chalk.gray(\`   \${status} \${video.title} S\${video.season}E\${video.episode} - \${time}\`));
    if (video.error_message) {
      console.log(chalk.red(\`      Error: \${video.error_message}\`));
    }
  });
}

// * Get stuck episodes
const stuckEpisodes = db.prepare(\`
  SELECT title, season, episode, status, started_at, download_progress
  FROM videos 
  WHERE status = 'downloading'
    AND started_at IS NOT NULL
    AND (julianday('now') - julianday(started_at)) > 2/24  -- More than 2 hours
\`).all();

if (stuckEpisodes.length > 0) {
  console.log(chalk.red('\\n🚨 Stuck Episodes (>2h):'));
  stuckEpisodes.forEach(ep => {
    const startTime = new Date(ep.started_at).getTime();
    const now = Date.now();
    const hoursElapsed = ((now - startTime) / (1000 * 60 * 60)).toFixed(1);
    console.log(chalk.red(\`   \${ep.title} S\${ep.season}E\${ep.episode}: \${hoursElapsed}h (\${ep.download_progress}%)\`));
  });
} else {
  console.log(chalk.green('\\n✅ No stuck episodes found'));
}

// * Get timeout monitoring stats
const timeoutStats = db.prepare(\`
  SELECT COUNT(*) as total, 
         COUNT(CASE WHEN status = 'downloading' THEN 1 END) as downloading,
         COUNT(CASE WHEN status = 'uploading' THEN 1 END) as uploading,
         COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing
  FROM timeout_monitoring
\`).get();

if (timeoutStats.total > 0) {
  console.log(chalk.yellow('\\n⏰ Timeout Monitoring:'));
  console.log(chalk.gray(\`   Total monitored: \${timeoutStats.total}\`));
  console.log(chalk.gray(\`   Downloading: \${timeoutStats.downloading}\`));
  console.log(chalk.gray(\`   Uploading: \${timeoutStats.uploading}\`));
  console.log(chalk.gray(\`   Processing: \${timeoutStats.processing}\`));
}

db.close();

console.log(chalk.cyan('\\n💡 Run this script regularly to monitor system health'));
`;

writeFileSync('./monitoring-dashboard.js', dashboardScript);

console.log(chalk.green('✅ Created monitoring-dashboard.js'));

// * Create a quick fix script for common issues
const quickFixScript = `
/**
 * * Quick Fix Script
 * * Fixes common issues automatically
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🔧 Running Quick Fixes...\\n'));

// * Fix 1: Reset episodes with impossible timestamps
const corruptedTimestamps = db.prepare(\`
  SELECT id, title, season, episode
  FROM videos 
  WHERE status = 'downloading'
    AND started_at IS NOT NULL
    AND (julianday('now') - julianday(started_at)) > 24 * 365  -- More than 1 year
\`).all();

if (corruptedTimestamps.length > 0) {
  console.log(chalk.yellow(\`🔄 Fixing \${corruptedTimestamps.length} corrupted timestamps...\`));
  
  const resetQuery = db.prepare(\`
    UPDATE videos 
    SET status = 'queued', 
        download_progress = 0, 
        started_at = NULL, 
        completed_at = NULL, 
        error_message = NULL,
        updated_at = datetime('now')
    WHERE id IN (\${corruptedTimestamps.map(() => '?').join(',')})
  \`);
  
  resetQuery.run(...corruptedTimestamps.map(v => v.id));
  console.log(chalk.green(\`✅ Fixed \${corruptedTimestamps.length} corrupted timestamps\`));
}

// * Fix 2: Reset stuck episodes (>2 hours)
const stuckEpisodes = db.prepare(\`
  SELECT id, title, season, episode
  FROM videos 
  WHERE status = 'downloading'
    AND started_at IS NOT NULL
    AND (julianday('now') - julianday(started_at)) > 2/24  -- More than 2 hours
\`).all();

if (stuckEpisodes.length > 0) {
  console.log(chalk.yellow(\`🔄 Resetting \${stuckEpisodes.length} stuck episodes...\`));
  
  const resetQuery = db.prepare(\`
    UPDATE videos 
    SET status = 'queued', 
        download_progress = 0, 
        started_at = NULL, 
        completed_at = NULL, 
        error_message = NULL,
        updated_at = datetime('now')
    WHERE id IN (\${stuckEpisodes.map(() => '?').join(',')})
  \`);
  
  resetQuery.run(...stuckEpisodes.map(v => v.id));
  console.log(chalk.green(\`✅ Reset \${stuckEpisodes.length} stuck episodes\`));
}

// * Fix 3: Reset failed episodes with "No torrents found" errors
const noTorrentErrors = db.prepare(\`
  SELECT id, title, season, episode
  FROM videos 
  WHERE status = 'failed' 
    AND error_message LIKE '%No torrents found%'
    AND updated_at > datetime('now', '-24 hours')  -- Recent errors only
\`).all();

if (noTorrentErrors.length > 0) {
  console.log(chalk.yellow(\`🔄 Recovering \${noTorrentErrors.length} "No torrents found" errors...\`));
  
  const resetQuery = db.prepare(\`
    UPDATE videos 
    SET status = 'queued', 
        download_progress = 0, 
        started_at = NULL, 
        completed_at = NULL, 
        error_message = NULL,
        updated_at = datetime('now')
    WHERE id IN (\${noTorrentErrors.map(() => '?').join(',')})
  \`);
  
  resetQuery.run(...noTorrentErrors.map(v => v.id));
  console.log(chalk.green(\`✅ Recovered \${noTorrentErrors.length} failed episodes\`));
}

db.close();

console.log(chalk.green('\\n✅ Quick fixes complete!'));
`;

writeFileSync('./quick-fix.js', quickFixScript);

console.log(chalk.green('✅ Created quick-fix.js'));

console.log(chalk.cyan('\n🎉 Monitoring Setup Complete!'));
console.log(chalk.yellow('📋 Next Steps:'));
console.log(chalk.gray('1. Run: chmod +x add-cron-jobs.sh && ./add-cron-jobs.sh'));
console.log(chalk.gray('2. Run: node monitoring-dashboard.js (to check system status)'));
console.log(chalk.gray('3. Run: node quick-fix.js (to fix common issues)'));
console.log(chalk.gray('4. Monitor logs: tail -f /var/log/timeout-checker.log'));
console.log(chalk.gray('5. Check cron jobs: crontab -l'));




