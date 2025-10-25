/**
 * * Clear All Queue and Active Downloads
 * * Removes all queued, downloading, uploading, processing, and failed episodes
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🗑️ Clearing All Queue and Active Downloads...\n'));

// * Get counts before clearing
const beforeCounts = db.prepare(`
  SELECT status, COUNT(*) as count
  FROM videos 
  WHERE status IN ('queued', 'downloading', 'uploading', 'processing', 'failed')
  GROUP BY status
`).all();

console.log(chalk.yellow('📊 Episodes to Remove:'));
beforeCounts.forEach(row => {
  console.log(chalk.red(`   ${row.status}: ${row.count}`));
});

const totalToRemove = beforeCounts.reduce((sum, row) => sum + row.count, 0);

if (totalToRemove === 0) {
  console.log(chalk.green('✅ No episodes to remove!'));
  db.close();
  process.exit(0);
}

console.log(chalk.cyan(`\n🔧 Removing ${totalToRemove} episodes...`));

// * Remove all non-completed episodes
const deleteQuery = db.prepare(`
  DELETE FROM videos 
  WHERE status IN ('queued', 'downloading', 'uploading', 'processing', 'failed')
`);

const result = deleteQuery.run();
console.log(chalk.green(`✅ Removed ${result.changes} episodes`));

// * Get counts after clearing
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

// * Clear any timeout monitoring records
try {
  const clearTimeout = db.prepare(`DELETE FROM timeout_monitoring`);
  const timeoutResult = clearTimeout.run();
  console.log(chalk.gray(`\n🧹 Cleared ${timeoutResult.changes} timeout monitoring records`));
} catch (error) {
  // Table might not exist, that's okay
  console.log(chalk.gray('\n🧹 No timeout monitoring records to clear'));
}

db.close();

console.log(chalk.green('\n🎉 All queue and active downloads have been cleared!'));
console.log(chalk.yellow('💡 Only completed episodes remain in the database.'));




