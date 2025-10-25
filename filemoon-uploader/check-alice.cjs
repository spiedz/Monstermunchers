async function checkAlice() {
  try {
    const { getAllVideos } = await import('./src/database.js');
    
    console.log('🔍 Checking Alice in Borderland episodes...');
    
    const allVideos = getAllVideos();
    const alice = allVideos.filter(v => v.title.includes('Alice in Borderland'));
    
    console.log(`\n📊 Found ${alice.length} Alice in Borderland episodes:`);
    alice.forEach(video => {
      console.log(`   ID: ${video.id} | ${video.title} | Status: ${video.status} | File: ${video.file_path ? 'Yes' : 'No'}`);
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkAlice();


