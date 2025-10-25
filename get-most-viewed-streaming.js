#!/usr/bin/env node

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Script to find the most viewed movies/series from streaming website access logs
 * Analyzes Nginx access logs on the streaming server (46.62.199.210)
 */

const STREAMING_SERVER = '46.62.199.210';
const API_BASE_URL = 'http://91.98.78.170:3001/api';

// * Configuration - adjust these paths based on your server setup
const NGINX_LOG_PATH = '/var/log/nginx/access.log';
const NGINX_ERROR_LOG_PATH = '/var/log/nginx/error.log';
const BACKUP_LOG_PATH = '/var/log/nginx/access.log.1';

console.log('🎬 Most Viewed Movies/Series - Past Week Analysis');
console.log('🌐 Streaming Server:', STREAMING_SERVER);
console.log('📅 Analyzing logs for the past 7 days...');
console.log('');

// * Get date range for past week
const today = new Date();
const oneWeekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

console.log('📅 Date Range:', oneWeekAgo.toISOString().split('T')[0], 'to', today.toISOString().split('T')[0]);
console.log('');

/**
 * Parse Nginx log line to extract relevant information
 * Expected format: IP - - [timestamp] "method path protocol" status size "referer" "user-agent"
 */
function parseLogLine(line) {
  const regex = /^(\S+) - - \[([^\]]+)\] "(\S+) (\S+) (\S+)" (\d+) (\S+) "([^"]*)" "([^"]*)"$/;
  const match = line.match(regex);
  
  if (!match) return null;
  
  const [, ip, timestamp, method, path, protocol, status, size, referer, userAgent] = match;
  
  return {
    ip,
    timestamp: new Date(timestamp.replace(':', ' ')),
    method,
    path,
    protocol,
    status: parseInt(status),
    size: parseInt(size) || 0,
    referer,
    userAgent
  };
}

/**
 * Extract video ID from URL path
 * Supports patterns like: /watch/123, /api/videos/123, /player/123
 */
function extractVideoId(path) {
  // * Match patterns like /watch/123, /api/videos/123, /player/123
  const match = path.match(/\/(?:watch|api\/videos|player)\/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

/**
 * Get video metadata from FileMoon API
 */
async function getVideoMetadata(videoId) {
  try {
    // * Note: You'll need to replace with your actual API key
    const API_KEY = process.env.FILEMOON_API_KEY || 'YOUR_API_KEY_HERE';
    
    const response = await fetch(`${API_BASE_URL}/videos/${videoId}`, {
      headers: {
        'X-API-Key': API_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      return null;
    }
    
    return await response.json();
  } catch (error) {
    console.warn(`⚠️  Failed to fetch metadata for video ${videoId}:`, error.message);
    return null;
  }
}

/**
 * Analyze access logs to find most viewed content
 */
async function analyzeAccessLogs() {
  console.log('📊 Analyzing access logs...');
  
  // * Try to get logs from the streaming server
  // * Note: You'll need SSH access to the streaming server
  let logContent = '';
  
  try {
    console.log('🔍 Fetching logs from streaming server...');
    
    // * Command to get logs from past week
    const logCommand = `ssh root@${STREAMING_SERVER} "grep '$(date -d '7 days ago' '+%d/%b/%Y')\\|$(date -d '6 days ago' '+%d/%b/%Y')\\|$(date -d '5 days ago' '+%d/%b/%Y')\\|$(date -d '4 days ago' '+%d/%b/%Y')\\|$(date -d '3 days ago' '+%d/%b/%Y')\\|$(date -d '2 days ago' '+%d/%b/%Y')\\|$(date -d '1 day ago' '+%d/%b/%Y')\\|$(date '+%d/%b/%Y')' ${NGINX_LOG_PATH} ${BACKUP_LOG_PATH} 2>/dev/null | grep -E '(GET /watch/|GET /api/videos/|GET /player/)' | head -10000"`;
    
    logContent = execSync(logCommand, { encoding: 'utf8', timeout: 30000 });
    console.log(`✅ Retrieved ${logContent.split('\n').length} log entries`);
    
  } catch (error) {
    console.error('❌ Failed to fetch logs from streaming server:', error.message);
    console.log('💡 Alternative: Run this script directly on the streaming server');
    console.log('💡 Or provide log file path as argument');
    
    // * Try to read local log file if provided as argument
    const logFile = process.argv[2];
    if (logFile && fs.existsSync(logFile)) {
      console.log(`📁 Reading local log file: ${logFile}`);
      logContent = fs.readFileSync(logFile, 'utf8');
    } else {
      console.log('❌ No log source available');
      return;
    }
  }
  
  if (!logContent.trim()) {
    console.log('❌ No log data found');
    return;
  }
  
  // * Parse logs and count views
  const viewCounts = new Map();
  const logLines = logContent.trim().split('\n');
  
  console.log(`📊 Processing ${logLines.length} log entries...`);
  
  for (const line of logLines) {
    const logEntry = parseLogLine(line);
    if (!logEntry) continue;
    
    // * Filter for successful requests (2xx status codes)
    if (logEntry.status < 200 || logEntry.status >= 300) continue;
    
    // * Filter for video-related paths
    const videoId = extractVideoId(logEntry.path);
    if (!videoId) continue;
    
    // * Count views (unique IP per video per day)
    const dateKey = logEntry.timestamp.toISOString().split('T')[0];
    const uniqueKey = `${videoId}-${logEntry.ip}-${dateKey}`;
    
    if (!viewCounts.has(videoId)) {
      viewCounts.set(videoId, {
        videoId,
        totalViews: 0,
        uniqueViewers: new Set(),
        lastAccess: logEntry.timestamp,
        paths: new Set()
      });
    }
    
    const stats = viewCounts.get(videoId);
    stats.totalViews++;
    stats.uniqueViewers.add(uniqueKey);
    stats.lastAccess = logEntry.timestamp > stats.lastAccess ? logEntry.timestamp : stats.lastAccess;
    stats.paths.add(logEntry.path);
  }
  
  console.log(`✅ Found ${viewCounts.size} unique videos with views`);
  console.log('');
  
  // * Sort by total views
  const sortedVideos = Array.from(viewCounts.values())
    .sort((a, b) => b.totalViews - a.totalViews)
    .slice(0, 20);
  
  console.log('🏆 TOP 20 MOST VIEWED VIDEOS (Past Week):');
  console.log('==========================================');
  
  for (let i = 0; i < Math.min(20, sortedVideos.length); i++) {
    const video = sortedVideos[i];
    console.log(`${i + 1}. Video ID: ${video.videoId}`);
    console.log(`   Total Views: ${video.totalViews}`);
    console.log(`   Unique Viewers: ${video.uniqueViewers.size}`);
    console.log(`   Last Access: ${video.lastAccess.toLocaleString()}`);
    console.log(`   Access Paths: ${Array.from(video.paths).join(', ')}`);
    
    // * Try to get video metadata
    try {
      const metadata = await getVideoMetadata(video.videoId);
      if (metadata) {
        console.log(`   Title: ${metadata.title}`);
        console.log(`   Type: ${metadata.type}`);
        console.log(`   Status: ${metadata.status}`);
        if (metadata.season && metadata.episode) {
          console.log(`   Episode: S${metadata.season}E${metadata.episode}`);
        }
        console.log(`   Quality: ${metadata.quality || 'Unknown'}`);
      } else {
        console.log(`   Title: Unable to fetch metadata`);
      }
    } catch (error) {
      console.log(`   Title: Error fetching metadata`);
    }
    
    console.log('');
  }
  
  // * Summary statistics
  const totalViews = sortedVideos.reduce((sum, v) => sum + v.totalViews, 0);
  const totalUniqueViewers = sortedVideos.reduce((sum, v) => sum + v.uniqueViewers.size, 0);
  
  console.log('📊 SUMMARY STATISTICS:');
  console.log('======================');
  console.log(`Total Video Views: ${totalViews}`);
  console.log(`Total Unique Viewers: ${totalUniqueViewers}`);
  console.log(`Average Views per Video: ${(totalViews / sortedVideos.length).toFixed(1)}`);
  console.log('');
  
  console.log('💡 Note: This analysis is based on Nginx access logs');
  console.log('💡 For more accurate analytics, consider implementing a proper analytics system');
  console.log('💡 Views are counted as successful HTTP requests (2xx status codes)');
}

/**
 * Alternative method: Check if we can get analytics from the streaming site directly
 */
async function checkStreamingSiteAnalytics() {
  console.log('🔍 Checking if streaming site has analytics endpoint...');
  
  try {
    // * Try common analytics endpoints
    const analyticsEndpoints = [
      'http://46.62.199.210/api/analytics',
      'http://46.62.199.210/api/stats',
      'http://46.62.199.210/api/views',
      'http://46.62.199.210/analytics',
      'http://46.62.199.210/stats'
    ];
    
    for (const endpoint of analyticsEndpoints) {
      try {
        const response = await fetch(endpoint, { timeout: 5000 });
        if (response.ok) {
          console.log(`✅ Found analytics endpoint: ${endpoint}`);
          const data = await response.json();
          console.log('📊 Analytics data:', JSON.stringify(data, null, 2));
          return;
        }
      } catch (error) {
        // * Continue to next endpoint
      }
    }
    
    console.log('❌ No analytics endpoints found');
    
  } catch (error) {
    console.log('❌ Error checking analytics endpoints:', error.message);
  }
}

// * Main execution
async function main() {
  try {
    await checkStreamingSiteAnalytics();
    console.log('');
    await analyzeAccessLogs();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

// * Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { analyzeAccessLogs, getVideoMetadata, extractVideoId };




