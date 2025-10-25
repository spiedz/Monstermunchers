async function checkDatabase() {
  try {
    const { getAllVideos } = await import('./src/database.js');
    
    console.log('🔍 Checking database for Rick and Morty S04...');
    
    const allVideos = getAllVideos();
    const rickMortyS04 = allVideos.filter(v => 
      v.title.includes('Rick and Morty S04') || v.id === 3660
    );
    
    console.log(`\n📊 Found ${rickMortyS04.length} Rick and Morty S04 videos:`);
    rickMortyS04.forEach(video => {
      console.log(`   ID: ${video.id} | Title: ${video.title} | Type: ${video.type} | Status: ${video.status}`);
    });
    
    console.log(`\n📊 Total videos in database: ${allVideos.length}`);
    console.log(`📊 Latest video IDs: ${allVideos.slice(-5).map(v => v.id).join(', ')}`);
    
  } catch (error) {
    console.error('Error checking database:', error.message);
  }
}

checkDatabase();


