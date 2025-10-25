import Client from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

const SEEDBOX_CONFIG = {
  host: process.env.SEEDBOX_HOST || 'moon.usbx.me',
  port: parseInt(process.env.SEEDBOX_PORT || '22'),
  username: process.env.SEEDBOX_USER || 'spiedz',
  password: process.env.SEEDBOX_PASS,
  downloads: process.env.SEEDBOX_DOWNLOADS || '/home15/spiedz/downloads/rtorrent'
};

console.log('📁 Listing seedbox downloads directory...\n');

(async () => {
  const sftp = new Client();
  
  try {
    await sftp.connect({
      host: SEEDBOX_CONFIG.host,
      port: SEEDBOX_CONFIG.port,
      username: SEEDBOX_CONFIG.username,
      password: SEEDBOX_CONFIG.password,
      readyTimeout: 20000
    });
    
    console.log('✅ Connected to seedbox\n');
    
    const files = await sftp.list(SEEDBOX_CONFIG.downloads);
    
    console.log(`Found ${files.length} items:\n`);
    
    files.forEach(file => {
      const type = file.type === 'd' ? '📁' : '📄';
      const size = file.type === '-' ? `(${(file.size / 1024 / 1024 / 1024).toFixed(2)} GB)` : '';
      console.log(`${type} ${file.name} ${size}`);
    });
    
    await sftp.end();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
})();

