import SFTPClientPkg from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

async function checkWatch() {
  const sftp = new SFTPClientPkg();
  
  try {
    await sftp.connect({
      host: process.env.SEEDBOX_HOST,
      port: parseInt(process.env.SEEDBOX_PORT),
      username: process.env.SEEDBOX_USER,
      password: process.env.SEEDBOX_PASS
    });
    
    console.log('📥 Checking seedbox watch folder...\n');
    
    const watchPath = '/home15/spiedz/watch';
    const items = await sftp.list(watchPath);
    
    console.log(`Items in ${watchPath}: ${items.length}\n`);
    
    items.forEach(item => {
      console.log(`- ${item.name} (${item.type}, ${item.size} bytes)`);
    });
    
    await sftp.end();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkWatch();



