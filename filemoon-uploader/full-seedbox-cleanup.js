import Client from 'ssh2-sftp-client';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const SEEDBOX_HOST = process.env.SEEDBOX_HOST;
const SEEDBOX_USER = process.env.SEEDBOX_USER;
const SEEDBOX_PASS = process.env.SEEDBOX_PASS;
const SEEDBOX_DOWNLOADS = process.env.SEEDBOX_DOWNLOADS;
const RUTORRENT_URL = process.env.RUTORRENT_URL;
const RUTORRENT_USER = process.env.RUTORRENT_USER;
const RUTORRENT_PASS = process.env.RUTORRENT_PASS;

console.log('\n🧹 FULL SEEDBOX CLEANUP\n');

async function cleanupSeedbox() {
  // * 1. Get list of all torrents and remove them
  console.log('🗑️  Fetching list of torrents from ruTorrent...');
  
  try {
    // * First, get list of all torrents
    const listResponse = await axios.post(`${RUTORRENT_URL}/plugins/httprpc/action.php`,
      'd.multicall2=,main,d.hash=',
      {
        auth: {
          username: RUTORRENT_USER,
          password: RUTORRENT_PASS
        },
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    
    console.log('✅ Got torrent list, removing all...');
    
    // * Now remove each torrent
    const removeResponse = await axios.post(`${RUTORRENT_URL}/plugins/httprpc/action.php`,
      'd.multicall2=,main,d.erase=',
      {
        auth: {
          username: RUTORRENT_USER,
          password: RUTORRENT_PASS
        },
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );
    
    console.log('✅ All torrents removed from ruTorrent');
  } catch (error) {
    console.error('⚠️  Error removing torrents:', error.message);
    console.error('   This is OK if there are no torrents to remove');
  }
  
  // * 2. Clean downloads directory via SFTP
  console.log(`\n🧹 Cleaning downloads directory: ${SEEDBOX_DOWNLOADS}`);
  
  const sftp = new Client();
  
  try {
    await sftp.connect({
      host: SEEDBOX_HOST,
      port: 22,
      username: SEEDBOX_USER,
      password: SEEDBOX_PASS
    });
    
    console.log('✅ Connected to seedbox via SFTP');
    
    const files = await sftp.list(SEEDBOX_DOWNLOADS);
    console.log(`📁 Found ${files.length} items in downloads directory`);
    
    for (const file of files) {
      if (file.name === '.' || file.name === '..') continue;
      
      const fullPath = `${SEEDBOX_DOWNLOADS}/${file.name}`;
      console.log(`🗑️  Deleting: ${file.name}`);
      
      try {
        if (file.type === 'd') {
          await sftp.rmdir(fullPath, true);
        } else {
          await sftp.delete(fullPath);
        }
        console.log(`   ✅ Deleted`);
      } catch (error) {
        console.error(`   ⚠️  Error deleting ${file.name}:`, error.message);
      }
    }
    
    await sftp.end();
    console.log('✅ Downloads directory cleaned');
    
  } catch (error) {
    console.error('❌ SFTP Error:', error.message);
    await sftp.end();
  }
  
  console.log('\n✅ Seedbox cleanup complete!');
}

cleanupSeedbox();

