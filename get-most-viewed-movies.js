#!/usr/bin/env node

import { execSync } from 'child_process';
import fs from 'fs';

/**
 * Script to find the most viewed movies from MonsterMunchers streaming site
 * Analyzes /movies/tmdb_id page views from Nginx logs on 46.62.199.210
 */

const STREAMING_SERVER = '46.62.199.210';

console.log('🎬 Most Viewed Movies - MonsterMunchers.club');
console.log('🌐 Streaming Server:', STREAMING_SERVER);
console.log('📅 Analyzing /movies/tmdb_id page views for the past 7 days...');
console.log('');

// * Get date range for past week
const today = new Date();
const oneWeekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

console.log('📅 Date Range:', oneWeekAgo.toISOString().split('T')[0], 'to', today.toISOString().split('T')[0]);
console.log('');

/**
 * Extract TMDB ID from /movies/tmdb_id URL path
 */
function extractTmdbId(path) {
  // * Match pattern: /movies/123456
  const match = path.match(/^\/movies\/(\d+)/);
  return match ? parseInt(match[1]) : null;
}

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
 * Get access logs from streaming server
 */
async function getMoviePageLogs() {
  console.log('🔍 Fetching movie page access logs...');
  
  try {
    // * Get logs from past week, filter for /movies/ paths
    const logCommand = `ssh root@${STREAMING_SERVER} "find /var/log/nginx -name 'access.log*' -type f -exec grep -l '$(date -d '7 days ago' '+%d/%b/%Y')\\|$(date -d '6 days ago' '+%d/%b/%Y')\\|$(date -d '5 days ago' '+%d/%b/%Y')\\|$(date -d '4 days ago' '+%d/%b/%Y')\\|$(date -d '3 days ago' '+%d/%b/%Y')\\|$(date -d '2 days ago' '+%d/%b/%Y')\\|$(date -d '1 day ago' '+%d/%b/%Y')\\|$(date '+%d/%b/%Y')' {} \\; 2>/dev/null | head -1 | xargs -I {} grep -E 'GET /movies/[0-9]+' {} | grep -E ' [2-3][0-9][0-9] ' | head -10000"`;
    
    const logContent = execSync(logCommand, { encoding: 'utf8', timeout: 60000 });
    console.log(`✅ Retrieved ${logContent.split('\n').filter(l => l.trim()).length} movie page requests`);
    return logContent;
    
  } catch (error) {
    console.warn('⚠️  SSH access failed:', error.message);
    
    // * Try local log file
    const logFile = process.argv[2] || '/var/log/nginx/access.log';
    if (fs.existsSync(logFile)) {
      console.log(`📁 Reading local log file: ${logFile}`);
      const content = fs.readFileSync(logFile, 'utf8');
      // * Filter for /movies/ paths
      const lines = content.split('\n').filter(line => 
        line.includes('GET /movies/') && 
        / [2-3][0-9][0-9] /.test(line)
      );
      console.log(`✅ Found ${lines.length} movie page requests in local log`);
      return lines.join('\n');
    }
    
    throw new Error('No log source available. Please provide log file path as argument or ensure SSH access.');
  }
}

/**
 * Analyze movie page views
 */
