/**
 * Clear Failed Videos Script
 * Removes all failed videos from the database
 */

import fs from 'fs';

const DB_PATH = './server/database/videos.json';

try {
  // * Read database
  const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  
  console.log('📊 Before cleanup:');
  console.log(`  Total: ${db.videos.length}`);
  console.log(`  Failed: ${db.videos.filter(v => v.status === 'failed').length}`);
  
  const failedVideos = db.videos.filter(v => v.status === 'failed');
  console.log('\n🗑️  Failed videos to remove:');
  failedVideos.forEach(v => {
    console.log(`  - ${v.title} (ID: ${v.id}) - ${v.error_message || 'No error message'}`);
  });
  
  // * Remove failed entries
  db.videos = db.videos.filter(v => v.status !== 'failed');
  
  console.log('\n📊 After cleanup:');
  console.log(`  Total: ${db.videos.length}`);
  console.log(`  Failed: ${db.videos.filter(v => v.status === 'failed').length}`);
  
  // * Save cleaned database
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
  
  console.log('\n✅ Failed videos cleared successfully!');
  console.log(`📝 Removed ${failedVideos.length} failed videos`);
  
} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
}



