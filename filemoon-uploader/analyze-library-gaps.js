/**
 * * Library Gap Analyzer
 * * Scans database to find existing TV shows and identifies missing seasons
 * * Outputs JSON for bulk adding missing content
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';
import { writeFileSync } from 'fs';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('📊 Analyzing TV Library...\n'));

// * Get all TV shows grouped by title and season
const shows = db.prepare(`
  SELECT 
    title,
    tmdb_id,
    season,
    COUNT(DISTINCT episode) as episode_count,
    COUNT(*) as total_entries,
    SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_count
  FROM videos 
  WHERE type IN ('tv', 'series')
    AND season IS NOT NULL
  GROUP BY title, tmdb_id, season
  ORDER BY title, season
`).all();

console.log(chalk.green(`✅ Found ${shows.length} seasons across ${new Set(shows.map(s => s.title)).size} shows\n`));

// * Group by show
const showsMap = new Map();

for (const row of shows) {
  if (!showsMap.has(row.title)) {
    showsMap.set(row.title, {
      title: row.title,
      tmdb_id: row.tmdb_id,
      seasons: []
    });
  }
  
  showsMap.get(row.title).seasons.push({
    season: row.season,
    episode_count: row.episode_count,
    total_entries: row.total_entries,
    completed_count: row.completed_count
  });
}

// * Display current library
console.log(chalk.yellow('📚 Current Library:\n'));

for (const [title, data] of showsMap.entries()) {
  const seasonList = data.seasons.map(s => `S${s.season.toString().padStart(2, '0')}`).join(', ');
  const totalEpisodes = data.seasons.reduce((sum, s) => sum + s.episode_count, 0);
  const completedEpisodes = data.seasons.reduce((sum, s) => sum + s.completed_count, 0);
  
  console.log(chalk.cyan(`📺 ${title}`));
  console.log(`   TMDB ID: ${data.tmdb_id || 'N/A'}`);
  console.log(`   Seasons: ${seasonList} (${data.seasons.length} total)`);
  console.log(`   Episodes: ${completedEpisodes}/${totalEpisodes} completed`);
  console.log('');
}

// * Ask what to generate
console.log(chalk.yellow('\n📋 JSON Generation Options:\n'));
console.log('1. Generate JSON for ALL existing seasons (re-add everything)');
console.log('2. Generate JSON for shows with INCOMPLETE seasons (has episodes but not all completed)');
console.log('3. Generate JSON template for MISSING seasons (you manually specify which seasons to add)');
console.log('');

// * Option 1: All existing seasons
const allSeasonsJson = [];
for (const [title, data] of showsMap.entries()) {
  for (const season of data.seasons) {
    allSeasonsJson.push({
      title: title,
      tmdb_id: data.tmdb_id,
      season: season.season,
      priority: 5
    });
  }
}

// * Option 2: Incomplete seasons
const incompleteSeasonsJson = [];
for (const [title, data] of showsMap.entries()) {
  for (const season of data.seasons) {
    if (season.completed_count < season.total_entries) {
      incompleteSeasonsJson.push({
        title: title,
        tmdb_id: data.tmdb_id,
        season: season.season,
        priority: 8
      });
    }
  }
}

// * Option 3: Template for missing seasons
const templateJson = [];
for (const [title, data] of showsMap.entries()) {
  const maxSeason = Math.max(...data.seasons.map(s => s.season));
  
  // Suggest next season
  templateJson.push({
    title: title,
    tmdb_id: data.tmdb_id,
    season: maxSeason + 1,
    priority: 5,
    _comment: `Current max season: S${maxSeason.toString().padStart(2, '0')} - Adjust as needed`
  });
}

// * Save all outputs
const outputs = {
  'all-seasons.json': allSeasonsJson,
  'incomplete-seasons.json': incompleteSeasonsJson,
  'missing-seasons-template.json': templateJson
};

for (const [filename, data] of Object.entries(outputs)) {
  writeFileSync(filename, JSON.stringify(data, null, 2));
  console.log(chalk.green(`✅ Saved: ${filename} (${data.length} seasons)`));
}

console.log(chalk.cyan('\n📊 Summary:\n'));
console.log(`   Total Shows: ${showsMap.size}`);
console.log(`   Total Seasons: ${shows.length}`);
console.log(`   Total Episodes: ${shows.reduce((sum, s) => sum + s.episode_count, 0)}`);
console.log(`   Completed Episodes: ${shows.reduce((sum, s) => sum + s.completed_count, 0)}`);

console.log(chalk.yellow('\n💡 Next Steps:\n'));
console.log('1. Review the generated JSON files');
console.log('2. Edit as needed (adjust priorities, remove unwanted seasons)');
console.log('3. Use in Web UI or API to bulk add seasons');

db.close();




