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

console.log('🧹 Cleaning up old files on seedbox...\n');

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
    
    //  Remove old Wolf of Wall Street directory
    const wolfDir = `${SEEDBOX_CONFIG.downloads}/www.UIndex.org    -    The Wolf of Wall Street (2013) (1080p BluRay x265 SDR DDP 5.1 English - DarQ HONE)`;
    
    console.log(`🗑️  Removing: ${wolfDir}`);
    try {
      await sftp.rmdir(wolfDir, true); // true = recursive
      console.log('✅ Old Wolf directory removed!');
    } catch (err) {
      console.log(`⚠️  Could not remove: ${err.message}`);
    }
    
    // Remove old .meta file
    const oldMetaFile = `${SEEDBOX_CONFIG.downloads}/A7E089442821593CFA6C36A43C2858102972D87F.meta`;
    console.log(`\n🗑️  Removing: ${oldMetaFile}`);
    try {
      await sftp.delete(oldMetaFile);
      console.log('✅ Old .meta file removed!');
    } catch (err) {
      console.log(`⚠️  Could not remove: ${err.message}`);
    }
    
    await sftp.end();
    console.log('\n✅ Cleanup complete!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
})();

