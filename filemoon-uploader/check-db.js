import Database from 'better-sqlite3';
import { DATABASE } from './src/config.js';

const db = new Database(DATABASE.PATH);

console.log('📊 Checking database contents...\n');

const videos = db.prepare('SELECT title, season, episode, status FROM videos ORDER BY id').all();

console.log('Videos in database:');
videos.forEach(v => {
  const episode = v.episode ? `E${v.episode}` : '';
  console.log(`${v.title} S${v.season}${episode} - ${v.status}`);
});

console.log(`\nTotal: ${videos.length}`);

// Check if we have any completed videos
const completed = videos.filter(v => v.status === 'completed').length;
const uploading = videos.filter(v => v.status === 'uploading').length;
const queued = videos.filter(v => v.status === 'queued').length;
const downloading = videos.filter(v => v.status === 'downloading').length;
const failed = videos.filter(v => v.status === 'failed').length;

console.log('\nStatus breakdown:');
console.log(`  Completed: ${completed}`);
console.log(`  Uploading: ${uploading}`);
console.log(`  Queued: ${queued}`);
console.log(`  Downloading: ${downloading}`);
console.log(`  Failed: ${failed}`);

db.close();




