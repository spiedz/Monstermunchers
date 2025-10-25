import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';

const db = new Database(DATABASE.PATH);

console.log('Database path:', DATABASE.PATH);

const count = db.prepare('SELECT COUNT(*) as total FROM videos').get();
console.log('Total videos:', count.total);

const sample = db.prepare('SELECT id, title, status FROM videos LIMIT 3').all();
console.log('Sample videos:', sample);

const statuses = db.prepare('SELECT DISTINCT status, COUNT(*) as count FROM videos GROUP BY status').all();
console.log('Statuses:', statuses);

db.close();




