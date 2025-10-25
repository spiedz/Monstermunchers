import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const RUTORRENT_CONFIG = {
  url: process.env.RUTORRENT_URL || 'https://spiedz.moon.usbx.me',
  username: process.env.RUTORRENT_USER || 'spiedz',
  password: process.env.RUTORRENT_PASS
};

console.log('🔍 Debugging ruTorrent API response format...\n');

(async () => {
  try {
    const response = await axios.post(
      `${RUTORRENT_CONFIG.url}/rutorrent/plugins/httprpc/action.php`,
      'mode=list',
      {
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${RUTORRENT_CONFIG.username}:${RUTORRENT_CONFIG.password}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        timeout: 10000
      }
    );

    console.log('✅ API Response received\n');
    
    const torrents = response.data?.t || {};
    const hashes = Object.keys(torrents);
    
    console.log(`Found ${hashes.length} torrents:\n`);
    
    hashes.forEach(hash => {
      const data = torrents[hash];
      console.log(`Hash: ${hash}`);
      console.log(`Raw data array:`, data);
      console.log(`Length: ${data.length}`);
      console.log('');
      console.log('Indices:');
      data.forEach((value, index) => {
        console.log(`  [${index}] = ${value}`);
      });
      console.log('\n---\n');
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
})();

