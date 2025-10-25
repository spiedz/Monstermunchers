import axios from 'axios';
import dotenv from 'dotenv';
import FormData from 'form-data';

dotenv.config();

const baseURL = process.env.RUTORRENT_URL || 'https://spiedz.moon.usbx.me';
const username = process.env.RUTORRENT_USER || 'spiedz';
const password = process.env.RUTORRENT_PASS;

console.log('🧪 Testing ruTorrent HTTP API...\n');
console.log(`URL: ${baseURL}`);
console.log(`User: ${username}\n`);

// Test magnet
const testMagnet = 'magnet:?xt=urn:btih:52255C75A5E71A4BEE683D20EA4464945EF87B77&dn=Rick%20and%20Morty%20S08E06&tr=udp://tracker.opentrackr.org:1337';

async function test() {
  try {
    // Method 1: POST with form data
    console.log('Method 1: POST /rutorrent/php/addtorrent.php (form-data)');
    const form = new FormData();
    form.append('url', testMagnet);
    
    const response1 = await axios.post(
      `${baseURL}/rutorrent/php/addtorrent.php`,
      form,
      {
        auth: {
          username: username,
          password: password
        },
        headers: form.getHeaders(),
        validateStatus: () => true
      }
    );
    
    console.log(`  Status: ${response1.status}`);
    console.log(`  Response: ${JSON.stringify(response1.data).slice(0, 200)}\n`);
    
    if (response1.status === 200) {
      console.log('✅ SUCCESS! Torrent added via form-data!\n');
      return;
    }
    
    // Method 2: GET with query params
    console.log('Method 2: GET /rutorrent/php/addtorrent.php (query params)');
    const response2 = await axios.get(
      `${baseURL}/rutorrent/php/addtorrent.php?url=${encodeURIComponent(testMagnet)}`,
      {
        auth: {
          username: username,
          password: password
        },
        validateStatus: () => true
      }
    );
    
    console.log(`  Status: ${response2.status}`);
    console.log(`  Response: ${JSON.stringify(response2.data).slice(0, 200)}\n`);
    
    if (response2.status === 200) {
      console.log('✅ SUCCESS! Torrent added via GET!\n');
      return;
    }
    
    // Method 3: Direct POST with body
    console.log('Method 3: POST /rutorrent/php/addtorrent.php (urlencoded)');
    const response3 = await axios.post(
      `${baseURL}/rutorrent/php/addtorrent.php`,
      `url=${encodeURIComponent(testMagnet)}`,
      {
        auth: {
          username: username,
          password: password
        },
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        validateStatus: () => true
      }
    );
    
    console.log(`  Status: ${response3.status}`);
    console.log(`  Response: ${JSON.stringify(response3.data).slice(0, 200)}\n`);
    
    if (response3.status === 200) {
      console.log('✅ SUCCESS! Torrent added via POST!\n');
      return;
    }
    
    console.log('❌ None of the methods worked');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
  }
}

test();



