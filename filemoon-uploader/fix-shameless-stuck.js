/**
 * * Fix Stuck Shameless Episodes
 * * Reset corrupted database entries and stuck episodes
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🔧 Fixing Stuck Shameless Episodes...\n'));

// * Find episodes with impossible timestamps (corrupted data)
const corruptedEpisodes = db.prepare(`
  SELECT id, title, season, episode, status, started_at, download_progress
  FROM videos 
  WHERE title LIKE '%Shameless%' 
    AND started_at IS NOT NULL
    AND (julianday('now') - julianday(started_at)) > 24 * 365  -- More than 1 year ago
`).all();

console.log(chalk.yellow(`🚨 Found ${corruptedEpisodes.length} episodes with corrupted timestamps:\n`));

corruptedEpisodes.forEach(ep => {
  const startTime = new Date(ep.started_at).getTime();
  const now = Date.now();
  const hoursElapsed = ((now - startTime) / (1000 * 60 * 60)).toFixed(1);
  
  console.log(chalk.red(`   S${ep.season}E${ep.episode}: ${hoursElapsed}h (${ep.download_progress}%)`));
});

// * Find stuck episodes (downloading for more than 2 hours)
const stuckEpisodes = db.prepare(`
  SELECT id, title, season, episode, status, started_at, download_progress
  FROM videos 
  WHERE title LIKE '%Shameless%' 
    AND status = 'downloading'
    AND started_at IS NOT NULL
    AND (julianday('now') - julianday(started_at)) > 2/24  -- More than 2 hours
`).all();

console.log(chalk.yellow(`\n⏳ Found ${stuckEpisodes.length} stuck episodes (>2h):\n`));

stuckEpisodes.forEach(ep => {
  const startTime = new Date(ep.started_at).getTime();
  const now = Date.now();
  const hoursElapsed = ((now - startTime) / (1000 * 60 * 60)).toFixed(1);
  
  console.log(chalk.yellow(`   S${ep.season}E${ep.episode}: ${hoursElapsed}h (${ep.download_progress}%)`));
});

// * Find failed episodes
const failedEpisodes = db.prepare(`
  SELECT id, title, season, episode, status, error_message
  FROM videos 
  WHERE title LIKE '%Shameless%' 
    AND status = 'failed'
`).all();

console.log(chalk.yellow(`\n❌ Found ${failedEpisodes.length} failed episodes:\n`));

failedEpisodes.forEach(ep => {
  console.log(chalk.red(`   S${ep.season}E${ep.episode}: ${ep.error_message}`));
});

// * Ask for confirmation
const totalToFix = corruptedEpisodes.length + stuckEpisodes.length + failedEpisodes.length;

if (totalToFix === 0) {
  console.log(chalk.green('✅ No episodes need fixing!'));
  db.close();
  process.exit(0);
}

console.log(chalk.cyan(`\n🔧 Will reset ${totalToFix} episodes to 'queued' status...`));

// * Reset corrupted episodes
if (corruptedEpisodes.length > 0) {
  console.log(chalk.yellow('\n🔄 Resetting corrupted episodes...'));
  
  const resetCorrupted = db.prepare(`
    UPDATE videos 
    SET status = 'queued', 
        download_progress = 0, 
        started_at = NULL, 
        completed_at = NULL, 
        error_message = NULL,
        updated_at = datetime('now')
    WHERE id IN (${corruptedEpisodes.map(() => '?').join(',')})
  `);
  
  resetCorrupted.run(...corruptedEpisodes.map(ep => ep.id));
  console.log(chalk.green(`✅ Reset ${corruptedEpisodes.length} corrupted episodes`));
}

// * Reset stuck episodes
if (stuckEpisodes.length > 0) {
  console.log(chalk.yellow('\n🔄 Resetting stuck episodes...'));
  
  const resetStuck = db.prepare(`
    UPDATE videos 
    SET status = 'queued', 
        download_progress = 0, 
        started_at = NULL, 
        completed_at = NULL, 
        error_message = NULL,
        updated_at = datetime('now')
    WHERE id IN (${stuckEpisodes.map(() => '?').join(',')})
  `);
  
  resetStuck.run(...stuckEpisodes.map(ep => ep.id));
  console.log(chalk.green(`✅ Reset ${stuckEpisodes.length} stuck episodes`));
}

// * Reset failed episodes
if (failedEpisodes.length > 0) {
  console.log(chalk.yellow('\n🔄 Resetting failed episodes...'));
  
  const resetFailed = db.prepare(`
    UPDATE videos 
    SET status = 'queued', 
        download_progress = 0, 
        started_at = NULL, 
        completed_at = NULL, 
        error_message = NULL,
        updated_at = datetime('now')
    WHERE id IN (${failedEpisodes.map(() => '?').join(',')})
  `);
  
  resetFailed.run(...failedEpisodes.map(ep => ep.id));
  console.log(chalk.green(`✅ Reset ${failedEpisodes.length} failed episodes`));
}

// * Show final status
console.log(chalk.cyan('\n📊 Final Status:'));
const finalStatus = db.prepare(`
  SELECT status, COUNT(*) as count
  FROM videos 
  WHERE title LIKE '%Shameless%'
  GROUP BY status
  ORDER BY status
`).all();

finalStatus.forEach(row => {
  const color = row.status === 'completed' ? 'green' : 
                row.status === 'queued' ? 'blue' : 
                row.status === 'downloading' ? 'yellow' : 'red';
  console.log(chalk[color](`   ${row.status}: ${row.count}`));
});

db.close();

console.log(chalk.green('\n✅ All stuck episodes have been reset to queued status!'));
console.log(chalk.yellow('💡 The system will now retry these episodes from the beginning.'));




