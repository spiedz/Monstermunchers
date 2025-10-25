import SFTPClientPkg from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

async function findConfig() {
  const sftp = new SFTPClientPkg();
  
  try {
    await sftp.connect({
      host: process.env.SEEDBOX_HOST,
      port: parseInt(process.env.SEEDBOX_PORT),
      username: process.env.SEEDBOX_USER,
      password: process.env.SEEDBOX_PASS
    });
    
    console.log('🔍 Finding rtorrent/ruTorrent configuration...\n');
    
    // Check common config locations
    const checkPaths = [
      '/home15/spiedz/.rtorrent.rc',
      '/home15/spiedz/.config/rtorrent/rtorrent.rc',
      '/home15/spiedz/rutorrent/conf/config.php',
      '/home15/spiedz/www/rutorrent/conf/config.php',
      '/var/users/spiedz/rutorrent/conf/config.php'
    ];
    
    for (const path of checkPaths) {
      try {
        const exists = await sftp.exists(path);
        if (exists) {
          console.log(`✅ Found: ${path}`);
          
          // Try to read it
          try {
            const content = await sftp.get(path);
            const text = content.toString();
            
            // Look for SCGI/RPC settings
            const scgiMatch = text.match(/scgi[_\.]?(port|host|socket)/gi);
            const rpcMatch = text.match(/rpc/gi);
            
            if (scgiMatch || rpcMatch) {
              console.log(`   Contains RPC/SCGI config!`);
              console.log(`   Relevant lines:`);
              
              const lines = text.split('\n');
              lines.forEach((line, i) => {
                if (line.match(/scgi|rpc|xmlrpc|network\.scgi/i)) {
                  console.log(`   ${i + 1}: ${line.trim()}`);
                }
              });
              console.log('');
            }
          } catch (e) {
            console.log(`   (couldn't read: ${e.message})`);
          }
        }
      } catch (e) {
        // Path doesn't exist, skip
      }
    }
    
    // List www directory
    console.log('\n📁 Checking www directory structure:');
    try {
      const wwwFiles = await sftp.list('/home15/spiedz/www');
      wwwFiles.forEach(f => console.log(`   - ${f.name} (${f.type})`));
    } catch (e) {
      console.log(`   Error: ${e.message}`);
    }
    
    await sftp.end();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

findConfig();



