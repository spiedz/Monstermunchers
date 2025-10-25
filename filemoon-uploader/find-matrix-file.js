import SFTPClient from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

const sftp = new SFTPClient();

async function findFiles() {
  try {
    await sftp.connect({
      host: process.env.SEEDBOX_IP,
      port: parseInt(process.env.SEEDBOX_PORT),
      username: process.env.SEEDBOX_USER,
      password: process.env.SEEDBOX_PASS
    });
    
    console.log('\n🔍 Searching for Matrix files...\n');
    
    // Check possible locations
    const locations = [
      '/home/spiedz/downloads',
      '/home/spiedz/downloads/rtorrent',
      '/home/spiedz',
      '/home/spiedz/files',
      '/home/spiedz/completed',
      '/home/spiedz/torrents'
    ];
    
    for (const loc of locations) {
      try {
        console.log(`\n📁 Checking: ${loc}`);
        const items = await sftp.list(loc);
        
        const matrix = items.filter(i => i.name.toLowerCase().includes('matrix'));
        if (matrix.length > 0) {
          console.log(`✅ FOUND ${matrix.length} Matrix file(s):`);
          matrix.forEach(m => {
            console.log(`   ${m.type === 'd' ? '📁' : '📄'} ${m.name} (${(m.size / 1024 / 1024 / 1024).toFixed(2)} GB)`);
          });
        } else {
          console.log(`   No Matrix files found (${items.length} total items)`);
        }
      } catch (err) {
        console.log(`   ❌ Cannot access: ${err.message}`);
      }
    }
    
    await sftp.end();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    await sftp.end();
  }
}

findFiles();


