import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';

const db = new Database(DATABASE.PATH);

console.log('🧹 Clearing queued, downloading, and failed videos...\n');

// Show before cleanup
console.log('📊 Before cleanup:');
const before = db.prepare('SELECT status, COUNT(*) as count FROM videos GROUP BY status').all();
before.forEach(row => console.log(`  ${row.status}: ${row.count}`));

// Clear queued, downloading, and failed videos
const result = db.prepare('DELETE FROM videos WHERE status IN ("queued", "downloading", "failed")').run();

console.log(`\n🗑️  Deleted ${result.changes} videos`);

// Show after cleanup
console.log('\n📊 After cleanup:');
const after = db.prepare('SELECT status, COUNT(*) as count FROM videos GROUP BY status').all();
after.forEach(row => console.log(`  ${row.status}: ${row.count}`));

db.close();
console.log('\n✅ Cleanup complete!');
