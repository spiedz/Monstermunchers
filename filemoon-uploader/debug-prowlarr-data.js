/**
 * * Debug Prowlarr Data
 * * Check what data is actually available in Prowlarr results
 */

import { searchTorrents } from './src/jackettService.js';
import chalk from 'chalk';

console.log(chalk.cyan('🔍 Debugging Prowlarr Data Structure...\n'));

try {
  console.log(chalk.yellow('🔍 Searching for: Rick and Morty S03'));
  
  const results = await searchTorrents('Rick and Morty S03', '5000');
  
  console.log(chalk.green(`✅ Found ${results.length} results\n`));
  
  if (results.length > 0) {
    console.log(chalk.yellow('📊 First 3 Results (Raw Data):'));
    results.slice(0, 3).forEach((torrent, i) => {
      console.log(chalk.cyan(`${i + 1}. ${torrent.title}`));
      console.log(chalk.gray('   Raw data keys:'), Object.keys(torrent));
      console.log(chalk.gray('   Size:'), torrent.size);
      console.log(chalk.gray('   Seeders:'), torrent.seeders);
      console.log(chalk.gray('   Grabs:'), torrent.grabs);
      console.log(chalk.gray('   Peers:'), torrent.peers);
      console.log(chalk.gray('   Indexer:'), torrent.indexer);
      console.log(chalk.gray('   Quality:'), torrent.quality);
      console.log(chalk.gray('   Resolution:'), torrent.resolution);
      console.log('');
    });
  } else {
    console.log(chalk.red('❌ No results found!'));
  }
  
} catch (error) {
  console.error(chalk.red('❌ Search failed:'), error.message);
  console.error(chalk.gray(error.stack));
}




