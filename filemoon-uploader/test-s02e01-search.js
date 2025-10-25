/**
 * Test Search Results for Stranger Things S02E01
 */

import { searchTVEpisode, selectBestTorrent } from './src/jackettService.js';

async function testSearch() {
  console.log('🔍 Testing: Stranger Things S02E01\n');
  
  try {
    const results = await searchTVEpisode('Stranger Things', 2, 1);
    
    console.log(`\n📊 Found ${results.length} results after filtering\n`);
    
    if (results.length === 0) {
      console.log('❌ No results found!');
      return;
    }
    
    console.log('📋 All Filtered Results:\n');
    console.log('=' .repeat(100));
    
    results.forEach((r, i) => {
      console.log(`\n${i + 1}. ${r.title}`);
      console.log(`   Seeders: ${r.seeders} | Size: ${(r.size / 1024 / 1024 / 1024).toFixed(2)} GB`);
      console.log(`   Quality: ${r.quality} | Resolution: ${r.resolution}`);
      console.log(`   Hash: ${r.infoHash?.substring(0, 16)}...`);
      console.log(`   Indexer: ${r.indexer}`);
    });
    
    console.log('\n' + '='.repeat(100));
    console.log('\n🎯 NOW SELECTING BEST TORRENT...\n');
    
    const searchTitle = 'Stranger Things S02E01';
    const best = selectBestTorrent(results, { searchTitle });
    
    if (best) {
      console.log('=' .repeat(100));
      console.log('✨ SELECTED TORRENT:');
      console.log('=' .repeat(100));
      console.log(`Title: ${best.title}`);
      console.log(`Seeders: ${best.seeders} | Size: ${(best.size / 1024 / 1024 / 1024).toFixed(2)} GB`);
      console.log(`Quality: ${best.quality} | Resolution: ${best.resolution}`);
      console.log(`Hash: ${best.infoHash}`);
      console.log(`Indexer: ${best.indexer}`);
      console.log(`\nSingle File: ${best.likelySingleFile ? '✅ Yes' : '❌ No'}`);
      console.log(`Trusted Group: ${best.trustedGroup || best.trustedTVGroup ? '✅ Yes' : '❌ No'}`);
      console.log(`Title Score: ${best.titleScore || 'N/A'}`);
      console.log('=' .repeat(100));
    } else {
      console.log('\n❌ No suitable torrent selected!');
    }
  } catch (error) {
    console.error(`\n❌ Search failed: ${error.message}`);
    console.error(error.stack);
  }
}

testSearch();






