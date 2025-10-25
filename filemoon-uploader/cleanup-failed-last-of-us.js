#!/usr/bin/env node
/**
 * Cleanup Failed Last of Us Episodes
 * Removes failed episode entries that were created before the season pack fix
 */

import Database from 'better-sqlite3';

const db = new Database('./server/database/videos.db');

console.log('🧹 Cleaning up failed Last of Us episodes...\n');

try {
  // Find all failed Last of Us episodes
  const failedEpisodes = db.prepare(`
    SELECT id, title, season, episode, status, error_message, file_path
    FROM videos
    WHERE title LIKE '%Last Of Us%' OR title LIKE '%Last of Us%'
    AND status = 'failed'
    ORDER BY season, episode
  `).all();

  console.log(`Found ${failedEpisodes.length} failed Last of Us episodes:\n`);

  failedEpisodes.forEach(ep => {
    console.log(`  ID: ${ep.id} | ${ep.title}`);
    console.log(`    Status: ${ep.status}`);
    console.log(`    Error: ${ep.error_message}`);
    console.log(`    File Path: ${ep.file_path || 'undefined'}`);
    console.log('');
  });

  if (failedEpisodes.length === 0) {
    console.log('✅ No failed episodes found!');
    db.close();
    process.exit(0);
  }

  // Delete failed episodes
  const deleteStmt = db.prepare(`
    DELETE FROM videos
    WHERE title LIKE '%Last Of Us%' OR title LIKE '%Last of Us%'
    AND status = 'failed'
  `);

  const result = deleteStmt.run();

  console.log(`\n✅ Deleted ${result.changes} failed episodes`);
  console.log('');
  console.log('Next steps:');
  console.log('1. Re-add "The Last of Us" season pack using the API');
  console.log('2. The season pack will download completely');
  console.log('3. The Python script will create individual episodes WITH valid file paths');
  console.log('4. Episodes will upload successfully!');
  console.log('');

} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
} finally {
  db.close();
}
