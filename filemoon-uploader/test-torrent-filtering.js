/**
 * * Test Torrent Filtering
 * * Tests the improved season pack detection and filtering
 */

import Database from 'better-sqlite3';
import chalk from 'chalk';

const db = new Database('./server/database/videos.db');

console.log(chalk.cyan('🧪 Testing Improved Torrent Filtering...\n'));

// * Simulate the torrents from your Prowlarr results
const testTorrents = [
  {
    title: "Rick.and.Morty.S02.1080p.BluRay.x265",
    size: 3.5 * 1024 * 1024 * 1024, // 3.5 GiB
    seeders: 383,
    grabs: 90, // From your Prowlarr data
    indexer: "The Pirate Bay",
    quality: "BluRay",
    resolution: "1080p"
  },
  {
    title: "Rick and Morty (2013) S02 REPACK (1080p BluRay x265 10-bit SDR DDP 5 1 English-DarQ)",
    size: 3.3 * 1024 * 1024 * 1024, // 3.3 GiB
    seeders: 263, // From your Prowlarr data
    grabs: 2429, // From your Prowlarr data
    indexer: "TorrentLeech",
    quality: "BluRay",
    resolution: "1080p"
  },
  {
    title: "Rick and Morty S02 UNSENSORED 1080p BluRay x265 RARBG",
    size: 3.5 * 1024 * 1024 * 1024, // 3.5 GiB
    seeders: 185,
    grabs: 64, // From your Prowlarr data
    indexer: "kickasstorrents.ws",
    quality: "BluRay",
    resolution: "1080p"
  },
  {
    title: "Rick and Morty S03E07 The Ricklantis Mixup 1080p HMAX WEB DL DD5 1 H 264 PH",
    size: 1.2 * 1024 * 1024 * 1024, // 1.2 GiB
    seeders: 178,
    grabs: 12, // From your Prowlarr data
    indexer: "LimeTorrents",
    quality: "WEB-DL",
    resolution: "1080p"
  },
  {
    title: "Rick and Morty S01E11 Ricksy Business 1080p HMAX WEB DL DD5 1 H 264 PHOENiX",
    size: 1.2 * 1024 * 1024 * 1024, // 1.2 GiB
    seeders: 172,
    grabs: 4, // From your Prowlarr data
    indexer: "LimeTorrents",
    quality: "WEB-DL",
    resolution: "1080p"
  }
];

console.log(chalk.yellow('📊 Test Torrents:'));
testTorrents.forEach((torrent, i) => {
  console.log(chalk.gray(`${i + 1}. ${torrent.title}`));
  console.log(chalk.gray(`   Size: ${(torrent.size / 1024 / 1024 / 1024).toFixed(1)}GB | Seeders: ${torrent.seeders} | Grabs: ${torrent.grabs} | Quality: ${torrent.quality}`));
});

// * Apply the new filtering logic
console.log(chalk.cyan('\n🔍 Applying New Filtering Logic...\n'));

const trustedGroups = ['YTS', 'YIFY', 'RARBG', 'PSA', 'FGT', 'EVO', 'SPARKS', 'AMZN', 'GalaxyRG', 'TGx', 'ETRG', 'ION10', 'NTb', 'FLUX', 'playWEB', 'TEPES'];
const trustedTVGroups = ['KILLERS', 'DIMENSION', 'TBS', 'AFG', 'MeGusta', 'SYNCOPY', 'MZABI', 'MIXED', 'GLHF', 'CAKES', 'NTG'];

