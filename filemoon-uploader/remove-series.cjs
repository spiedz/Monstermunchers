#!/usr/bin/env node
/**
 * Remove specific series from database
 */

async function removeSeries() {
  const { initializeDatabase, getAllVideos, updateVideoStatus } = await import('./src/database.js');
  const chalk = (await import('chalk')).default;
  
  console.log(chalk.blue('🗑️  Removing Game of Thrones, Breaking Bad, and The Walking Dead from database...'));
  
  await initializeDatabase();
  
  const allVideos = getAllVideos();
  console.log(chalk.yellow(`📊 Total videos in database: ${allVideos.length}`));
  
  // Find series to remove
  const seriesToRemove = [1399, 1396, 1402]; // Game of Thrones, Breaking Bad, The Walking Dead
  const seriesNames = {
    1399: 'Game of Thrones',
    1396: 'Breaking Bad', 
    1402: 'The Walking Dead'
  };
  
  let removedCount = 0;
  
  for (const tmdbId of seriesToRemove) {
    const seriesVideos = allVideos.filter(v => v.tmdb_id === tmdbId);
    
    if (seriesVideos.length > 0) {
      console.log(chalk.cyan(`\n📺 Found ${seriesVideos.length} videos for ${seriesNames[tmdbId]} (TMDB ID: ${tmdbId})`));
      
      for (const video of seriesVideos) {
        console.log(`   - ${video.title} (ID: ${video.id}, Status: ${video.status})`);
        
        // Mark as cancelled instead of deleting to preserve data integrity
        updateVideoStatus(video.id, 'cancelled', {
          error_message: 'Removed for autonomous system testing'
        });
        
        removedCount++;
      }
    } else {
      console.log(chalk.gray(`   ⏭️  No videos found for ${seriesNames[tmdbId]} (TMDB ID: ${tmdbId})`));
    }
  }
  
  console.log(chalk.green(`\n✅ Removed ${removedCount} videos from database`));
  console.log(chalk.yellow('   Note: Videos marked as "cancelled" to preserve data integrity'));
  
  // Show updated counts
  const updatedVideos = getAllVideos();
  console.log(chalk.blue(`📊 Updated total videos: ${updatedVideos.length}`));
  
  // Show remaining series counts
  const remainingSeries = updatedVideos.filter(v => seriesToRemove.includes(v.tmdb_id));
  console.log(chalk.blue(`📊 Remaining series videos: ${remainingSeries.length}`));
}

removeSeries().catch(console.error);