import { deleteVideo } from './src/database.js';

console.log('🗑️  Removing Joker (ID: 13) from queue...\n');

try {
  deleteVideo(13);
  console.log('✅ Joker removed successfully!');
} catch (error) {
  console.error('❌ Error:', error.message);
}

