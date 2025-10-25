import { basename } from 'path';

/**
 * Validate that a file name reasonably matches the expected title
 * @param {string} filePath - Full path to the video file
 * @param {string} expectedTitle - Expected movie/video title
 * @param {string} torrentHash - Expected torrent hash
 * @returns {{valid: boolean, confidence: number, reason: string}}
 */
export function validateFileMatch(filePath, expectedTitle, torrentHash) {
  const fileName = basename(filePath).toLowerCase();
  const titleNormalized = expectedTitle.toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  const titleWords = titleNormalized.split(' ').filter(w => w.length > 2);
  
  // * Count how many title words appear in the filename
  let matchedWords = 0;
  for (const word of titleWords) {
    if (fileName.includes(word)) {
      matchedWords++;
    }
  }
  
  const matchRatio = matchedWords / titleWords.length;
  
  // * Require at least 50% of significant words to match
  if (matchRatio >= 0.5) {
    return {
      valid: true,
      confidence: matchRatio,
      reason: `Matched ${matchedWords}/${titleWords.length} title words`
    };
  }
  
  return {
    valid: false,
    confidence: matchRatio,
    reason: `Only matched ${matchedWords}/${titleWords.length} title words (need 50%+)`
  };
}

/**
 * Log validation details for debugging
 */
export function logValidation(videoId, title, filePath, validation) {
  const emoji = validation.valid ? '✅' : '⚠️';
  console.log(`${emoji} File validation for Video ${videoId}: ${title}`);
  console.log(`   File: ${basename(filePath)}`);
  console.log(`   ${validation.reason}`);
  console.log(`   Confidence: ${(validation.confidence * 100).toFixed(1)}%`);
}

