import { readFileSync } from 'fs';

const db = JSON.parse(readFileSync('./server/database/videos.json', 'utf8'));
const video = db.videos.find(v => v.id === 14);

console.log(JSON.stringify(video, null, 2));


