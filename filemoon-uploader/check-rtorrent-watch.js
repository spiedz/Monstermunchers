import SFTPClientPkg from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

async function check() {
  const sftp = new SFTPClientPkg();
  
  try {
    await sftp.connect({
      host: process.env.SEEDBOX_HOST,
      port: parseInt(process.env.SEEDBOX_PORT),
      username: process.env.SEEDBOX_USER,
      password: process.env.SEEDBOX_PASS
    });
    
    console.log('📥 Checking rtorrent watch folder...\n');
    
    const watchPath = '/home15/spiedz/watch/rtorrent';
    const items = await sftp.list(watchPath);
    
    console.log(`Items in ${watchPath}: ${items.length}\n`);
    items.forEach(item => {
      console.log(`- ${item.name} (${item.type}, ${item.size} bytes, modified: ${new Date(item.modifyTime).toLocaleString()})`);
    });
    
    console.log('\n📥 Checking rtorrent downloads folder...\n');
    
    const downloadsPath = '/home15/spiedz/downloads/rtorrent';
    const dlItems = await sftp.list(downloadsPath);
    
    console.log(`Items in ${downloadsPath}: ${dlItems.length}\n`);
    dlItems.forEach(item => {
      const sizeMB = (item.size / 1024 / 1024).toFixed(2);
      console.log(`- ${item.name} (${item.type}, ${sizeMB} MB)`);
    });
    
    await sftp.end();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

check();



