#!/usr/bin/env node

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

/**
 * Complete script to find the most viewed movies/series from streaming website
 * Combines log analysis with FileMoon API metadata fetching
 */

const STREAMING_SERVER = '46.62.199.210';
const FILEMOON_API_URL = 'http://91.98.78.170:3001/api';

// * Configuration
const API_KEY = process.env.FILEMOON_API_KEY || 'YOUR_API_KEY_HERE';
const NGINX_LOG_PATH = '/var/log/nginx/access.log';
const BACKUP_LOG_PATH = '/var/log/nginx/access.log.1';

console.log('🎬 Most Viewed Movies/Series - Complete Analysis');
console.log('🌐 Streaming Server:', STREAMING_SERVER);
console.log('🔗 FileMoon API:', FILEMOON_API_URL);
console.log('📅 Analyzing past 7 days...');
console.log('');

// * Get date range for past week
const today = new Date();
const oneWeekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

console.log('📅 Date Range:', oneWeekAgo.toISOString().split('T')[0], 'to', today.toISOString().split('T')[0]);
console.log('');

/**
 * Parse Nginx log line to extract relevant information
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
 */
function extractVideoId(path) {
  const match = path.match(/\/(?:watch|api\/videos|player)\/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

/**
 * Get video metadata from FileMoon API with caching
 */
const videoCache = new Map();

async function getVideoMetadata(videoId) {
  if (videoCache.has(videoId)) {
    return videoCache.get(videoId);
  }
  
  try {
    const response = await fetch(`${FILEMOON_API_URL}/videos/${videoId}`, {
      headers: {
        'X-API-Key': API_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      const metadata = { 
        id: videoId, 
        title: `Video ${videoId}`, 
        type: 'unknown', 
        status: 'not_found' 
      };
      videoCache.set(videoId, metadata);
      return metadata;
    }
    
    const metadata = await response.json();
    videoCache.set(videoId, metadata);
    return metadata;
    
  } catch (error) {
    const metadata = { 
      id: videoId, 
      title: `Video ${videoId} (Error)`, 
      type: 'unknown', 
      status: 'error' 
    };
    videoCache.set(videoId, metadata);
    return metadata;
  }
}

/**
 * Get access logs from streaming server
 */
async function getAccessLogs() {
  console.log('🔍 Fetching access logs from streaming server...');
  
  try {
    // * Try to get logs via SSH
    const logCommand = `ssh root@${STREAMING_SERVER} "find /var/log/nginx -name 'access.log*' -type f -exec grep -l '$(date -d '7 days ago' '+%d/%b/%Y')\\|$(date -d '6 days ago' '+%d/%b/%Y')\\|$(date -d '5 days ago' '+%d/%b/%Y')\\|$(date -d '4 days ago' '+%d/%b/%Y')\\|$(date -d '3 days ago' '+%d/%b/%Y')\\|$(date -d '2 days ago' '+%d/%b/%Y')\\|$(date -d '1 day ago' '+%d/%b/%Y')\\|$(date '+%d/%b/%Y')' {} \\; 2>/dev/null | head -1 | xargs -I {} grep -E '(GET /watch/|GET /api/videos/|GET /player/)' {} | grep -E ' [2-3][0-9][0-9] ' | head -50000"`;
    
    const logContent = execSync(logCommand, { encoding: 'utf8', timeout: 60000 });
    console.log(`✅ Retrieved ${logContent.split('\n').filter(l => l.trim()).length} log entries`);
    return logContent;
    
  } catch (error) {
    console.warn('⚠️  SSH access failed:', error.message);
    
    // * Try local log file
    const logFile = process.argv[2] || NGINX_LOG_PATH;
    if (fs.existsSync(logFile)) {
      console.log(`📁 Reading local log file: ${logFile}`);
      return fs.readFileSync(logFile, 'utf8');
    }
    
    throw new Error('No log source available. Please provide log file path as argument or ensure SSH access.');
  }
}

/**
 * Analyze logs and get most viewed videos
 */
async function analyzeMostViewed() {
  try {
    const logContent = await getAccessLogs();
    
    if (!logContent.trim()) {
      console.log('❌ No log data found');
      return;
    }
    
    console.log('📊 Processing log entries...');
    
    // * Parse logs and count views
    const viewCounts = new Map();
    const logLines = logContent.trim().split('\n');
    
    for (const line of logLines) {
      const logEntry = parseLogLine(line);
      if (!logEntry) continue;
      
      // * Filter for successful requests (2xx-3xx status codes)
      if (logEntry.status < 200 || logEntry.status >= 400) continue;
      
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
          paths: new Set(),
          ips: new Set()
        });
      }
      
      const stats = viewCounts.get(videoId);
      stats.totalViews++;
      stats.uniqueViewers.add(uniqueKey);
      stats.ips.add(logEntry.ip);
      stats.lastAccess = logEntry.timestamp > stats.lastAccess ? logEntry.timestamp : stats.lastAccess;
      stats.paths.add(logEntry.path);
    }
    
    console.log(`✅ Found ${viewCounts.size} unique videos with views`);
    console.log('');
    
    // * Sort by total views
    const sortedVideos = Array.from(viewCounts.values())
      .sort((a, b) => b.totalViews - a.totalViews)
      .slice(0, 25);
    
    console.log('🏆 TOP 25 MOST VIEWED VIDEOS (Past Week):');
    console.log('==========================================');
    
    for (let i = 0; i < sortedVideos.length; i++) {
      const video = sortedVideos[i];
      console.log(`${i + 1}. Video ID: ${video.videoId}`);
      console.log(`   Total Views: ${video.totalViews}`);
      console.log(`   Unique Viewers: ${video.uniqueViewers.size}`);
      console.log(`   Unique IPs: ${video.ips.size}`);
      console.log(`   Last Access: ${video.lastAccess.toLocaleString()}`);
      
      // * Get video metadata
      try {
        const metadata = await getVideoMetadata(video.videoId);
        
        if (metadata && metadata.title) {
          console.log(`   Title: ${metadata.title}`);
          console.log(`   Type: ${metadata.type || 'unknown'}`);
          console.log(`   Status: ${metadata.status || 'unknown'}`);
          
          if (metadata.season && metadata.episode) {
            console.log(`   Episode: S${String(metadata.season).padStart(2, '0')}E${String(metadata.episode).padStart(2, '0')}`);
          }
          
          if (metadata.year) {
            console.log(`   Year: ${metadata.year}`);
          }
          
          if (metadata.quality) {
            console.log(`   Quality: ${metadata.quality}`);
          }
          
          if (metadata.imdb_rating) {
            console.log(`   IMDB Rating: ⭐ ${metadata.imdb_rating}`);
          }
          
          if (metadata.genres && metadata.genres.length > 0) {
            console.log(`   Genres: ${metadata.genres.join(', ')}`);
          }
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
    const totalUniqueIPs = new Set(sortedVideos.flatMap(v => Array.from(v.ips))).size;
    
    console.log('📊 SUMMARY STATISTICS:');
    console.log('======================');
    console.log(`Total Video Views: ${totalViews}`);
    console.log(`Total Unique Viewers: ${totalUniqueViewers}`);
    console.log(`Total Unique IPs: ${totalUniqueIPs}`);
    console.log(`Average Views per Video: ${(totalViews / sortedVideos.length).toFixed(1)}`);
    console.log('');
    
    // * Top movies vs series
    const movieViews = sortedVideos.filter(v => {
      const metadata = videoCache.get(v.videoId);
      return metadata && metadata.type === 'movie';
    });
    
    const seriesViews = sortedVideos.filter(v => {
      const metadata = videoCache.get(v.videoId);
      return metadata && (metadata.type === 'tv' || metadata.type === 'series');
    });
    
    console.log('📈 CONTENT BREAKDOWN:');
    console.log('====================');
    console.log(`Movies: ${movieViews.length} (${movieViews.reduce((sum, v) => sum + v.totalViews, 0)} views)`);
    console.log(`TV Shows: ${seriesViews.length} (${seriesViews.reduce((sum, v) => sum + v.totalViews, 0)} views)`);
    console.log('');
    
    console.log('💡 Note: This analysis is based on Nginx access logs');
    console.log('💡 Views are counted as successful HTTP requests (2xx-3xx status codes)');
    console.log('💡 Unique viewers are counted per IP per video per day');
    console.log('');
    
    console.log('✅ Analysis complete!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.log('');
    console.log('💡 Troubleshooting:');
    console.log('   1. Ensure SSH access to streaming server');
    console.log('   2. Provide log file path as argument: node get-most-viewed-complete.js /path/to/access.log');
    console.log('   3. Check API key is set in environment variable FILEMOON_API_KEY');
    console.log('   4. Verify FileMoon API is accessible from this machine');
  }
}

// * Main execution
async function main() {
  await analyzeMostViewed();
}

// * Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { analyzeMostViewed, getVideoMetadata };




