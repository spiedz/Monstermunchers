import SFTPClient from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

const sftp = new SFTPClient();

async function check() {
  try {
    await sftp.connect({
      host: process.env.SEEDBOX_IP,
      port: parseInt(process.env.SEEDBOX_PORT),
      username: process.env.SEEDBOX_USER,
      password: process.env.SEEDBOX_PASS
    });
    
    console.log('\n📁 Checking /home/spiedz/downloads/\n');
    
    const items = await sftp.list('/home/spiedz/downloads');
    console.log(`Total items: ${items.length}\n`);
    
    for (const item of items) {
      const icon = item.type === 'd' ? '📁' : '📄';
      console.log(`${icon} ${item.name} (${(item.size / 1024 / 1024).toFixed(2)} MB)`);
      
      if (item.type === 'd' && item.name === 'rtorrent') {
        console.log('\n  📂 Checking rtorrent subdirectory...\n');
        const subItems = await sftp.list('/home/spiedz/downloads/rtorrent');
        console.log(`  Total items in rtorrent: ${subItems.length}\n`);
        for (const sub of subItems) {
          const subIcon = sub.type === 'd' ? '  📁' : '  📄';
          console.log(`${subIcon} ${sub.name} (${(sub.size / 1024 / 1024).toFixed(2)} MB)`);
        }
      }
    }
    
    await sftp.end();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    await sftp.end();
  }
}

check();


