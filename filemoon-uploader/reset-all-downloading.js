/**
 * * Reset All Downloading and Failed Episodes
 * * Resets all downloading, uploading, processing, and failed episodes to queued
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🔄 Resetting All Downloading and Failed Episodes...\n'));

// * Get counts before reset
const beforeCounts = db.prepare(`
  SELECT status, COUNT(*) as count
  FROM videos 
  WHERE status IN ('downloading', 'uploading', 'processing', 'failed')
  GROUP BY status
`).all();

console.log(chalk.yellow('📊 Episodes to Reset:'));
beforeCounts.forEach(row => {
  console.log(chalk.red(`   ${row.status}: ${row.count}`));
});

const totalToReset = beforeCounts.reduce((sum, row) => sum + row.count, 0);

if (totalToReset === 0) {
  console.log(chalk.green('✅ No episodes need resetting!'));
  db.close();
  process.exit(0);
}

console.log(chalk.cyan(`\n🔧 Resetting ${totalToReset} episodes to queued status...`));

// * Reset all downloading, uploading, processing, and failed episodes
const resetQuery = db.prepare(`
  UPDATE videos 
  SET status = 'queued', 
      download_progress = 0, 
      started_at = NULL, 
      completed_at = NULL, 
      error_message = NULL,
      updated_at = datetime('now')
  WHERE status IN ('downloading', 'uploading', 'processing', 'failed')
`);

const result = resetQuery.run();
console.log(chalk.green(`✅ Reset ${result.changes} episodes`));

// * Get counts after reset
const afterCounts = db.prepare(`
  SELECT status, COUNT(*) as count
  FROM videos 
  GROUP BY status
  ORDER BY status
`).all();

console.log(chalk.cyan('\n📊 Final Status:'));
afterCounts.forEach(row => {
  const color = row.status === 'completed' ? 'green' : 
                row.status === 'queued' ? 'blue' : 
                row.status === 'downloading' ? 'yellow' : 
                row.status === 'uploading' ? 'cyan' : 'red';
  console.log(chalk[color](`   ${row.status}: ${row.count}`));
});

// * Clear timeout monitoring for reset episodes
const clearTimeout = db.prepare(`
  DELETE FROM timeout_monitoring 
  WHERE video_id IN (
    SELECT id FROM videos 
    WHERE status = 'queued' 
      AND updated_at > datetime('now', '-1 minute')
  )
`);

const timeoutResult = clearTimeout.run();
console.log(chalk.gray(`\n🧹 Cleared ${timeoutResult.changes} timeout monitoring records`));

db.close();

console.log(chalk.green('\n🎉 All downloading and failed episodes have been reset to queued!'));
console.log(chalk.yellow('💡 The system will now retry these episodes from the beginning.'));




