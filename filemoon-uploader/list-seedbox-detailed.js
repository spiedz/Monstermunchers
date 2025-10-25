import SFTPClient from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

const SEEDBOX_CONFIG = {
  host: process.env.SEEDBOX_IP,
  port: parseInt(process.env.SEEDBOX_PORT),
  username: process.env.SEEDBOX_USER,
  password: process.env.SEEDBOX_PASS,
  downloads: '/home15/spiedz/downloads/rtorrent'
};

async function listDetailed() {
  const sftp = new SFTPClient();
  
  try {
    await sftp.connect(SEEDBOX_CONFIG);
    
    console.log('\n📁 DETAILED SEEDBOX LISTING\n');
    console.log('Directory:', SEEDBOX_CONFIG.downloads);
    console.log();
    
    const items = await sftp.list(SEEDBOX_CONFIG.downloads);
    
    console.log(`Total items: ${items.length}\n`);
    
    for (const item of items) {
      const icon = item.type === 'd' ? '📁' : '📄';
      const size = (item.size / 1024 / 1024).toFixed(2);
      const date = new Date(item.modifyTime).toLocaleString();
      
      console.log(`${icon} ${item.name}`);
      console.log(`   Type: ${item.type === 'd' ? 'Directory' : 'File'}`);
      console.log(`   Size: ${size} MB`);
      console.log(`   Modified: ${date}`);
      console.log(`   Permissions: ${item.rights ? item.rights.user + item.rights.group + item.rights.other : 'N/A'}`);
      console.log();
    }
    
    await sftp.end();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    await sftp.end();
  }
}

listDetailed();


