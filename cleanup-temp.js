const Database = require('better-sqlite3');
const db = new Database('./server/database/videos.db');
const failedEpisodes = db.prepare("SELECT id, title FROM videos WHERE (title LIKE '%Last Of Us%' OR title LIKE '%Last of Us%') AND status = 'failed'").all();
console.log('Found', failedEpisodes.length, 'failed episodes');
failedEpisodes.forEach(ep => console.log('  ID:', ep.id, '|', ep.title));
if (failedEpisodes.length > 0) {
  const result = db.prepare("DELETE FROM videos WHERE (title LIKE '%Last Of Us%' OR title LIKE '%Last of Us%') AND status = 'failed'").run();
  console.log('Deleted', result.changes, 'episodes');
}
db.close();
