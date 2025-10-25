import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';

const db = new Database(DATABASE.PATH);

console.log('📊 Video statuses in database:');
const statuses = db.prepare('SELECT DISTINCT status, COUNT(*) as count FROM videos GROUP BY status').all();
statuses.forEach(s => {
  console.log(`  ${s.status}: ${s.count}`);
});

console.log('\n📊 Total videos:', db.prepare('SELECT COUNT(*) as total FROM videos').get().total);

db.close();




