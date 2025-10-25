/**
 * * Debug Filtering Issue
 * * Check why the best torrents are being filtered out
 */

import { searchTorrents } from './src/jackettService.js';
import chalk from 'chalk';

console.log(chalk.cyan('🔍 Debugging Why Best Torrents Are Filtered Out...\n'));

try {
  console.log(chalk.yellow('🔍 Searching for: Rick and Morty S03'));
  
  const results = await searchTorrents('Rick and Morty S03', '5000');
  
  console.log(chalk.green(`✅ Found ${results.length} results from Prowlarr\n`));
  
  // * Look for the specific torrents you mentioned
  const targetTorrents = [
    'Rick.and.Morty.S03.1080p.BluRay.x265',
    'Rick and Morty (2013) S03 (1080p BluRay x265 10-bit SDR DDP 5 1 English-DarQ)',
    'Rick and Morty S03 UNSENSORED 1080p BluRay x265 RARBG'
  ];
  
  console.log(chalk.yellow('🔍 Looking for your mentioned torrents:'));
  
  targetTorrents.forEach(targetTitle => {
    const found = results.find(r => r.title.includes(targetTitle.split(' ')[0]) && r.title.includes('S03'));
    
    if (found) {
      console.log(chalk.green(`✅ FOUND: ${found.title}`));
      console.log(chalk.gray(`   Size: ${(found.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
      console.log(chalk.gray(`   Seeders: ${found.seeders} | Peers: ${found.peers || 'N/A'}`));
      console.log(chalk.gray(`   Indexer: ${found.indexer}`));
      console.log(chalk.gray(`   Quality: ${found.quality} | Resolution: ${found.resolution}`));
      
      // * Check why it might be filtered out
      const sizeGB = found.size / 1024 / 1024 / 1024;
      const hasSeasonPackMarkers = /S\d{1,2}(?!E\d)|Season\s*\d+|Complete|Pack|Box/i.test(found.title);
      const hasMultipleEpisodes = /S\d+E\d+.*S\d+E\d+/i.test(found.title);
      const isLargeSize = sizeGB > 10;
      const hasSeasonQuality = /1080p|720p|BluRay|WEB-DL/i.test(found.title);
      const isSeasonPack = (hasSeasonPackMarkers || hasMultipleEpisodes) && isLargeSize && hasSeasonQuality;
      
      console.log(chalk.gray(`   Season Pack Detection:`));
      console.log(chalk.gray(`     Has Season Markers: ${hasSeasonPackMarkers}`));
      console.log(chalk.gray(`     Has Multiple Episodes: ${hasMultipleEpisodes}`));
      console.log(chalk.gray(`     Is Large Size (>10GB): ${isLargeSize}`));
      console.log(chalk.gray(`     Has Season Quality: ${hasSeasonQuality}`));
      console.log(chalk.gray(`     IS SEASON PACK: ${isSeasonPack}`));
      console.log('');
    } else {
      console.log(chalk.red(`❌ NOT FOUND: ${targetTitle}`));
    }
  });
  
  // * Show what IS being detected as season packs
  console.log(chalk.yellow('📊 What IS being detected as season packs:'));
  const seasonPackPatterns = [
    /S\d{1,2}(?!E\d)|Season\s*\d+|Complete|Pack|Box/i,
    /S\d+E\d+.*S\d+E\d+/i
  ];
  
  const seasonPacks = results.filter(r => {
    const title = r.title;
    const sizeGB = r.size / 1024 / 1024 / 1024;
    const hasSeasonPackMarkers = seasonPackPatterns.some(pattern => pattern.test(title));
    const hasMultipleEpisodes = /S\d+E\d+.*S\d+E\d+/i.test(title);
    const isLargeSize = sizeGB > 10;
    const hasSeasonQuality = /1080p|720p|BluRay|WEB-DL/i.test(title);
    return (hasSeasonPackMarkers || hasMultipleEpisodes) && isLargeSize && hasSeasonQuality;
  });
  
  console.log(chalk.cyan(`Found ${seasonPacks.length} torrents detected as season packs:`));
  seasonPacks.slice(0, 5).forEach((torrent, i) => {
    console.log(chalk.cyan(`${i + 1}. ${torrent.title}`));
    console.log(chalk.gray(`   Size: ${(torrent.size / 1024 / 1024 / 1024).toFixed(1)}GB | Seeders: ${torrent.seeders}`));
  });
  
} catch (error) {
  console.error(chalk.red('❌ Search failed:'), error.message);
  console.error(chalk.gray(error.stack));
}




