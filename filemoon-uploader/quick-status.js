#!/usr/bin/env node

import 'dotenv/config';
import chalk from 'chalk';
import { getAllVideos } from './src/database.js';

console.log(chalk.blue('📊 Quick System Status\n'));
console.log(chalk.blue('='.repeat(60)));

const allVideos = getAllVideos({});
console.log(chalk.cyan(`\n📹 Total Videos: ${allVideos.length}\n`));

// * Group by status
const byStatus = {};
allVideos.forEach(v => {
  if (!byStatus[v.status]) byStatus[v.status] = [];
  byStatus[v.status].push(v);
});

Object.keys(byStatus).forEach(status => {
  const count = byStatus[status].length;
  const emoji = {
    'queued': '⏳',
    'downloading': '⬇️',
    'uploading': '⬆️',
    'completed': '✅',
    'failed': '❌'
  }[status] || '❓';
  
  console.log(chalk.yellow(`${emoji} ${status.toUpperCase()}: ${count}`));
  
  byStatus[status].forEach(v => {
    let info = `   • ${v.title} (ID: ${v.id})`;
    
    if (status === 'downloading') {
      info += ` - ${(v.download_progress * 100).toFixed(1)}%`;
      if (v.torrent_hash) {
        info += ` - Hash: ${v.torrent_hash.substring(0, 12)}...`;
      }
    } else if (status === 'uploading') {
      info += ` - ${(v.upload_progress * 100).toFixed(1)}%`;
    } else if (status === 'completed') {
      info += ` - ${v.filemoon_id || 'No ID'}`;
    }
    
    console.log(chalk.gray(info));
  });
  console.log('');
});

console.log(chalk.blue('='.repeat(60)));
console.log(chalk.green('\n✅ Done!\n'));


