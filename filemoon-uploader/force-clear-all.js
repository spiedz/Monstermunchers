/**
 * * Force Clear All Episodes
 * * Completely clears the database and resets everything
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🗑️ Force Clearing All Episodes...\n'));

// * Get total count before clearing
const totalBefore = db.prepare('SELECT COUNT(*) as count FROM videos').get();
console.log(chalk.yellow(`📊 Total episodes before: ${totalBefore.count}`));

// * Get status breakdown before clearing
const statusBefore = db.prepare(`
  SELECT status, COUNT(*) as count
  FROM videos 
  GROUP BY status
  ORDER BY status
`).all();

console.log(chalk.yellow('📊 Status breakdown before:'));
statusBefore.forEach(row => {
  console.log(chalk.red(`   ${row.status}: ${row.count}`));
});

// * Clear ALL episodes (including completed ones)
console.log(chalk.cyan('\n🔧 Clearing ALL episodes from database...'));

const deleteAll = db.prepare('DELETE FROM videos');
const result = deleteAll.run();
console.log(chalk.green(`✅ Removed ${result.changes} episodes`));

// * Clear any other related tables
try {
  const clearLogs = db.prepare('DELETE FROM logs');
  const logsResult = clearLogs.run();
  console.log(chalk.gray(`🧹 Cleared ${logsResult.changes} log entries`));
} catch (error) {
  console.log(chalk.gray('🧹 No logs table to clear'));
}

try {
  const clearTimeout = db.prepare('DELETE FROM timeout_monitoring');
  const timeoutResult = clearTimeout.run();
  console.log(chalk.gray(`🧹 Cleared ${timeoutResult.changes} timeout records`));
} catch (error) {
  console.log(chalk.gray('🧹 No timeout monitoring table to clear'));
}

// * Get final count
const totalAfter = db.prepare('SELECT COUNT(*) as count FROM videos').get();
console.log(chalk.cyan(`\n📊 Total episodes after: ${totalAfter.count}`));

// * Verify database is empty
const remaining = db.prepare('SELECT COUNT(*) as count FROM videos').get();
if (remaining.count === 0) {
  console.log(chalk.green('✅ Database is completely empty!'));
} else {
  console.log(chalk.red(`❌ Database still has ${remaining.count} episodes!`));
}

db.close();

console.log(chalk.green('\n🎉 All episodes have been completely removed!'));
console.log(chalk.yellow('💡 The database is now empty and ready for fresh content.'));




