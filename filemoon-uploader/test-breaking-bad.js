import { searchTVEpisode } from './src/jackettService.js';

console.log('🔍 Testing Breaking Bad torrent search...');
console.log('Searching for Breaking Bad S01E01...\n');

try {
  const results = await searchTVEpisode('Breaking Bad', 1, 1);
  
  console.log(`Found ${results.length} torrents:\n`);
  
  if (results.length === 0) {
    console.log('❌ No torrents found!');
  } else {
    results.slice(0, 10).forEach((r, i) => {
      const sizeGB = (r.size / 1024 / 1024 / 1024).toFixed(2);
      console.log(`${i+1}. ${r.title}`);
      console.log(`   Seeders: ${r.seeders} | Size: ${sizeGB}GB | Tracker: ${r.tracker}`);
      console.log(`   Hash: ${r.infoHash ? r.infoHash.substring(0, 12) + '...' : 'None'}`);
      console.log('');
    });
  }
  
  // Check quality of results
  const goodTorrents = results.filter(r => r.seeders >= 10);
  const highQualityTorrents = results.filter(r => r.seeders >= 50);
  
  console.log(`📊 Quality Analysis:`);
  console.log(`   Total torrents: ${results.length}`);
  console.log(`   Good torrents (10+ seeders): ${goodTorrents.length}`);
  console.log(`   High quality (50+ seeders): ${highQualityTorrents.length}`);
  
  if (goodTorrents.length < 3) {
    console.log(`❌ Poor quality indexers - only ${goodTorrents.length} decent torrents found`);
  } else {
    console.log(`✅ Decent quality - ${goodTorrents.length} good torrents available`);
  }
  
} catch (error) {
  console.error('❌ Search failed:', error.message);
}



