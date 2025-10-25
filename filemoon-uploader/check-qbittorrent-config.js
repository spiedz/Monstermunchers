/**
 * * Check qBittorrent configuration
 */

import dotenv from 'dotenv';
dotenv.config();

console.log('🔍 qBittorrent Configuration:');
console.log('URL:', process.env.QBITTORRENT_URL);
console.log('Username:', process.env.QBITTORRENT_USERNAME);
console.log('Download Path:', process.env.QBITTORRENT_DOWNLOAD_PATH);
console.log('Password set:', !!process.env.QBITTORRENT_PASSWORD);



