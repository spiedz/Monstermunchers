/**
 * * Check S04 Season Pack Selection
 * * Check which torrent was selected for Rick and Morty Season 4
 */

import { searchTVSeasonPack, selectBestTorrent } from './src/jackettService.js';
import chalk from 'chalk';

console.log(chalk.cyan('🔍 Checking Rick and Morty S04 Season Pack Selection...\n'));

try {
  const torrents = await searchTVSeasonPack('Rick and Morty', 4);
  
  console.log(chalk.green(`✅ Found ${torrents.length} season pack torrents\n`));
  
  if (torrents.length > 0) {
    console.log(chalk.yellow('📊 Top 5 Results:'));
    torrents.slice(0, 5).forEach((torrent, i) => {
      console.log(chalk.cyan(`${i + 1}. ${torrent.title}`));
      console.log(chalk.gray(`   Size: ${(torrent.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
      console.log(chalk.gray(`   Seeders: ${torrent.seeders} | Peers: ${torrent.peers || 'N/A'}`));
      console.log(chalk.gray(`   Indexer: ${torrent.indexer}`));
      console.log(chalk.gray(`   Quality: ${torrent.quality} | Resolution: ${torrent.resolution}`));
      console.log('');
    });
    
    console.log(chalk.yellow('🎯 Applying selectBestTorrent with season pack settings...'));
    
    const bestSeasonPack = selectBestTorrent(torrents, {
      searchTitle: 'Rick and Morty S04',
      minSeeders: 5,
      preferredQuality: '1080p',
      maxSizeGB: 100,
      minSizeGB: 10
    });
    
    if (bestSeasonPack) {
      console.log(chalk.green('🏆 SELECTED TORRENT:'));
      console.log(chalk.green(`   ${bestSeasonPack.title}`));
      console.log(chalk.green(`   Size: ${(bestSeasonPack.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
      console.log(chalk.green(`   Seeders: ${bestSeasonPack.seeders} | Peers: ${bestSeasonPack.peers || 'N/A'}`));
      console.log(chalk.green(`   Indexer: ${bestSeasonPack.indexer}`));
      console.log(chalk.green(`   Quality: ${bestSeasonPack.quality} | Resolution: ${bestSeasonPack.resolution}`));
    } else {
      console.log(chalk.red('❌ No suitable season pack found!'));
    }
  } else {
    console.log(chalk.red('❌ No season pack results found!'));
  }
  
} catch (error) {
  console.error(chalk.red('❌ Search failed:'), error.message);
}




