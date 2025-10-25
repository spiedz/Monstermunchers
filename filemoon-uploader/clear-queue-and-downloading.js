import { readFileSync, writeFileSync } from 'fs';
import chalk from 'chalk';

const DB_PATH = './server/database/videos.json';

console.log(chalk.red('🗑️  CLEARING QUEUE AND DOWNLOADING VIDEOS...'));
console.log();

const db = JSON.parse(readFileSync(DB_PATH, 'utf8'));

console.log(chalk.yellow(`Current: ${db.videos.length} videos`));
console.log();

// * Count by status
const downloading = db.videos.filter(v => v.status === 'downloading');
const queued = db.videos.filter(v => v.status === 'queued');

console.log(chalk.cyan(`📥 Downloading: ${downloading.length}`));
downloading.forEach(v => console.log(`   - ${v.title} (ID: ${v.id})`));

console.log(chalk.cyan(`\n⏳ Queued: ${queued.length}`));
queued.forEach(v => console.log(`   - ${v.title} (ID: ${v.id})`));

console.log();

// * Remove them
const before = db.videos.length;
db.videos = db.videos.filter(v => v.status !== 'downloading' && v.status !== 'queued');

writeFileSync(DB_PATH, JSON.stringify(db, null, 2));

console.log(chalk.green(`✅ Removed ${before - db.videos.length} videos`));
console.log(chalk.green(`✅ Remaining: ${db.videos.length} videos`));
console.log();
console.log(chalk.cyan('🎯 Database cleaned! Restart PM2 to apply.'));


