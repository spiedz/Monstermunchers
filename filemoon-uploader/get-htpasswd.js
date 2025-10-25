import SFTPClientPkg from 'ssh2-sftp-client';
import dotenv from 'dotenv';

dotenv.config();

async function getHTPasswd() {
  const sftp = new SFTPClientPkg();
  
  try {
    await sftp.connect({
      host: process.env.SEEDBOX_HOST,
      port: parseInt(process.env.SEEDBOX_PORT),
      username: process.env.SEEDBOX_USER,
      password: process.env.SEEDBOX_PASS
    });
    
    console.log('🔍 Checking HTTP authentication files...\n');
    
    // Check .htpasswd locations
    const htpasswdPaths = [
      '/home15/spiedz/www/.htpasswd',
      '/home15/spiedz/.htpasswd',
      '/var/users/spiedz/.htpasswd'
    ];
    
    for (const path of htpasswdPaths) {
      try {
        const exists = await sftp.exists(path);
        if (exists) {
          console.log(`✅ Found: ${path}`);
          
          const content = await sftp.get(path);
          const text = content.toString();
          console.log(`Content:\n${text}`);
          console.log('');
          
          // Parse username from htpasswd
          const lines = text.split('\n');
          lines.forEach(line => {
            if (line.trim()) {
              const [user, hash] = line.split(':');
              console.log(`  User: ${user}`);
              console.log(`  Hash type: ${hash.startsWith('$apr1$') ? 'MD5' : hash.startsWith('$2y$') ? 'bcrypt' : 'unknown'}`);
            }
          });
          console.log('');
        }
      } catch (e) {
        // Skip
      }
    }
    
    console.log('ℹ️  The HTTP password is HASHED in .htpasswd');
    console.log('ℹ️  You need to either:');
    console.log('   1. Remember what you set during ruTorrent install');
    console.log('   2. Reset it via Ultra.cc control panel');
    console.log('   3. Or reinstall ruTorrent with a known password');
    
    await sftp.end();
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

getHTPasswd();



