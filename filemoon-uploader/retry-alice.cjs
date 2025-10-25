async function retryAlice() {
  try {
    const { getAllVideos, updateVideoStatus } = await import('./src/database.js');
    
    console.log('🔄 Retrying failed Alice in Borderland episodes...');
    
    const allVideos = getAllVideos();
    const failedAlice = allVideos.filter(v => 
      v.title.includes('Alice in Borderland') && 
      v.status === 'failed' && 
      v.season && v.episode
    );
    
    console.log(`\n📊 Found ${failedAlice.length} failed episodes to retry:`);
    
    for (const video of failedAlice) {
      console.log(`   Retrying: ${video.title}`);
      
      // * Reset to queued status for retry
      updateVideoStatus(video.id, 'queued', {
        error_message: null,
        download_progress: 0,
        upload_progress: 0
      });
    }
    
    console.log(`\n✅ Reset ${failedAlice.length} episodes to queued status`);
    console.log('   They will be retried automatically by the system');
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

retryAlice();


