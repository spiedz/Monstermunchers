/**
 * * Debug S03 Season Pack Search
 * * Test what happens when searching for the full season
 */

import { searchTVEpisode } from './src/jackettService.js';
import chalk from 'chalk';

console.log(chalk.cyan('🔍 Debugging S03 Season Pack Search...\n'));

try {
  console.log(chalk.yellow('🔍 Searching for: Rick and Morty S03 (Season Pack)'));
  
  // * This is what the system does when you add a full season
  const results = await searchTVEpisode('Rick and Morty', 3, null);
  
  console.log(chalk.green(`✅ Found ${results.length} results\n`));
  
  if (results.length > 0) {
    console.log(chalk.yellow('📊 Top 10 Results:'));
    results.slice(0, 10).forEach((torrent, i) => {
      console.log(chalk.cyan(`${i + 1}. ${torrent.title}`));
      console.log(chalk.gray(`   Size: ${(torrent.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
      console.log(chalk.gray(`   Seeders: ${torrent.seeders} | Grabs: ${torrent.grabs || 'N/A'}`));
      console.log(chalk.gray(`   Indexer: ${torrent.indexer}`));
      console.log(chalk.gray(`   Quality: ${torrent.quality} | Resolution: ${torrent.resolution}`));
      console.log('');
    });
    
    const selected = results[0];
    console.log(chalk.green('🎯 SELECTED TORRENT:'));
    console.log(chalk.green(`   ${selected.title}`));
    console.log(chalk.green(`   Size: ${(selected.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
    console.log(chalk.green(`   Seeders: ${selected.seeders} | Grabs: ${selected.grabs || 'N/A'}`));
    console.log(chalk.green(`   Indexer: ${selected.indexer}`));
    
    // * Check if it's the kickass torrent
    if (selected.indexer && selected.indexer.toLowerCase().includes('kickass')) {
      console.log(chalk.red('❌ PROBLEM: Selected kickass torrent!'));
      
      // * Find better alternatives
      const betterTorrents = results.filter(t => 
        t.indexer && t.indexer.toLowerCase().includes('torrentleech') && 
        (t.grabs > selected.grabs || t.seeders > selected.seeders)
      );
      
      if (betterTorrents.length > 0) {
        console.log(chalk.yellow('🔍 Better alternatives found:'));
        betterTorrents.slice(0, 3).forEach((torrent, i) => {
          console.log(chalk.yellow(`   ${i + 1}. ${torrent.title}`));
          console.log(chalk.gray(`      Size: ${(torrent.size / 1024 / 1024 / 1024).toFixed(1)}GB | Grabs: ${torrent.grabs} | Seeders: ${torrent.seeders}`));
        });
      }
    } else {
      console.log(chalk.green('✅ GOOD: Selected non-kickass torrent'));
    }
  } else {
    console.log(chalk.red('❌ No results found!'));
  }
  
} catch (error) {
  console.error(chalk.red('❌ Search failed:'), error.message);
  console.error(chalk.gray(error.stack));
}




