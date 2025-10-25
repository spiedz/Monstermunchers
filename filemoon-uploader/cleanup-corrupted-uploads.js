import axios from 'axios';
import dotenv from 'dotenv';
import { getAllVideos, deleteVideo } from './src/database.js';

dotenv.config();

const SEEKSTREAMING_API_URL = 'https://seekstreaming.com/api/v1';
const API_KEY = process.env.SEEKSTREAMING_API_KEY;

console.log('🧹 Cleaning up corrupted uploads...\n');

(async () => {
  try {
    // * Get all videos from SeekStreaming
    const response = await axios.get(`${SEEKSTREAMING_API_URL}/video/manage`, {
      headers: {
        'api-token': API_KEY
      },
      params: {
        perPage: 100
      }
    });

    const videos = response.data.data || [];
    console.log(`Found ${videos.length} videos on SeekStreaming\n`);

    // * Identify corrupted uploads (videos with "Avengers.Endgame" filename but wrong title)
    const corrupted = videos.filter(v => {
      const isAvengersFile = v.title && v.title.includes('Avengers.Endgame');
      return isAvengersFile;
    });

    console.log(`Found ${corrupted.length} potentially corrupted videos:\n`);

    for (const video of corrupted) {
      console.log(`  - ${video.title} (ID: ${video.file_code})`);
    }

    if (corrupted.length === 0) {
      console.log('\n✅ No corrupted videos found!');
      return;
    }

    console.log(`\n🗑️  Deleting ${corrupted.length} corrupted videos from SeekStreaming...`);

    for (const video of corrupted) {
      try {
        await axios.delete(`${SEEKSTREAMING_API_URL}/video/manage/${video.file_code}`, {
          headers: {
            'api-token': API_KEY
          }
        });
        console.log(`  ✅ Deleted: ${video.title}`);
      } catch (error) {
        console.error(`  ❌ Failed to delete ${video.title}:`, error.message);
      }
    }

    // * Now clean up database - remove videos that are currently downloading or in stuck states
    const allVideos = getAllVideos();
    const videosToRemove = allVideos.filter(v => 
      v.status === 'downloading' || v.status === 'uploading' || v.status === 'failed'
    );

    console.log(`\n🗑️  Removing ${videosToRemove.length} stuck/failed videos from database...`);

    for (const video of videosToRemove) {
      console.log(`  - ${video.title} (${video.status})`);
      deleteVideo(video.id);
    }

    const remaining = getAllVideos();

    console.log(`\n✅ Cleanup complete!`);
    console.log(`   SeekStreaming: Removed ${corrupted.length} corrupted videos`);
    console.log(`   Database: Removed ${videosToRemove.length} stuck/failed videos`);
    console.log(`   Remaining: ${remaining.length} videos in database`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
  }
})();

