/**
 * * Debug 354 Seeder Torrent
 * * Check why the 354-seeder torrent is not being selected
 */

import { searchTVSeasonPack, selectBestTorrent } from './src/jackettService.js';
import chalk from 'chalk';

console.log(chalk.cyan('🔍 Debugging 354 Seeder Torrent Selection...\n'));

try {
  const torrents = await searchTVSeasonPack('Rick and Morty', 3);
  
  // * Find the 354-seeder torrent
  const highSeederTorrent = torrents.find(t => t.seeders === 354);
  
  if (highSeederTorrent) {
    console.log(chalk.green('✅ Found 354-seeder torrent:'));
    console.log(chalk.green(`   ${highSeederTorrent.title}`));
    console.log(chalk.green(`   Size: ${(highSeederTorrent.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
    console.log(chalk.green(`   Seeders: ${highSeederTorrent.seeders} | Peers: ${highSeederTorrent.peers || 'N/A'}`));
    console.log(chalk.green(`   Indexer: ${highSeederTorrent.indexer}`));
    console.log(chalk.green(`   Quality: ${highSeederTorrent.quality} | Resolution: ${highSeederTorrent.resolution}`));
    
    // * Test selectBestTorrent with this specific torrent
    console.log(chalk.yellow('\n🎯 Testing selectBestTorrent with 354-seeder torrent...'));
    
    const result = selectBestTorrent([highSeederTorrent], {
      searchTitle: 'Rick and Morty S03',
      minSeeders: 5,
      preferredQuality: '1080p',
      maxSizeGB: 100,
      minSizeGB: 10
    });
    
    if (result) {
      console.log(chalk.green('✅ selectBestTorrent selected it!'));
      console.log(chalk.green(`   Selected: ${result.title}`));
    } else {
      console.log(chalk.red('❌ selectBestTorrent rejected it!'));
      
      // * Check why it was rejected
      const sizeGB = highSeederTorrent.size / 1024 / 1024 / 1024;
      console.log(chalk.yellow('🔍 Rejection reasons:'));
      console.log(chalk.gray(`   Size: ${sizeGB.toFixed(1)}GB (min required: 10GB)`));
      console.log(chalk.gray(`   Seeders: ${highSeederTorrent.seeders} (min required: 5)`));
      console.log(chalk.gray(`   Quality: ${highSeederTorrent.quality}`));
    }
  } else {
    console.log(chalk.red('❌ 354-seeder torrent not found in results'));
  }
  
} catch (error) {
  console.error(chalk.red('❌ Debug failed:'), error.message);
  console.error(chalk.gray(error.stack));
}




