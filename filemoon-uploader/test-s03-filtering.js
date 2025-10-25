/**
 * * Test S03 Torrent Filtering
 * * Tests with your actual Prowlarr results for Rick and Morty S03
 */

import chalk from 'chalk';

console.log(chalk.cyan('🧪 Testing S03 Torrent Filtering with Real Prowlarr Data...\n'));

// * Your actual Prowlarr results for Rick and Morty S03
const s03Torrents = [
  {
    title: "Rick And Morty S03 1080p Amazon WEB-DL DD+5 1 H 264-QOQ",
    size: 4.8 * 1024 * 1024 * 1024, // 4.8 GiB
    seeders: 128,
    grabs: 2023,
    indexer: "TorrentLeech",
    quality: "WEB-DL",
    resolution: "1080p",
    age: 2933
  },
  {
    title: "Rick and Morty S03 1080p BluRay REMUX AVC TrueHD 5 1-EPSiLON",
    size: 18.1 * 1024 * 1024 * 1024, // 18.1 GiB
    seeders: 106,
    grabs: 2019,
    indexer: "TorrentLeech",
    quality: "BluRay",
    resolution: "1080p",
    age: 2708
  },
  {
    title: "Rick and Morty (2013) S03 (1080p BDRip x265 10bit AC3 5 1 - ArcX)[TAoE]",
    size: 4 * 1024 * 1024 * 1024, // 4 GiB
    seeders: 71,
    grabs: 1590,
    indexer: "TorrentLeech",
    quality: "BluRay",
    resolution: "1080p",
    age: 1577
  },
  {
    title: "Rick and Morty S03 1080p BluRay DDP 5 1 x265-edge2020",
    size: 3.8 * 1024 * 1024 * 1024, // 3.8 GiB
    seeders: 69,
    grabs: 289,
    indexer: "TorrentLeech",
    quality: "BluRay",
    resolution: "1080p",
    age: 50
  },
  {
    title: "Rick.And.Morty.S03.COMPLETE.1080p.Bluray.NVENC.x264-SURGE",
    size: 3.6 * 1024 * 1024 * 1024, // 3.6 GiB
    seeders: 13,
    grabs: 65,
    indexer: "kickasstorrents.ws",
    quality: "BluRay",
    resolution: "1080p",
    age: 365
  }
];

console.log(chalk.yellow('📊 S03 Torrents from Prowlarr:'));
s03Torrents.forEach((torrent, i) => {
  console.log(chalk.gray(`${i + 1}. ${torrent.title}`));
  console.log(chalk.gray(`   Size: ${(torrent.size / 1024 / 1024 / 1024).toFixed(1)}GB | Seeders: ${torrent.seeders} | Grabs: ${torrent.grabs} | Indexer: ${torrent.indexer}`));
});

// * Apply filtering logic
console.log(chalk.cyan('\n🔍 Applying Filtering Logic...\n'));

const trustedGroups = ['YTS', 'YIFY', 'RARBG', 'PSA', 'FGT', 'EVO', 'SPARKS', 'AMZN', 'GalaxyRG', 'TGx', 'ETRG', 'ION10', 'NTb', 'FLUX', 'playWEB', 'TEPES'];
const trustedTVGroups = ['KILLERS', 'DIMENSION', 'TBS', 'AFG', 'MeGusta', 'SYNCOPY', 'MZABI', 'MIXED', 'GLHF', 'CAKES', 'NTG'];

