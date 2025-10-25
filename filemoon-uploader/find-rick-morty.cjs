async function findRickMorty() {
  try {
    const { getAllVideos } = await import('./src/database.js');
    
    console.log('🔍 Looking for Rick and Morty season packs...');
    
    const allVideos = getAllVideos();
    const rickMortySeasonPacks = allVideos.filter(v => 
      v.title.includes('Rick and Morty') && v.type === 'season_pack'
    );
    
    console.log(`\n📊 Found ${rickMortySeasonPacks.length} Rick and Morty season packs:`);
    rickMortySeasonPacks.forEach(video => {
      console.log(`   ID: ${video.id} | Title: ${video.title} | Status: ${video.status}`);
    });
    
    // Also check for any Rick and Morty videos
    const allRickMorty = allVideos.filter(v => v.title.includes('Rick and Morty'));
    console.log(`\n📊 Total Rick and Morty videos: ${allRickMorty.length}`);
    
    // Show the latest few
    const latest = allRickMorty.slice(-5);
    console.log('\n📊 Latest Rick and Morty videos:');
    latest.forEach(v => {
      console.log(`   ID: ${v.id} | ${v.title} | Type: ${v.type} | Status: ${v.status}`);
    });
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}

findRickMorty();


