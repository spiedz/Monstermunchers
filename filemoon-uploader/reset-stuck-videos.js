#!/usr/bin/env node

import 'dotenv/config';
import chalk from 'chalk';
import { getAllVideos, updateVideoStatus } from './src/database.js';

console.log(chalk.blue('🔄 Resetting stuck videos...\n'));

const downloading = getAllVideos({ status: 'downloading' });

console.log(chalk.cyan(`Found ${downloading.length} downloading videos\n`));

downloading.forEach(video => {
  console.log(chalk.yellow(`  Resetting: ${video.title} (ID: ${video.id})`));
  updateVideoStatus(video.id, 'queued', {
    download_progress: 0,
    file_path: null,
    message: 'Reset to queued after file matching bug fix'
  });
});

console.log(chalk.green(`\n✅ Reset ${downloading.length} videos to queued!\n`));


