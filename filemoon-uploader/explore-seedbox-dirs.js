import SFTPClient from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

const SEEDBOX_CONFIG = {
  host: process.env.SEEDBOX_IP,
  port: parseInt(process.env.SEEDBOX_PORT),
  username: process.env.SEEDBOX_USER,
  password: process.env.SEEDBOX_PASS
};

async function explore() {
  const sftp = new SFTPClient();
  
  try {
    await sftp.connect(SEEDBOX_CONFIG);
    
    console.log('\n🔍 Exploring seedbox directories...\n');
    
    // Check home directory
    const home = await sftp.list('/home15/spiedz');
    console.log('=== /home15/spiedz ===');
    home.forEach(item => {
      const icon = item.type === 'd' ? '📁' : '📄';
      console.log(`${icon} ${item.name}`);
    });
    
    console.log('\n=== /home15/spiedz/downloads ===');
    const downloads = await sftp.list('/home15/spiedz/downloads');
    downloads.forEach(item => {
      const icon = item.type === 'd' ? '📁' : '📄';
      console.log(`${icon} ${item.name}`);
    });
    
    await sftp.end();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    await sftp.end();
  }
}

explore();


