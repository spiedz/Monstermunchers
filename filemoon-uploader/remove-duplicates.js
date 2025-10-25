#!/usr/bin/env node

/**
 * Remove duplicate videos (keeps the one with the highest progress/best status)
 */

import 'dotenv/config';
import chalk from 'chalk';
import { getAllVideos, deleteVideo } from './src/database.js';

console.log(chalk.blue('🔍 Scanning for duplicate videos...\n'));

// * Get all videos
const allVideos = getAllVideos({});

// * Group by title and type
const titleMap = {};
allVideos.forEach(v => {
  const key = `${v.title.toLowerCase().trim()}-${v.type || 'movie'}`;
  if (!titleMap[key]) titleMap[key] = [];
  titleMap[key].push(v);
});

// * Find duplicates
const duplicates = Object.keys(titleMap).filter(key => titleMap[key].length > 1);

if (duplicates.length === 0) {
  console.log(chalk.green('✅ No duplicates found!'));
  process.exit(0);
}

console.log(chalk.yellow(`⚠️  Found ${duplicates.length} titles with duplicates:\n`));

// * Status priority (higher is better)
const statusPriority = {
  'completed': 5,
  'uploading': 4,
  'downloading': 3,
  'queued': 2,
  'failed': 1
};

let totalDeleted = 0;

duplicates.forEach(key => {
  const videos = titleMap[key];
  const title = videos[0].title;
  
  console.log(chalk.cyan(`\n🎬 ${title} (${videos.length} copies):`));
  
  // * Sort by status priority, then by progress, then by ID
  videos.sort((a, b) => {
    const statusDiff = (statusPriority[b.status] || 0) - (statusPriority[a.status] || 0);
    if (statusDiff !== 0) return statusDiff;
    
    if (a.status === 'uploading' || a.status === 'downloading') {
      const progressA = a.status === 'uploading' ? a.upload_progress : a.download_progress;
      const progressB = b.status === 'uploading' ? b.upload_progress : b.download_progress;
      return progressB - progressA;
    }
    
    return a.id - b.id; // Keep oldest
  });
  
  // * Keep the first one (best status/progress), delete the rest
  const toKeep = videos[0];
  const toDelete = videos.slice(1);
  
  console.log(chalk.green(`   ✅ KEEPING: ID ${toKeep.id} - Status: ${toKeep.status} ${toKeep.filemoon_id ? `(Uploaded: ${toKeep.filemoon_id})` : ''}`));
  
  toDelete.forEach(v => {
    console.log(chalk.red(`   ❌ DELETING: ID ${v.id} - Status: ${v.status}`));
    deleteVideo(v.id);
    totalDeleted++;
  });
});

console.log(chalk.blue('\n' + '='.repeat(60)));
console.log(chalk.green(`\n✅ Removed ${totalDeleted} duplicate videos!`));
console.log(chalk.yellow(`📝 Kept the best copy of each title\n`));


