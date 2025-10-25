#!/usr/bin/env node
/**
 * Import SeekStreaming Recovery Data
 * Imports video data from recovery JSON files exported from SeekStreaming
 */

import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const DB_PATH = './server/database/videos.db';
const RECOVERY_DIR = './recovery';

console.log('🎬 SeekStreaming Recovery Import Tool');
console.log('━'.repeat(50));

// Open database
const db = new Database(DB_PATH);

// Get all JSON files in recovery directory
const files = fs.readdirSync(RECOVERY_DIR)
  .filter(f => f.endsWith('.json'))
  .map(f => path.join(RECOVERY_DIR, f));

console.log(`📂 Found ${files.length} recovery files\n`);

let totalImported = 0;
let totalSkipped = 0;
let totalFailed = 0;

// Process each file
for (const file of files) {
  console.log(`Processing: ${path.basename(file)}`);

  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));

    for (const video of data) {
      try {
        // Parse title to extract show name, season, episode
        const title = video.title;
        let parsedData = parseTitle(title);

        // Extract embed ID from watch URL
        const embedId = video.id;
        const embedUrl = `https://monstermunchers.embedseek.xyz/#${embedId}`;

        // Check if already exists
        const existing = db.prepare('SELECT id FROM videos WHERE filemoon_embed_url = ?').get(embedUrl);

        if (existing) {
          totalSkipped++;
          continue;
        }

        // Insert into database
        db.prepare(`
          INSERT INTO videos (
            title, type, season, episode,
            status, download_progress, upload_progress,
            filemoon_embed_url, filemoon_stream_url,
            priority, added_at, completed_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `).run(
          parsedData.title,
          parsedData.type,
          parsedData.season,
          parsedData.episode,
          'completed',
          1.0,
          1.0,
          embedUrl,
          video.watch,
          0
        );

        totalImported++;

        if (totalImported % 100 === 0) {
          console.log(`  Imported ${totalImported} videos so far...`);
        }

      } catch (err) {
        console.error(`  ❌ Failed to import: ${video.title} - ${err.message}`);
        totalFailed++;
      }
    }

  } catch (err) {
    console.error(`❌ Error reading ${file}: ${err.message}`);
  }
}

db.close();

console.log('\n' + '━'.repeat(50));
console.log('📊 Import Summary:');
console.log(`   ✅ Successfully imported: ${totalImported}`);
console.log(`   ⏭️  Skipped (duplicates): ${totalSkipped}`);
console.log(`   ❌ Failed: ${totalFailed}`);
console.log('━'.repeat(50));

// Helper function to parse titles
function parseTitle(title) {
  // Try to parse TV show format: Show.Name.S01E01
  const tvMatch = title.match(/^(.+?)\.S(\d{2})E(\d{2})/i);
  if (tvMatch) {
    const showName = tvMatch[1].replace(/\./g, ' ');
    return {
      title: showName,
      type: 'tv',
      season: parseInt(tvMatch[2]),
      episode: parseInt(tvMatch[3])
    };
  }

  // Try alternative TV format: S01E01
  const tvMatch2 = title.match(/S(\d{2})E(\d{2})/i);
  if (tvMatch2) {
    // Extract show name from before S01E01
    const parts = title.split(/S\d{2}E\d{2}/i);
    const showName = parts[0].replace(/\./g, ' ').trim();
    return {
      title: showName || 'Unknown Show',
      type: 'tv',
      season: parseInt(tvMatch2[1]),
      episode: parseInt(tvMatch2[2])
    };
  }

  // Default to movie
  return {
    title: title.replace(/\./g, ' ').replace(/\.(mkv|mp4|avi)$/i, ''),
    type: 'movie',
    season: null,
    episode: null
  };
}
