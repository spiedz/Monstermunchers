/**
 * Manual upload trigger for stuck videos
 */

import { uploadToFileMoon } from './src/filemoonUploader.js';
import { getVideo } from './src/database.js';

const videoId = parseInt(process.argv[2]);

if (!videoId) {
  console.error('Usage: node manual-upload.js <videoId>');
  process.exit(1);
}

const video = getVideo(videoId);

if (!video) {
  console.error(`Video ${videoId} not found`);
  process.exit(1);
}

if (!video.file_path) {
  console.error(`Video ${videoId} has no file_path`);
  process.exit(1);
}

console.log(`Starting manual upload for: ${video.title}`);
console.log(`File: ${video.file_path}`);

uploadToFileMoon(videoId, video.file_path, video.title)
  .then(() => {
    console.log('✅ Upload complete!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Upload failed:', error);
    process.exit(1);
  });




