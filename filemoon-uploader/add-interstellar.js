import { addVideo } from './src/database.js';

console.log('📽️  Adding Interstellar to queue...\n');

try {
  const video = addVideo({
    title: 'Interstellar',
    type: 'movie',
    priority: 10
  });
  
  console.log('✅ Added successfully!');
  console.log(`   ID: ${video.id}`);
  console.log(`   Title: ${video.title}`);
  console.log(`   Status: ${video.status}`);
  console.log(`   Priority: ${video.priority}`);
} catch (error) {
  console.error('❌ Error:', error.message);
}