async function analyzeMovieViews() {
  try {
    const logContent = await getMoviePageLogs();
    
    if (!logContent.trim()) {
      console.log('❌ No movie page requests found');
      return;
    }
    
    console.log('📊 Processing movie page views...');
    
    // * Parse logs and count views
    const viewCounts = new Map();
    const logLines = logContent.trim().split('\n');
    
    for (const line of logLines) {
      const logEntry = parseLogLine(line);
      if (!logEntry) continue;
      
      // * Filter for successful requests (2xx-3xx status codes)
      if (logEntry.status < 200 || logEntry.status >= 400) continue;
      
      // * Extract TMDB ID from /movies/tmdb_id path
      const tmdbId = extractTmdbId(logEntry.path);
      if (!tmdbId) continue;
      
      // * Count views (unique IP per movie per day)
      const dateKey = logEntry.timestamp.toISOString().split('T')[0];
      const uniqueKey = `${tmdbId}-${logEntry.ip}-${dateKey}`;
      
      if (!viewCounts.has(tmdbId)) {
        viewCounts.set(tmdbId, {
          tmdbId,
          totalViews: 0,
          uniqueViewers: new Set(),
          lastAccess: logEntry.timestamp,
          ips: new Set(),
          referers: new Set()
        });
      }
      
      const stats = viewCounts.get(tmdbId);
      stats.totalViews++;
      stats.uniqueViewers.add(uniqueKey);
      stats.ips.add(logEntry.ip);
      stats.lastAccess = logEntry.timestamp > stats.lastAccess ? logEntry.timestamp : stats.lastAccess;
      
      if (logEntry.referer && logEntry.referer !== '-') {
        stats.referers.add(logEntry.referer);
      }
    }
    
    console.log(`✅ Found ${viewCounts.size} unique movies with page views`);
    console.log('');
    
    // * Sort by total views
    const sortedMovies = Array.from(viewCounts.values())
      .sort((a, b) => b.totalViews - a.totalViews)
      .slice(0, 30);
    
    console.log('🏆 TOP 30 MOST VIEWED MOVIES (Past Week):');
    console.log('==========================================');
    console.log('Format: TMDB ID | Views | Unique Viewers | Last Access');
    console.log('');
    
    for (let i = 0; i < sortedMovies.length; i++) {
      const movie = sortedMovies[i];
      const lastAccess = movie.lastAccess.toLocaleDateString() + ' ' + movie.lastAccess.toLocaleTimeString();
      
      console.log(`${i + 1}. TMDB ID: ${movie.tmdbId}`);
      console.log(`   URL: https://monstermunchers.club/movies/${movie.tmdbId}`);
      console.log(`   Total Views: ${movie.totalViews}`);
      console.log(`   Unique Viewers: ${movie.uniqueViewers.size}`);
      console.log(`   Unique IPs: ${movie.ips.size}`);
      console.log(`   Last Access: ${lastAccess}`);
      
      if (movie.referers.size > 0) {
        console.log(`   Top Referers: ${Array.from(movie.referers).slice(0, 3).join(', ')}`);
      }
      
      console.log('');
    }
    
    // * Summary statistics
    const totalViews = sortedMovies.reduce((sum, m) => sum + m.totalViews, 0);
    const totalUniqueViewers = sortedMovies.reduce((sum, m) => sum + m.uniqueViewers.size, 0);
    const totalUniqueIPs = new Set(sortedMovies.flatMap(m => Array.from(m.ips))).size;
    
    console.log('📊 SUMMARY STATISTICS:');
    console.log('======================');
    console.log(`Total Movie Page Views: ${totalViews}`);
    console.log(`Total Unique Viewers: ${totalUniqueViewers}`);
    console.log(`Total Unique IPs: ${totalUniqueIPs}`);
    console.log(`Average Views per Movie: ${(totalViews / sortedMovies.length).toFixed(1)}`);
    console.log('');
    
    // * Top performing movies
    const top5 = sortedMovies.slice(0, 5);
    console.log('🥇 TOP 5 MOVIES:');
    console.log('================');
    top5.forEach((movie, index) => {
      console.log(`${index + 1}. TMDB ${movie.tmdbId} - ${movie.totalViews} views`);
    });
    console.log('');
    
    // * Export TMDB IDs for further analysis
    const tmdbIds = sortedMovies.map(m => m.tmdbId).join(',');
    console.log('📋 TMDB IDs (for API lookup):');
    console.log(tmdbIds);
    console.log('');
    
    console.log('💡 Note: This shows /movies/tmdb_id page views');
    console.log('💡 Views are counted as successful HTTP requests (2xx-3xx status codes)');
    console.log('💡 Use the TMDB IDs above to fetch movie details from TMDB API');
    console.log('');
    
    console.log('✅ Analysis complete!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.log('');
    console.log('💡 Troubleshooting:');
    console.log('   1. Ensure SSH access to streaming server');
    console.log('   2. Provide log file path as argument: node get-most-viewed-movies.js /path/to/access.log');
    console.log('   3. Check that Nginx logs contain /movies/ paths');
  }
}

// * Main execution
async function main() {
  await analyzeMovieViews();
}

// * Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { analyzeMovieViews, extractTmdbId };




