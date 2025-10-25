// Fix embed URLs for existing videos in database
const fs = require('fs');
const path = require('path');

const DB_PATH = './server/database/videos.json';

try {
  console.log('📂 Reading database...');
  const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  
  if (!db.videos || !Array.isArray(db.videos)) {
    console.log('❌ Invalid database structure');
    process.exit(1);
  }
  
  console.log(`✅ Found ${db.videos.length} videos\n`);
  
  let updated = 0;
  
  db.videos.forEach(video => {
    if (video.filemoon_embed_url && video.filemoon_embed_url.includes('seekstreaming.com/e/')) {
      const oldUrl = video.filemoon_embed_url;
      const videoCode = video.filemoon_id;
      const newUrl = `https://monstermunchers.embedseek.xyz/#${videoCode}`;
      
      video.filemoon_embed_url = newUrl;
      
      console.log(`🔧 Updated: ${video.title}`);
      console.log(`   Old: ${oldUrl}`);
      console.log(`   New: ${newUrl}\n`);
      
      updated++;
    }
  });
  
  if (updated > 0) {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
    console.log(`✅ Updated ${updated} video(s)`);
    console.log(`💾 Database saved`);
  } else {
    console.log('ℹ️  No videos needed updating');
  }
  
} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}

