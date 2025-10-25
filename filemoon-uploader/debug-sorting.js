/**
 * * Debug Sorting Logic
 * * Test the season pack sorting logic with the actual torrents
 */

import { searchTVSeasonPack } from './src/jackettService.js';
import chalk from 'chalk';

console.log(chalk.cyan('🔍 Debugging Season Pack Sorting Logic...\n'));

try {
  const torrents = await searchTVSeasonPack('Rick and Morty', 3);
  
  // * Find the specific torrents we care about
  const torrent354 = torrents.find(t => t.seeders === 354);
  const torrentYELLOWBiRD = torrents.find(t => t.title.includes('YELLOWBiRD'));
  
  if (torrent354 && torrentYELLOWBiRD) {
    console.log(chalk.yellow('🔍 Comparing two specific torrents:'));
    
    console.log(chalk.cyan('Torrent A (354 seeders):'));
    console.log(chalk.gray(`   Title: ${torrent354.title}`));
    console.log(chalk.gray(`   Seeders: ${torrent354.seeders}`));
    console.log(chalk.gray(`   Peers: ${torrent354.peers || 'N/A'}`));
    console.log(chalk.gray(`   Indexer: ${torrent354.indexer}`));
    console.log(chalk.gray(`   Quality: ${torrent354.quality}`));
    console.log(chalk.gray(`   Size: ${(torrent354.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
    
    console.log(chalk.cyan('Torrent B (YELLOWBiRD):'));
    console.log(chalk.gray(`   Title: ${torrentYELLOWBiRD.title}`));
    console.log(chalk.gray(`   Seeders: ${torrentYELLOWBiRD.seeders}`));
    console.log(chalk.gray(`   Peers: ${torrentYELLOWBiRD.peers || 'N/A'}`));
    console.log(chalk.gray(`   Indexer: ${torrentYELLOWBiRD.indexer}`));
    console.log(chalk.gray(`   Quality: ${torrentYELLOWBiRD.quality}`));
    console.log(chalk.gray(`   Size: ${(torrentYELLOWBiRD.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
    
    // * Apply the same sorting logic
    console.log(chalk.yellow('\n🔄 Applying sorting logic:'));
    
    // * 1. TorrentLeech priority
    const aIsTorrentLeech = torrent354.indexer && (torrent354.indexer.toLowerCase().includes('torrentleech') || torrent354.indexer.toLowerCase().includes('tl'));
    const bIsTorrentLeech = torrentYELLOWBiRD.indexer && (torrentYELLOWBiRD.indexer.toLowerCase().includes('torrentleech') || torrentYELLOWBiRD.indexer.toLowerCase().includes('tl'));
    console.log(chalk.gray(`   1. TorrentLeech: A=${aIsTorrentLeech}, B=${bIsTorrentLeech}`));
    if (aIsTorrentLeech !== bIsTorrentLeech) {
      const result = bIsTorrentLeech ? 1 : -1;
      console.log(chalk.gray(`   → Result: ${result} (B wins: ${result > 0})`));
    } else {
      console.log(chalk.gray(`   → Tie, continuing to next criteria`));
    }
    
    // * 2. Seeders
    console.log(chalk.gray(`   2. Seeders: A=${torrent354.seeders}, B=${torrentYELLOWBiRD.seeders}`));
    if (torrent354.seeders !== torrentYELLOWBiRD.seeders) {
      const result = torrentYELLOWBiRD.seeders - torrent354.seeders;
      console.log(chalk.gray(`   → Result: ${result} (B wins: ${result > 0})`));
    } else {
      console.log(chalk.gray(`   → Tie, continuing to next criteria`));
    }
    
    // * 3. Peers
    console.log(chalk.gray(`   3. Peers: A=${torrent354.peers || 'N/A'}, B=${torrentYELLOWBiRD.peers || 'N/A'}`));
    if (torrent354.peers !== torrentYELLOWBiRD.peers) {
      const result = (torrentYELLOWBiRD.peers || 0) - (torrent354.peers || 0);
      console.log(chalk.gray(`   → Result: ${result} (B wins: ${result > 0})`));
    } else {
      console.log(chalk.gray(`   → Tie, continuing to next criteria`));
    }
    
    // * 4. REMUX preference
    const aIsRemux = /REMUX/i.test(torrent354.title);
    const bIsRemux = /REMUX/i.test(torrentYELLOWBiRD.title);
    console.log(chalk.gray(`   4. REMUX: A=${aIsRemux}, B=${bIsRemux}`));
    if (aIsRemux !== bIsRemux) {
      const result = bIsRemux ? 1 : -1;
      console.log(chalk.gray(`   → Result: ${result} (B wins: ${result > 0})`));
    } else {
      console.log(chalk.gray(`   → Tie, continuing to next criteria`));
    }
    
    // * 5. Quality score
    const qualityScores = { 'WEB-DL': 5, 'BluRay': 4, 'WEBRip': 3, 'HDTV': 2, 'Unknown': 1 };
    const aQualityScore = qualityScores[torrent354.quality] || 0;
    const bQualityScore = qualityScores[torrentYELLOWBiRD.quality] || 0;
    console.log(chalk.gray(`   5. Quality: A=${aQualityScore} (${torrent354.quality}), B=${bQualityScore} (${torrentYELLOWBiRD.quality})`));
    if (aQualityScore !== bQualityScore) {
      const result = bQualityScore - aQualityScore;
      console.log(chalk.gray(`   → Result: ${result} (B wins: ${result > 0})`));
    } else {
      console.log(chalk.gray(`   → Tie, continuing to next criteria`));
    }
    
    // * 6. Size
    const result = torrent354.size - torrentYELLOWBiRD.size;
    console.log(chalk.gray(`   6. Size: A=${(torrent354.size / 1024 / 1024 / 1024).toFixed(1)}GB, B=${(torrentYELLOWBiRD.size / 1024 / 1024 / 1024).toFixed(1)}GB`));
    console.log(chalk.gray(`   → Result: ${result} (B wins: ${result > 0})`));
    
    console.log(chalk.yellow('\n🏆 Final Result:'));
    if (result > 0) {
      console.log(chalk.green('✅ YELLOWBiRD torrent should be ranked higher'));
    } else {
      console.log(chalk.green('✅ 354-seeder torrent should be ranked higher'));
    }
    
  } else {
    console.log(chalk.red('❌ Could not find both torrents for comparison'));
  }
  
} catch (error) {
  console.error(chalk.red('❌ Debug failed:'), error.message);
  console.error(chalk.gray(error.stack));
}




