#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const config = {
  backupDir: path.join(__dirname, '..', 'server', 'database', 'backups'),
  databasePath: path.join(__dirname, '..', 'server', 'database', 'videos.db'),
  logFile: path.join(__dirname, '..', 'logs', 'backup.log'),
  emailEnabled: false, // Set to true and configure email settings if needed
  slackEnabled: false  // Set to true and configure Slack webhook if needed
};

function checkBackupHealth() {
  console.log('🏥 Backup Health Check');
  console.log('─'.repeat(50));

  // Check if backup directory exists
  if (!fs.existsSync(config.backupDir)) {
    console.log('❌ Backup directory does not exist');
    return { status: 'critical', issues: ['Backup directory missing'] };
  }

  // Get backup files
  const files = fs.readdirSync(config.backupDir)
    .filter(file => file.startsWith('videos-') && file.endsWith('.db'))
    .map(file => {
      const filePath = path.join(config.backupDir, file);
      const stats = fs.statSync(filePath);
      return {
        name: file,
        size: stats.size,
        created: stats.mtime,
        ageHours: (Date.now() - stats.mtime.getTime()) / (1000 * 60 * 60)
      };
    })
    .sort((a, b) => b.created - a.created);

  const issues = [];
  let status = 'healthy';

  // Check if we have any backups
  if (files.length === 0) {
    console.log('❌ No backups found');
    return { status: 'critical', issues: ['No backups exist'] };
  }

  console.log(`📊 Found ${files.length} backup files`);

  // Check most recent backup age
  const latestBackup = files[0];
  const hoursSinceLastBackup = latestBackup.ageHours;

  if (hoursSinceLastBackup > 25) {
    console.log(`❌ Most recent backup is ${Math.round(hoursSinceLastBackup)} hours old`);
    issues.push(`No backup in 24+ hours (${Math.round(hoursSinceLastBackup)}h)`);
    status = 'critical';
  } else if (hoursSinceLastBackup > 2) {
    console.log(`⚠️  Most recent backup is ${Math.round(hoursSinceLastBackup)} hours old`);
    issues.push(`No backup in 2+ hours (${Math.round(hoursSinceLastBackup)}h)`);
    status = 'warning';
  } else {
    console.log(`✅ Most recent backup: ${Math.round(hoursSinceLastBackup)} hours ago`);
  }

  // Check backup sizes
  const avgSize = files.reduce((sum, f) => sum + f.size, 0) / files.length;
  const sizeVariation = Math.abs(latestBackup.size - avgSize) / avgSize;

  if (sizeVariation > 0.5) {
    console.log(`⚠️  Latest backup size varies significantly from average`);
    issues.push('Backup size anomaly detected');
    if (status !== 'critical') status = 'warning';
  }

  // Check database file integrity
  try {
    const dbStats = fs.statSync(config.databasePath);
    console.log(`✅ Database file exists (${(dbStats.size / 1024 / 1024).toFixed(2)} MB)`);

    if (latestBackup.size < dbStats.size * 0.8) {
      console.log(`⚠️  Latest backup seems small compared to database`);
      issues.push('Backup may be incomplete');
      if (status !== 'critical') status = 'warning';
    }
  } catch (error) {
    console.log(`❌ Cannot read database file: ${error.message}`);
    issues.push('Database file inaccessible');
    status = 'critical';
  }

  // Check recent backup logs
  if (fs.existsSync(config.logFile)) {
    try {
      const logContent = fs.readFileSync(config.logFile, 'utf8');
      const recentLogs = logContent.split('\n').slice(-10);
      const hasRecentSuccess = recentLogs.some(line => line.includes('✅ Backup created'));

      if (!hasRecentSuccess) {
        console.log(`⚠️  No recent successful backup logs found`);
        issues.push('Recent backup failures detected');
        if (status !== 'critical') status = 'warning';
      } else {
        console.log(`✅ Recent backup logs show success`);
      }
    } catch (error) {
      console.log(`⚠️  Cannot read backup logs: ${error.message}`);
    }
  }

  // Summary
  console.log('─'.repeat(50));
  console.log(`🏥 Overall Status: ${status.toUpperCase()}`);

  if (issues.length > 0) {
    console.log(`⚠️  Issues Found (${issues.length}):`);
    issues.forEach(issue => console.log(`   - ${issue}`));
  } else {
    console.log(`✅ All checks passed`);
  }

  return { status, issues, backupCount: files.length, latestBackup };
}

function sendAlert(status, issues) {
  if (status === 'healthy') return;

  const message = {
    status: status,
    issues: issues,
    timestamp: new Date().toISOString(),
    server: 'monstermunchers.xyz'
  };

  // Here you could add email or Slack notifications
  console.log(`🚨 ALERT: ${status.toUpperCase()} - ${issues.join(', ')}`);
}

function showBackupStats() {
  const files = fs.readdirSync(config.backupDir)
    .filter(file => file.startsWith('videos-') && file.endsWith('.db'))
    .sort()
    .reverse();

  console.log('\n📈 Backup Statistics:');
  console.log('─'.repeat(50));

  if (files.length === 0) {
    console.log('No backups found');
    return;
  }

  const totalSize = files.reduce((sum, file) => {
    const filePath = path.join(config.backupDir, file);
    return sum + fs.statSync(filePath).size;
  }, 0);

  const oldest = files[files.length - 1];
  const oldestPath = path.join(config.backupDir, oldest);
  const oldestAge = (Date.now() - fs.statSync(oldestPath).mtime.getTime()) / (1000 * 60 * 60 * 24);

  console.log(`Total Backups:        ${files.length}`);
  console.log(`Total Storage Used:   ${(totalSize / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Oldest Backup:        ${Math.round(oldestAge)} days ago`);
  console.log(`Backup Directory:     ${config.backupDir}`);

  // Backup frequency analysis
  const last24h = files.filter(file => {
    const filePath = path.join(config.backupDir, file);
    const age = (Date.now() - fs.statSync(filePath).mtime.getTime()) / (1000 * 60 * 60);
    return age <= 24;
  }).length;

  const last7d = files.filter(file => {
    const filePath = path.join(config.backupDir, file);
    const age = (Date.now() - fs.statSync(filePath).mtime.getTime()) / (1000 * 60 * 60 * 24);
    return age <= 7;
  }).length;

  console.log(`Last 24 hours:        ${last24h} backups`);
  console.log(`Last 7 days:          ${last7d} backups`);
}

// Main execution
const result = checkBackupHealth();
showBackupStats();

if (result.status !== 'healthy') {
  sendAlert(result.status, result.issues);
  process.exit(1); // Exit with error code for monitoring systems
}

console.log('\n✅ Backup system is healthy!');