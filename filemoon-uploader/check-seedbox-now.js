import SFTPClientPkg from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

async function checkNow() {
  const sftp = new SFTPClientPkg();
  
  try {
    await sftp.connect({
      host: process.env.SEEDBOX_HOST,
      port: parseInt(process.env.SEEDBOX_PORT),
      username: process.env.SEEDBOX_USER,
      password: process.env.SEEDBOX_PASS
    });
    
    console.log('📥 Checking seedbox downloads folder...\n');
    
    const downloadsPath = '/home15/spiedz/downloads';
    const items = await sftp.list(downloadsPath);
    
    console.log(`Total items in ${downloadsPath}: ${items.length}\n`);
    
    for (const item of items) {
      const type = item.type === 'd' ? '📁' : '📄';
      const sizeGB = (item.size / 1024 / 1024 / 1024).toFixed(2);
      const sizeMB = (item.size / 1024 / 1024).toFixed(2);
      const size = sizeGB > 0.1 ? `${sizeGB} GB` : `${sizeMB} MB`;
      
      console.log(`${type} ${item.name}`);
      console.log(`   Size: ${size}`);
      console.log(`   Modified: ${new Date(item.modifyTime).toLocaleString()}`);
      
      // If directory, check contents
      if (item.type === 'd') {
        try {
          const dirPath = `${downloadsPath}/${item.name}`;
          const contents = await sftp.list(dirPath);
          console.log(`   Contents: ${contents.length} files`);
          contents.slice(0, 3).forEach(f => {
            const fSize = (f.size / 1024 / 1024).toFixed(2);
            console.log(`     - ${f.name} (${fSize} MB)`);
          });
        } catch (e) {
          console.log(`     Error reading directory: ${e.message}`);
        }
      }
      console.log('');
    }
    
    await sftp.end();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkNow();



