import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const RUTORRENT_CONFIG = {
  url: process.env.RUTORRENT_URL,
  username: process.env.RUTORRENT_USER,
  password: process.env.RUTORRENT_PASS
};

const testMagnet = 'magnet:?xt=urn:btih:90D3277AA33F639C3533A6D7015E3002C892E2D5&dn=The.Matrix.1999.1080p.BluRay.DDP5.1.x265.10bit-GalaxyRG265';

console.log('🧪 TESTING RUTORRENT ADD TORRENT\n');
console.log('ruTorrent URL:', RUTORRENT_CONFIG.url);
console.log('Username:', RUTORRENT_CONFIG.username);
console.log('Magnet (truncated):', testMagnet.substring(0, 80) + '...');
console.log('\n---\n');

async function testAddTorrent() {
  const testUrls = [
    `/rutorrent/php/addtorrent.php?url=${encodeURIComponent(testMagnet)}`,
    `/php/addtorrent.php?url=${encodeURIComponent(testMagnet)}`,
    `/addtorrent.php?url=${encodeURIComponent(testMagnet)}`
  ];
  
  for (const path of testUrls) {
    console.log(`\n📤 Testing: ${RUTORRENT_CONFIG.url}${path.substring(0, 50)}...`);
    
    try {
      const response = await axios.post(
        `${RUTORRENT_CONFIG.url}${path}`,
        {},
        {
          headers: {
            'Authorization': 'Basic ' + Buffer.from(`${RUTORRENT_CONFIG.username}:${RUTORRENT_CONFIG.password}`).toString('base64')
          },
          timeout: 10000,
          validateStatus: () => true // Accept any status
        }
      );
      
      console.log(`✅ Status: ${response.status}`);
      console.log(`📦 Response:`, response.data ? JSON.stringify(response.data).substring(0, 200) : 'Empty');
      
    } catch (error) {
      console.log(`❌ Error: ${error.message}`);
    }
  }
}

testAddTorrent();


