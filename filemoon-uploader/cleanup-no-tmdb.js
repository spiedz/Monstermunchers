import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database path
const dbPath = path.join(__dirname, 'server', 'database', 'videos.db');
const db = new Database(dbPath);

console.log('🗑️  Cleaning up videos without TMDB matches...\n');

// Get count of videos without TMDB
const countWithoutTmdb = db.prepare('SELECT COUNT(*) as count FROM videos WHERE tmdb_id IS NULL').get();
console.log(`📊 Found ${countWithoutTmdb.count} videos without TMDB IDs`);

if (countWithoutTmdb.count === 0) {
  console.log('✅ No videos to delete - all videos have TMDB IDs!');
  db.close();
  process.exit(0);
}

// Show sample of what will be deleted
const sampleVideos = db.prepare('SELECT id, title, type FROM videos WHERE tmdb_id IS NULL LIMIT 10').all();
console.log('\n📋 Sample of videos to be deleted:');
sampleVideos.forEach(v => {
  console.log(`   - [${v.type.toUpperCase()}] ${v.title} (ID: ${v.id})`);
});

// Delete all videos without TMDB IDs
const deleteStmt = db.prepare('DELETE FROM videos WHERE tmdb_id IS NULL');
const result = deleteStmt.run();

console.log(`\n🗑️  Deleted ${result.changes} videos without TMDB matches`);

// Show new statistics
const totalVideos = db.prepare('SELECT COUNT(*) as count FROM videos').get();
const withTmdb = db.prepare('SELECT COUNT(*) as count FROM videos WHERE tmdb_id IS NOT NULL').get();
const moviesWithTmdb = db.prepare("SELECT COUNT(*) as count FROM videos WHERE type='movie' AND tmdb_id IS NOT NULL AND status='completed'").get();
const tvWithTmdb = db.prepare("SELECT COUNT(*) as count FROM videos WHERE type='tv' AND tmdb_id IS NOT NULL AND status='completed'").get();

console.log('\n📊 Final Database Statistics:');
console.log(`   Total videos: ${totalVideos.count}`);
console.log(`   Videos with TMDB: ${withTmdb.count}`);
console.log(`   Movies with TMDB: ${moviesWithTmdb.count}`);
console.log(`   TV episodes with TMDB: ${tvWithTmdb.count}`);

// Get unique shows
const uniqueShows = db.prepare("SELECT COUNT(DISTINCT tmdb_id) as count FROM videos WHERE type='tv' AND tmdb_id IS NOT NULL").get();
console.log(`   Unique TV shows: ${uniqueShows.count}`);

db.close();
console.log('\n✅ Cleanup completed successfully!');