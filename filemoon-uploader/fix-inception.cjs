const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'server', 'database', 'videos.json');

console.log('Reading database from:', dbPath);
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

console.log('Current videos:', db.videos.length);

// * Find Inception (ID 6) and mark it as completed
const inception = db.videos.find(v => v.id === 6);

if (inception) {
  console.log('Found Inception:', inception.title, '- Status:', inception.status);
  
  // * Mark as completed if it's stuck in downloading
  if (inception.status === 'downloading') {
    inception.status = 'completed';
    inception.upload_progress = 1.0;
    inception.download_progress = 1.0;
    inception.updated_at = new Date().toISOString();
    
    console.log('✅ Updated Inception to completed');
    
    // * Write back to database
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
    console.log('💾 Database updated successfully');
  } else {
    console.log('⚠️  Inception is not in downloading status, no action taken');
  }
} else {
  console.log('❌ Inception (ID 6) not found in database');
}




