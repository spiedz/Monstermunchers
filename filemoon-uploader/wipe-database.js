import { readFileSync, writeFileSync } from 'fs';
import chalk from 'chalk';

const DB_PATH = './server/database/videos.json';
const LOGS_PATH = './server/database/logs.json';

console.log(chalk.red('🗑️  WIPING DATABASE...'));
console.log();

try {
  // * Read current database
  const db = JSON.parse(readFileSync(DB_PATH, 'utf8'));
  
  console.log(chalk.yellow(`Current database has ${db.videos.length} videos`));
  console.log();
  
  // * Wipe all videos
  db.videos = [];
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  console.log(chalk.green('✅ All videos removed from database'));
  
  // * Wipe logs
  try {
    const logs = JSON.parse(readFileSync(LOGS_PATH, 'utf8'));
    const logCount = logs.logs ? logs.logs.length : 0;
    console.log(chalk.yellow(`Current logs has ${logCount} entries`));
    
    logs.logs = [];
    writeFileSync(LOGS_PATH, JSON.stringify(logs, null, 2));
    console.log(chalk.green('✅ All logs removed'));
  } catch (error) {
    console.log(chalk.yellow('⚠️  Logs file not found or empty - creating fresh'));
    writeFileSync(LOGS_PATH, JSON.stringify({ logs: [] }, null, 2));
    console.log(chalk.green('✅ Fresh logs file created'));
  }
  
  console.log();
  console.log(chalk.cyan('🎯 Database wiped clean - ready for fresh start!'));
  
} catch (error) {
  console.error(chalk.red('❌ Error:'), error.message);
  process.exit(1);
}

