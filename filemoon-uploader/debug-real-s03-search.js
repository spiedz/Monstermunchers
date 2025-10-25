/**
 * * Debug Real S03 Search
 * * Test the actual season pack search logic used by the system
 */

import { searchTVSeasonPack, selectBestTorrent } from './src/jackettService.js';
import chalk from 'chalk';

console.log(chalk.cyan('🔍 Debugging Real S03 Season Pack Search...\n'));

try {
  console.log(chalk.yellow('🔍 Searching for: Rick and Morty S03 (Season Pack)'));
  
  // * This is what the real system does
  const torrents = await searchTVSeasonPack('Rick and Morty', 3);
  
  console.log(chalk.green(`✅ Found ${torrents.length} season pack torrents\n`));
  
  if (torrents.length > 0) {
    console.log(chalk.yellow('📊 All Season Pack Results:'));
    torrents.forEach((torrent, i) => {
      console.log(chalk.cyan(`${i + 1}. ${torrent.title}`));
      console.log(chalk.gray(`   Size: ${(torrent.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
      console.log(chalk.gray(`   Seeders: ${torrent.seeders} | Peers: ${torrent.peers || 'N/A'}`));
      console.log(chalk.gray(`   Indexer: ${torrent.indexer}`));
      console.log(chalk.gray(`   Quality: ${torrent.quality} | Resolution: ${torrent.resolution}`));
      console.log('');
    });
    
    console.log(chalk.yellow('🎯 Applying selectBestTorrent with season pack settings...'));
    
    // * This is what the real system does - use selectBestTorrent with season pack settings
    const bestSeasonPack = selectBestTorrent(torrents, {
      searchTitle: 'Rick and Morty S03',
      minSeeders: 5,
      preferredQuality: '1080p',
      maxSizeGB: 100, // * Season packs can be large
      minSizeGB: 10   // * Minimum size for season pack
    });
    
    if (bestSeasonPack) {
      console.log(chalk.green('🏆 SELECTED TORRENT:'));
      console.log(chalk.green(`   ${bestSeasonPack.title}`));
      console.log(chalk.green(`   Size: ${(bestSeasonPack.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
      console.log(chalk.green(`   Seeders: ${bestSeasonPack.seeders} | Peers: ${bestSeasonPack.peers || 'N/A'}`));
      console.log(chalk.green(`   Indexer: ${bestSeasonPack.indexer}`));
      console.log(chalk.green(`   Quality: ${bestSeasonPack.quality} | Resolution: ${bestSeasonPack.resolution}`));
      
      // * Check if it's the kickass torrent
      if (bestSeasonPack.indexer && bestSeasonPack.indexer.toLowerCase().includes('kickass')) {
        console.log(chalk.red('❌ PROBLEM: Selected kickass torrent!'));
        
        // * Find better alternatives
        const betterTorrents = torrents.filter(t => 
          t.indexer && t.indexer.toLowerCase().includes('torrentleech') && 
          t.seeders > bestSeasonPack.seeders
        );
        
        if (betterTorrents.length > 0) {
          console.log(chalk.yellow('🔍 Better alternatives found:'));
          betterTorrents.slice(0, 3).forEach((torrent, i) => {
            console.log(chalk.yellow(`   ${i + 1}. ${torrent.title}`));
            console.log(chalk.gray(`      Size: ${(torrent.size / 1024 / 1024 / 1024).toFixed(1)}GB | Seeders: ${torrent.seeders}`));
          });
        }
      } else {
        console.log(chalk.green('✅ GOOD: Selected non-kickass torrent'));
      }
    } else {
      console.log(chalk.red('❌ No suitable season pack found!'));
    }
  } else {
    console.log(chalk.red('❌ No season pack results found!'));
  }
  
} catch (error) {
  console.error(chalk.red('❌ Search failed:'), error.message);
  console.error(chalk.gray(error.stack));
}




