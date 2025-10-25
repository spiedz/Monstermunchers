/**
 * * Simple Timeout Fix
 * * Implements basic timeout prevention without complex database changes
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🛡️ Implementing Simple Timeout Prevention...\n'));

// * Create a simple timeout monitoring table
console.log(chalk.yellow('📊 Creating timeout monitoring table...'));

db.exec(`
  CREATE TABLE IF NOT EXISTS timeout_monitoring (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id INTEGER NOT NULL,
    status TEXT NOT NULL,
    started_at TEXT NOT NULL,
    timeout_minutes INTEGER DEFAULT 30,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (video_id) REFERENCES videos (id)
  )
`);

// * Create index for faster lookups
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_timeout_video_id ON timeout_monitoring (video_id);
  CREATE INDEX IF NOT EXISTS idx_timeout_status ON timeout_monitoring (status);
`);

console.log(chalk.green('✅ Timeout monitoring table created'));

// * Create timeout checker script
const timeoutCheckerScript = `
/**
 * * Timeout Checker Service
 * * Runs every 5 minutes to check for timed out videos
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('⏰ Checking for timed out videos...'));

// * Timeout configuration
const TIMEOUTS = {
  downloading: 30,  // 30 minutes
  uploading: 60,    // 60 minutes  
  processing: 15    // 15 minutes
};

const MAX_RETRIES = 3;

// * Find timed out videos
const timedOutVideos = db.prepare(\`
  SELECT tm.video_id, tm.status, tm.started_at, tm.retry_count, tm.max_retries,
         v.title, v.season, v.episode, v.download_progress
  FROM timeout_monitoring tm
  JOIN videos v ON tm.video_id = v.id
  WHERE tm.status = v.status  -- Make sure status hasn't changed
    AND datetime('now') > datetime(tm.started_at, '+' || tm.timeout_minutes || ' minutes')
\`).all();

if (timedOutVideos.length === 0) {
  console.log(chalk.green('✅ No timed out videos found'));
  db.close();
  process.exit(0);
}

console.log(chalk.yellow(\`🚨 Found \${timedOutVideos.length} timed out videos:\`));

timedOutVideos.forEach(video => {
  const startTime = new Date(video.started_at).getTime();
  const now = Date.now();
  const minutesElapsed = ((now - startTime) / (1000 * 60)).toFixed(1);
  
  console.log(chalk.red(\`   \${video.title} S\${video.season}E\${video.episode}: \${minutesElapsed}m (\${video.download_progress}%)\`));
  
  // * Check if we should retry or mark as failed
  if (video.retry_count < video.max_retries) {
    // * Retry the video
    console.log(chalk.yellow(\`   🔄 Retrying \${video.title} S\${video.season}E\${video.episode} (attempt \${video.retry_count + 1}/\${video.max_retries})\`));
    
    // * Reset video to queued status
    db.prepare(\`
      UPDATE videos 
      SET status = 'queued', 
          download_progress = 0, 
          started_at = NULL, 
          completed_at = NULL, 
          error_message = NULL,
          updated_at = datetime('now')
      WHERE id = ?
    \`).run(video.video_id);
    
    // * Update retry count
    db.prepare(\`
      UPDATE timeout_monitoring 
      SET retry_count = retry_count + 1,
          started_at = datetime('now'),
          last_check = datetime('now')
      WHERE video_id = ?
    \`).run(video.video_id);
    
  } else {
    // * Mark as failed
    console.log(chalk.red(\`   ❌ Marking \${video.title} S\${video.season}E\${video.episode} as failed (max retries exceeded)\`));
    
    db.prepare(\`
      UPDATE videos 
      SET status = 'failed', 
          error_message = 'Timeout: Exceeded maximum retry attempts',
          updated_at = datetime('now')
      WHERE id = ?
    \`).run(video.video_id);
    
    // * Remove from timeout monitoring
    db.prepare('DELETE FROM timeout_monitoring WHERE video_id = ?').run(video.video_id);
  }
});

db.close();
console.log(chalk.green('✅ Timeout check complete'));
`;

// * Save timeout checker script
import { writeFileSync } from 'fs';
writeFileSync('./timeout-checker.js', timeoutCheckerScript);

console.log(chalk.green('✅ Timeout checker script created'));

// * Create error recovery script
const errorRecoveryScript = `
/**
 * * Error Recovery System
 * * Automatically recovers from common errors
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🔧 Running error recovery...'));

// * Find videos with "No torrents found" errors
const noTorrentErrors = db.prepare(\`
  SELECT id, title, season, episode, error_message, updated_at
  FROM videos 
  WHERE status = 'failed' 
    AND error_message LIKE '%No torrents found%'
    AND updated_at > datetime('now', '-1 hour')  -- Recent errors only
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
  console.log(chalk.green(\`✅ Reset \${noTorrentErrors.length} videos to queued status\`));
}

// * Find videos with impossible timestamps
const corruptedTimestamps = db.prepare(\`
  SELECT id, title, season, episode, started_at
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

db.close();
console.log(chalk.green('✅ Error recovery complete'));
`;

writeFileSync('./error-recovery.js', errorRecoveryScript);

console.log(chalk.green('✅ Error recovery script created'));

// * Create cron job setup
console.log(chalk.yellow('\n⏰ Setting up automated monitoring...'));

const cronSetup = `
# Add these to your crontab (crontab -e):

# Check for timeouts every 5 minutes
*/5 * * * * cd /root/filemoon-uploader && node timeout-checker.js >> /var/log/timeout-checker.log 2>&1

# Run error recovery every hour
0 * * * * cd /root/filemoon-uploader && node error-recovery.js >> /var/log/error-recovery.log 2>&1

# Clean up old timeout monitoring records daily
0 2 * * * cd /root/filemoon-uploader && node -e "const db = require('better-sqlite3')('./server/database/videos.db'); db.prepare('DELETE FROM timeout_monitoring WHERE created_at < datetime(\"now\", \"-7 days\")').run(); db.close();" >> /var/log/timeout-cleanup.log 2>&1
`;

writeFileSync('./cron-setup.txt', cronSetup);

console.log(chalk.green('✅ Cron setup instructions saved to cron-setup.txt'));

// * Test the timeout checker
console.log(chalk.yellow('\n🧪 Testing timeout checker...'));

// * Run the timeout checker
import { exec } from 'child_process';
exec('node timeout-checker.js', (error, stdout, stderr) => {
  if (error) {
    console.log(chalk.red('❌ Timeout checker test failed:'), error.message);
  } else {
    console.log(chalk.green('✅ Timeout checker test passed'));
    console.log(stdout);
  }
});

db.close();

console.log(chalk.cyan('\n🎉 Simple Timeout System Implemented!'));
console.log(chalk.yellow('📋 Next Steps:'));
console.log(chalk.gray('1. Run: node timeout-checker.js (to test timeout detection)'));
console.log(chalk.gray('2. Run: node error-recovery.js (to recover from errors)'));
console.log(chalk.gray('3. Set up cron jobs from cron-setup.txt'));
console.log(chalk.gray('4. Monitor logs for any issues'));
