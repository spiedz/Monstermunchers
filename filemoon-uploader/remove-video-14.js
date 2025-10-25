import { readFileSync, writeFileSync } from 'fs';

const videosPath = './server/database/videos.json';
const logsPath = './server/database/logs.json';

// * Remove video 14
const db = JSON.parse(readFileSync(videosPath, 'utf8'));
db.videos = db.videos.filter(v => v.id !== 14);
writeFileSync(videosPath, JSON.stringify(db, null, 2));
console.log('✅ Removed video 14 from videos.json');

// * Remove logs for video 14
try {
  const logs = JSON.parse(readFileSync(logsPath, 'utf8'));
  if (logs.logs && Array.isArray(logs.logs)) {
    logs.logs = logs.logs.filter(l => l.video_id !== 14);
    writeFileSync(logsPath, JSON.stringify(logs, null, 2));
    console.log('✅ Removed logs for video 14');
  } else {
    console.log('⏭️  No logs to remove');
  }
} catch (error) {
  console.log('⏭️  Logs file not found or empty');
}

console.log('\n✅ Database cleaned - Jurassic Park removed');

