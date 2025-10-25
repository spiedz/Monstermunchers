/**
 * * Check qBittorrent download paths via API
 */

import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

async function checkQBittorrentPaths() {
  try {
    // * Authenticate first
    const authResponse = await axios.post(
      `${process.env.QBITTORRENT_URL || 'https://spiedz.moon.usbx.me/qbittorrent'}/api/v2/auth/login`,
      {
        username: process.env.QBITTORRENT_USERNAME || 'spiedz',
        password: process.env.QBITTORRENT_PASSWORD
      }
    );
    
    const authCookie = authResponse.headers['set-cookie']?.[0];
    if (!authCookie) {
      throw new Error('Authentication failed');
    }
    
    console.log('✅ qBittorrent authentication successful');
    
    // * Get application preferences
    const prefsResponse = await axios.get(
      `${process.env.QBITTORRENT_URL || 'https://spiedz.moon.usbx.me/qbittorrent'}/api/v2/app/preferences`,
      {
        headers: { 'Cookie': authCookie },
        timeout: 10000
      }
    );
    
    const prefs = prefsResponse.data;
    console.log('📁 qBittorrent Download Paths:');
    console.log('  Save Path:', prefs.save_path);
    console.log('  Default Save Path:', prefs.default_save_path);
    console.log('  Auto TMM:', prefs.auto_tmm_enabled);
    console.log('  Category Save Path:', prefs.category_changed_tmm_enabled);
    
    // * Get torrents to see actual paths
    const torrentsResponse = await axios.get(
      `${process.env.QBITTORRENT_URL || 'https://spiedz.moon.usbx.me/qbittorrent'}/api/v2/torrents/info`,
      {
        headers: { 'Cookie': authCookie },
        timeout: 10000
      }
    );
    
    const rickTorrents = torrentsResponse.data.filter(t => 
      t.name.toLowerCase().includes('rick') && 
      t.name.toLowerCase().includes('s04')
    );
    
    console.log('\\n🔍 Rick and Morty S04 torrents:');
    rickTorrents.forEach(t => {
      console.log('  Name:', t.name);
      console.log('  Save Path:', t.save_path);
      console.log('  Content Path:', t.content_path);
      console.log('  ---');
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkQBittorrentPaths();




