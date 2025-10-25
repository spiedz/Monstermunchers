import { readFileSync, writeFileSync } from 'fs';
import chalk from 'chalk';

const DB_PATH = './server/database/videos.json';

console.log(chalk.red('🔧 RESETTING STUCK OLD VIDEOS...'));
console.log();

const db = JSON.parse(readFileSync(DB_PATH, 'utf8'));

console.log(chalk.yellow(`Current: ${db.videos.length} videos`));
console.log();

// * Remove videos 11, 12, 13 (the stuck ones from before)
const before = db.videos.length;
db.videos = db.videos.filter(v => ![11, 12, 13].includes(v.id));

console.log(chalk.green(`Removed ${before - db.videos.length} stuck videos (IDs: 11, 12, 13)`));
console.log(chalk.green(`Remaining: ${db.videos.length} videos (the 5 completed ones)`));
console.log();

writeFileSync(DB_PATH, JSON.stringify(db, null, 2));

console.log(chalk.cyan('✅ Database updated!'));
console.log(chalk.cyan('Now restart PM2 to apply changes'));