s03Torrents.forEach((torrent, i) => {
  // * Calculate scores
  torrent.titleScore = calculateTitleMatch(torrent.title, "Rick and Morty S03");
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
  
  // * Season pack detection
  const hasSeasonPackMarkers = /S\d{1,2}(?!E\d)|Season\s*\d+|Complete|Pack|Box/i.test(torrent.title);
  const hasMultipleEpisodes = /S\d+E\d+.*S\d+E\d+/i.test(torrent.title);
  const isLargeSize = (torrent.size / 1024 / 1024 / 1024) > 2;
  const hasSeasonQuality = /1080p|720p|BluRay|WEB-DL/i.test(torrent.title);
  torrent.isSeasonPack = (hasSeasonPackMarkers || hasMultipleEpisodes) && isLargeSize && hasSeasonQuality;
  
  console.log(chalk.cyan(`📋 Torrent ${i + 1}: ${torrent.title.substring(0, 60)}...`));
  console.log(chalk.gray(`   Title Score: ${torrent.titleScore}`));
  console.log(chalk.gray(`   Season Pack: ${torrent.isSeasonPack ? '✅ YES' : '❌ NO'}`));
  console.log(chalk.gray(`   Single File: ${torrent.likelySingleFile ? '✅ YES' : '❌ NO'}`));
  console.log(chalk.gray(`   Trusted Group: ${torrent.trustedGroup ? '✅ YES' : '❌ NO'}`));
  console.log(chalk.gray(`   TorrentLeech: ${torrent.isTorrentLeech ? '✅ YES' : '❌ NO'}`));
  console.log(chalk.gray(`   REPACK/PROPER: ${torrent.hasQualityTag ? '✅ YES' : '❌ NO'}`));
  console.log('');
});

// * Sort using current logic
console.log(chalk.yellow('🔄 Sorting with Current Logic...\n'));

s03Torrents.sort((a, b) => {
  // * 1. Season packs first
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
  
  // * 6. Grab count
  if (a.grabs !== b.grabs) {
    return b.grabs - a.grabs;
  }
  
  // * 7. Title match score
  if (a.titleScore !== b.titleScore) {
    return b.titleScore - a.titleScore;
  }
  
  // * 8. Trusted groups
  if (a.trustedGroup !== b.trustedGroup) {
    return b.trustedGroup ? -1 : 1;
  }
  
  // * 9. Quality score
  const qualityScores = { 'WEB-DL': 5, 'BluRay': 4, 'WEBRip': 3, 'HDTV': 2, 'Unknown': 1 };
  const aQualityScore = qualityScores[a.quality] || 0;
  const bQualityScore = qualityScores[b.quality] || 0;
  if (aQualityScore !== bQualityScore) {
    return bQualityScore - aQualityScore;
  }
  
  // * 10. Size
  return a.size - b.size;
});

console.log(chalk.green('🏆 RANKING RESULTS:'));
s03Torrents.forEach((torrent, i) => {
  const rank = i + 1;
  const color = rank === 1 ? 'green' : rank <= 3 ? 'yellow' : 'red';
  console.log(chalk[color](`${rank}. ${torrent.title}`));
  console.log(chalk.gray(`   Size: ${(torrent.size / 1024 / 1024 / 1024).toFixed(1)}GB | Seeders: ${torrent.seeders} | Grabs: ${torrent.grabs} | Indexer: ${torrent.indexer}`));
  console.log(chalk.gray(`   Season Pack: ${torrent.isSeasonPack ? '✅' : '❌'} | TorrentLeech: ${torrent.isTorrentLeech ? '✅' : '❌'}`));
  console.log('');
});

// * Check what went wrong
const selected = s03Torrents[0];
const kickassTorrent = s03Torrents.find(t => t.indexer === 'kickasstorrents.ws');

console.log(chalk.red('🚨 ANALYSIS:'));
console.log(chalk.red(`Selected: ${selected.title}`));
console.log(chalk.red(`Kickass torrent rank: ${s03Torrents.indexOf(kickassTorrent) + 1}`));

if (kickassTorrent && s03Torrents.indexOf(kickassTorrent) < 3) {
  console.log(chalk.red('❌ PROBLEM: Kickass torrent is ranked too high!'));
  console.log(chalk.red(`   Kickass: ${kickassTorrent.grabs} grabs, ${kickassTorrent.seeders} seeders`));
  console.log(chalk.red(`   Best: ${selected.grabs} grabs, ${selected.seeders} seeders`));
} else {
  console.log(chalk.green('✅ GOOD: Kickass torrent is ranked low'));
}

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