testTorrents.forEach((torrent, i) => {
  // * Calculate scores
  torrent.titleScore = calculateTitleMatch(torrent.title, "Rick and Morty S02");
  torrent.trustedGroup = trustedGroups.some(group => torrent.title.includes(group));
  torrent.trustedTVGroup = trustedTVGroups.some(group => torrent.title.includes(group));
  torrent.isTorrentLeech = torrent.indexer && (torrent.indexer.toLowerCase().includes('torrentleech') || torrent.indexer.toLowerCase().includes('tl'));
  
  // * REPACK/PROPER detection
  torrent.isRepack = /REPACK/i.test(torrent.title);
  torrent.isProper = /PROPER/i.test(torrent.title);
  torrent.hasQualityTag = torrent.isRepack || torrent.isProper;
  
  // * Single-file detection
  const hasSingleEpisodeMarkers = /S\d{1,2}E\d{1,2}[\s\.\-](?!E\d)/i.test(torrent.title);
  const hasProperNaming = /\.(mkv|mp4|avi)$/i.test(torrent.title) || torrent.title.includes('x264') || torrent.title.includes('x265');
  const reasonableSize = (torrent.size / 1024 / 1024 / 1024) < 8;
  torrent.likelySingleFile = hasSingleEpisodeMarkers && reasonableSize;
  torrent.hasProperNaming = hasProperNaming;
  
  // * Season pack detection (NEW!)
  const hasSeasonPackMarkers = /S\d{1,2}(?!E\d)|Season\s*\d+|Complete|Pack|Box/i.test(torrent.title);
  const hasMultipleEpisodes = /S\d+E\d+.*S\d+E\d+/i.test(torrent.title);
  const isLargeSize = (torrent.size / 1024 / 1024 / 1024) > 2;
  const hasSeasonQuality = /1080p|720p|BluRay|WEB-DL/i.test(torrent.title);
  torrent.isSeasonPack = (hasSeasonPackMarkers || hasMultipleEpisodes) && isLargeSize && hasSeasonQuality;
  
  console.log(chalk.cyan(`📋 Torrent ${i + 1}: ${torrent.title.substring(0, 50)}...`));
  console.log(chalk.gray(`   Title Score: ${torrent.titleScore}`));
  console.log(chalk.gray(`   Season Pack: ${torrent.isSeasonPack ? '✅ YES' : '❌ NO'}`));
  console.log(chalk.gray(`   Single File: ${torrent.likelySingleFile ? '✅ YES' : '❌ NO'}`));
  console.log(chalk.gray(`   Trusted Group: ${torrent.trustedGroup ? '✅ YES' : '❌ NO'}`));
  console.log(chalk.gray(`   TorrentLeech: ${torrent.isTorrentLeech ? '✅ YES' : '❌ NO'}`));
  console.log(chalk.gray(`   REPACK/PROPER: ${torrent.hasQualityTag ? '✅ YES' : '❌ NO'}`));
  console.log('');
});

// * Sort using new logic
console.log(chalk.yellow('🔄 Sorting with New Logic...\n'));

testTorrents.sort((a, b) => {
  // * 1. Season packs first (NEW PRIORITY!)
  if (a.isSeasonPack !== b.isSeasonPack) {
    return b.isSeasonPack ? 1 : -1;
  }
  
  // * 2. Single-file torrents second
  if (a.likelySingleFile !== b.likelySingleFile) {
    return b.likelySingleFile ? 1 : -1;
  }
  
  // * 3. REPACK/PROPER episodes
  if (a.hasQualityTag !== b.hasQualityTag) {
    return b.hasQualityTag ? 1 : -1;
  }
  
  // * 4. TorrentLeech priority
  if (a.isTorrentLeech !== b.isTorrentLeech) {
    return b.isTorrentLeech ? 1 : -1;
  }
  
  // * 5. Seeders
  if (a.seeders !== b.seeders) {
    return b.seeders - a.seeders;
  }
  
  // * 6. Grab count (popularity indicator - more grabs = more trusted)
  if (a.grabs !== b.grabs) {
    return b.grabs - a.grabs;
  }
  
  // * 7. Title match score
  if (a.titleScore !== b.titleScore) {
    return b.titleScore - a.titleScore;
  }
  
  // * 7. Trusted groups
  if (a.trustedGroup !== b.trustedGroup) {
    return b.trustedGroup ? -1 : 1;
  }
  
  // * 8. Quality score
  const qualityScores = { 'WEB-DL': 5, 'BluRay': 4, 'WEBRip': 3, 'HDTV': 2, 'Unknown': 1 };
  const aQualityScore = qualityScores[a.quality] || 0;
  const bQualityScore = qualityScores[b.quality] || 0;
  if (aQualityScore !== bQualityScore) {
    return bQualityScore - aQualityScore;
  }
  
  // * 9. Size
  return a.size - b.size;
});

console.log(chalk.green('🏆 RANKING RESULTS:'));
testTorrents.forEach((torrent, i) => {
  const rank = i + 1;
  const color = rank === 1 ? 'green' : rank <= 3 ? 'yellow' : 'gray';
  console.log(chalk[color](`${rank}. ${torrent.title}`));
  console.log(chalk.gray(`   Size: ${(torrent.size / 1024 / 1024 / 1024).toFixed(1)}GB | Seeders: ${torrent.seeders} | Grabs: ${torrent.grabs} | Quality: ${torrent.quality}`));
  console.log(chalk.gray(`   Season Pack: ${torrent.isSeasonPack ? '✅' : '❌'} | TorrentLeech: ${torrent.isTorrentLeech ? '✅' : '❌'}`));
  console.log('');
});

db.close();

// * Simple title match function
function calculateTitleMatch(title, searchTitle) {
  const searchWords = searchTitle.toLowerCase().split(/\s+/);
  const titleWords = title.toLowerCase().split(/\s+/);
  
  let score = 0;
  let matchedWords = 0;
  
  searchWords.forEach(word => {
    if (titleWords.some(titleWord => titleWord.includes(word))) {
      score += 20;
      matchedWords++;
    }
  });
  
  if (matchedWords === searchWords.length) {
    score += 40; // Bonus for matching all words
  }
  
  return Math.min(score, 100);
}
