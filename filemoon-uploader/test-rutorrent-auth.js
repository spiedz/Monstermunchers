import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const baseURL = process.env.RUTORRENT_URL;
const username = process.env.RUTORRENT_USER;
const password = process.env.RUTORRENT_PASS;

console.log('🔐 Testing ruTorrent authentication methods...\n');

async function test() {
  try {
    // Method 1: Basic Auth
    console.log('Method 1: HTTP Basic Auth');
    const response1 = await axios.get(`${baseURL}/rutorrent/`, {
      auth: {
        username: username,
        password: password
      },
      validateStatus: () => true,
      maxRedirects: 0
    });
    console.log(`  Status: ${response1.status}`);
    console.log(`  Headers: ${JSON.stringify(response1.headers).slice(0, 150)}`);
    console.log('');
    
    // Method 2: Try to login and get cookies
    console.log('Method 2: Session with cookies');
    const loginResponse = await axios.post(
      `${baseURL}/rutorrent/`,
      `username=${username}&password=${password}`,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        validateStatus: () => true,
        maxRedirects: 0
      }
    );
    console.log(`  Status: ${loginResponse.status}`);
    const cookies = loginResponse.headers['set-cookie'];
    console.log(`  Cookies: ${cookies || 'none'}`);
    console.log('');
    
    // Method 3: Check if there's a login page
    console.log('Method 3: Check main page');
    const mainPage = await axios.get(`${baseURL}/rutorrent/`, {
      validateStatus: () => true,
      maxRedirects: 5
    });
    console.log(`  Status: ${mainPage.status}`);
    const hasLoginForm = mainPage.data.includes('login') || mainPage.data.includes('password');
    console.log(`  Has login form: ${hasLoginForm}`);
    console.log('');
    
    // Method 4: Try direct PHP file with auth
    console.log('Method 4: Direct PHP with Basic Auth Header');
    const authHeader = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64');
    const response4 = await axios.post(
      `${baseURL}/rutorrent/php/addtorrent.php`,
      '',
      {
        headers: {
          'Authorization': authHeader
        },
        validateStatus: () => true
      }
    );
    console.log(`  Status: ${response4.status}`);
    console.log(`  Response snippet: ${JSON.stringify(response4.data).slice(0, 100)}`);
    console.log('');
    
    // Print summary
    console.log('📊 Summary:');
    if (response1.status === 200) {
      console.log('✅ Basic Auth works for main page!');
    }
    if (response4.status !== 401) {
      console.log('✅ Basic Auth works for PHP files!');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

test();



