/**
 * Delete duplicate videos from SeekStreaming
 * Keeps the first upload of each unique title, deletes the rest
 */

import axios from 'axios';
import 'dotenv/config';

const API_KEY = process.env.SEEKSTREAMING_API_TOKEN;
const API_BASE_URL = 'https://seekstreaming.com/api/v1';

console.log('🗑️  Deleting duplicate videos from SeekStreaming...\n');

try {
  // * Get all videos
  const response = await axios.get(`${API_BASE_URL}/video/manage`, {
    headers: {
      'api-token': API_KEY
    },
    params: {
      perPage: 100,
      sort: 'created_at',
      order: 'desc'
    }
  });

  const videos = response.data.data || [];
  console.log(`📹 Found ${videos.length} videos on SeekStreaming\n`);

  // * Group by clean title (remove file extensions and extra info)
  const groupedByTitle = {};
  
  videos.forEach(v => {
    // * Clean up the title
    let cleanTitle = v.name || '';
    
    // * Remove file extensions
    cleanTitle = cleanTitle.replace(/\.(mkv|mp4|avi|mov)$/i, '');
    
    // * Remove year and quality info for grouping
    cleanTitle = cleanTitle.replace(/\d{4}/g, '').replace(/\d{3,4}p/gi, '').trim();
    
    // * Normalize whitespace
    cleanTitle = cleanTitle.replace(/\s+/g, ' ').toLowerCase();
    
    if (!groupedByTitle[cleanTitle]) {
      groupedByTitle[cleanTitle] = [];
    }
    
    groupedByTitle[cleanTitle].push(v);
  });

  // * Find duplicates
  const duplicateGroups = Object.entries(groupedByTitle).filter(([title, videos]) => videos.length > 1);

  if (duplicateGroups.length === 0) {
    console.log('✅ No duplicates found!');
    process.exit(0);
  }

  console.log(`⚠️  Found ${duplicateGroups.length} titles with duplicates:\n`);

  let totalToDelete = 0;

  for (const [cleanTitle, dupeVideos] of duplicateGroups) {
    console.log(`📁 "${cleanTitle}" (${dupeVideos.length} copies):`);
    
    // * Keep the first one, delete the rest
    const [keep, ...toDelete] = dupeVideos;
    
    console.log(`  ✅ Keep: ${keep.name} (ID: ${keep.id})`);
    
    for (const video of toDelete) {
      console.log(`  🗑️  Delete: ${video.name} (ID: ${video.id})`);
      totalToDelete++;
      
      try {
        await axios.delete(`${API_BASE_URL}/video/manage/${video.id}`, {
          headers: {
            'api-token': API_KEY
          }
        });
        console.log(`     ✅ Deleted`);
      } catch (error) {
        console.error(`     ❌ Failed: ${error.response?.data?.message || error.message}`);
      }
      
      // * Wait a bit between deletions to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    console.log('');
  }

  console.log(`\n✅ Cleanup complete!`);
  console.log(`   Deleted: ${totalToDelete} duplicate videos`);
  console.log(`   Kept: ${videos.length - totalToDelete} unique videos`);

} catch (error) {
  console.error('❌ Error:', error.response?.data || error.message);
  process.exit(1);
}

