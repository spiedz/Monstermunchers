#!/usr/bin/env node

/**
 * Clean up duplicate log entries
 */

import { readFileSync, writeFileSync } from 'fs';
import chalk from 'chalk';

console.log(chalk.blue('🧹 Cleaning duplicate logs...\n'));

// * Read logs database
const logsPath = './server/database/logs.json';
const logsData = JSON.parse(readFileSync(logsPath, 'utf8'));

console.log(chalk.cyan(`📊 Before: ${logsData.logs.length} total log entries\n`));

// * Group logs by video ID
const byVideo = {};
logsData.logs.forEach(log => {
  if (!byVideo[log.videoId]) byVideo[log.videoId] = [];
  byVideo[log.videoId].push(log);
});

Object.keys(byVideo).forEach(videoId => {
  const logs = byVideo[videoId];
  const beforeCount = logs.length;
  
  // * Remove consecutive duplicates (same type and message within 10 seconds)
  const cleaned = [];
  let lastLog = null;
  
  logs.forEach(log => {
    if (!lastLog) {
      cleaned.push(log);
      lastLog = log;
      return;
    }
    
    const timeDiff = new Date(log.timestamp) - new Date(lastLog.timestamp);
    const isDuplicate = 
      log.type === lastLog.type &&
      log.message === lastLog.message &&
      timeDiff < 10000; // Within 10 seconds
    
    if (!isDuplicate) {
      cleaned.push(log);
      lastLog = log;
    }
  });
  
  byVideo[videoId] = cleaned;
  
  if (beforeCount > cleaned.length) {
    console.log(chalk.yellow(`  Video ${videoId}: Removed ${beforeCount - cleaned.length} duplicate logs`));
  }
});

// * Flatten back into single array
const cleanedLogs = [];
Object.values(byVideo).forEach(logs => {
  cleanedLogs.push(...logs);
});

// * Sort by timestamp
cleanedLogs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

console.log(chalk.cyan(`\n📊 After: ${cleanedLogs.length} log entries\n`));
console.log(chalk.green(`✅ Removed ${logsData.logs.length - cleanedLogs.length} duplicate logs!\n`));

// * Save cleaned logs
logsData.logs = cleanedLogs;
writeFileSync(logsPath, JSON.stringify(logsData, null, 2));

console.log(chalk.blue('🎉 Logs cleaned successfully!\n'));


