async function createRickMortyS04() {
  try {
    const { addVideo } = await import('./src/database.js');
    
    console.log('🔧 Creating Rick and Morty S04 Season Pack entry...');
    
    const seasonPackId = addVideo({
      title: 'Rick and Morty S04 Season Pack',
      tmdb_id: 60625,
      type: 'season_pack',
      season: 4,
      episode: null,
      torrent_magnet: 'magnet:?xt=urn:btih:E6031E59FE5D...', // Placeholder
      torrent_hash: 'E6031E59FE5D...', // Placeholder
      priority: 5,
      status: 'downloading',
      episode_count: 10,
      file_path: '/root/filemoon-uploader/server/season-packs/Rick.and.Morty.S04.1080p.BluRay.x265-RARBG'
    });
    
    console.log(`✅ Created season pack entry with ID: ${seasonPackId}`);
    console.log('   Now you can run the Python script with this ID');
    
  } catch (error) {
    console.error('Error creating season pack:', error.message);
  }
}

createRickMortyS04();


