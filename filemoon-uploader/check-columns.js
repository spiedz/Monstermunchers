import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';

const db = new Database(DATABASE.PATH);

console.log('📊 Available columns in videos table:');
const schema = db.prepare('PRAGMA table_info(videos)').all();
schema.forEach(col => {
  console.log(`  ${col.name}: ${col.type}`);
});

db.close();




