import { readFileSync, writeFileSync } from 'fs';

const videosPath = './server/database/videos.json';
const logsPath = './server/database/logs.json';

// * Remove all queued/downloading videos
const db = JSON.parse(readFileSync(videosPath, 'utf8'));
const before = db.videos.length;
const removedIds = db.videos.filter(v => v.status !== 'completed').map(v => v.id);
db.videos = db.videos.filter(v => v.status === 'completed');
writeFileSync(videosPath, JSON.stringify(db, null, 2));
console.log(`✅ Removed ${before - db.videos.length} non-completed videos`);
console.log(`   IDs removed: ${removedIds.join(', ')}`);

// * Remove logs for those videos
try {
  const logs = JSON.parse(readFileSync(logsPath, 'utf8'));
  if (logs.logs && Array.isArray(logs.logs)) {
    const beforeLogs = logs.logs.length;
    logs.logs = logs.logs.filter(l => !removedIds.includes(l.video_id));
    writeFileSync(logsPath, JSON.stringify(logs, null, 2));
    console.log(`✅ Removed ${beforeLogs - logs.logs.length} log entries`);
  }
} catch (error) {
  console.log('⏭️  No logs to clean');
}

console.log('\n✅ Database cleaned - only completed videos remain');

