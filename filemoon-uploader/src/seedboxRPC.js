/**
 * Seedbox RPC Client
 * Connects to rtorrent via SSH and executes commands directly
 */

import { Client as SSHClient } from 'ssh2';
import dotenv from 'dotenv';

dotenv.config();

const SEEDBOX_CONFIG = {
  host: process.env.SEEDBOX_HOST || 'moon.usbx.me',
  port: parseInt(process.env.SEEDBOX_PORT || '22'),
  username: process.env.SEEDBOX_USER || 'spiedz',
  password: process.env.SEEDBOX_PASS
};

/**
 * Execute rtorrent command via SSH
 * @param {string} command - rtorrent command to execute
 */
async function executeRTorrentCommand(command) {
  return new Promise((resolve, reject) => {
    const conn = new SSHClient();
    
    conn.on('ready', () => {
      conn.exec(command, (err, stream) => {
        if (err) {
          conn.end();
          return reject(err);
        }
        
        let stdout = '';
        let stderr = '';
        
        stream.on('close', (code) => {
          conn.end();
          if (code !== 0) {
            reject(new Error(`Command failed with code ${code}: ${stderr}`));
          } else {
            resolve(stdout);
          }
        });
        
        stream.on('data', (data) => {
          stdout += data.toString();
        });
        
        stream.stderr.on('data', (data) => {
          stderr += data.toString();
        });
      });
    });
    
    conn.on('error', (err) => {
      reject(err);
    });
    
    conn.connect({
      host: SEEDBOX_CONFIG.host,
      port: SEEDBOX_CONFIG.port,
      username: SEEDBOX_CONFIG.username,
      password: SEEDBOX_CONFIG.password
    });
  });
}

/**
 * Add torrent via rtxmlrpc command
 * @param {string} magnetUrl - Magnet link
 */
export async function addTorrentViaSSH(magnetUrl) {
  console.log(`📤 Adding torrent via SSH (xmlrpc2scgi)...`);
  
  try {
    // Use xmlrpc2scgi.py to communicate with rtorrent via socket
    const escapedMagnet = magnetUrl.replace(/'/g, "'\\''").replace(/"/g, '\\"');
    const command = `echo 'load.start "" "${escapedMagnet}"' | ~/bin/rtorrent -n -o system.daemon.set=true -o import=~/.rtorrent.rc 2>&1 || echo "Using direct command" && curl -s 'http://127.0.0.1:5000/RPC2' -H 'Content-Type: text/xml' --data '<?xml version="1.0"?><methodCall><methodName>load.start</methodName><params><param><value><string></string></value></param><param><value><string>${escapedMagnet}</string></value></param></params></methodCall>' 2>&1`;
    
    const result = await executeRTorrentCommand(command);
    console.log(`✅ Torrent added`);
    console.log(`   Response: ${result.slice(0, 200)}`);
    
    return {
      success: true,
      output: result
    };
  } catch (error) {
    console.error(`❌ SSH command failed:`, error.message);
    throw error;
  }
}

/**
 * Get torrent list via SSH
 */
export async function listTorrentsViaSSH() {
  try {
    const command = `rtxmlrpc download_list 2>&1`;
    const result = await executeRTorrentCommand(command);
    
    return result;
  } catch (error) {
    console.error(`❌ Failed to list torrents:`, error.message);
    return null;
  }
}

/**
 * Check if torrent is complete
 * @param {string} infoHash - Torrent info hash (uppercase)
 */
export async function checkTorrentCompleteViaSSH(infoHash) {
  try {
    const hash = infoHash.toUpperCase();
    const command = `rtxmlrpc d.complete ${hash} 2>&1`;
    const result = await executeRTorrentCommand(command);
    
    // Returns 1 if complete, 0 if not
    return result.trim() === '1';
  } catch (error) {
    return false;
  }
}

/**
 * Get torrent base path
 * @param {string} infoHash - Torrent info hash (uppercase)
 */
export async function getTorrentPath(infoHash) {
  try {
    const hash = infoHash.toUpperCase();
    const command = `rtxmlrpc d.base_path ${hash} 2>&1`;
    const result = await executeRTorrentCommand(command);
    
    return result.trim();
  } catch (error) {
    console.error(`❌ Failed to get torrent path:`, error.message);
    return null;
  }
}

/**
 * Remove torrent and data
 * @param {string} infoHash - Torrent info hash (uppercase)
 */
export async function removeTorrentViaSSH(infoHash) {
  try {
    const hash = infoHash.toUpperCase();
    const command = `rtxmlrpc d.erase ${hash} 2>&1`;
    await executeRTorrentCommand(command);
    
    console.log(`✅ Torrent removed: ${hash.slice(0, 12)}...`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to remove torrent:`, error.message);
    return false;
  }
}

export default {
  addTorrentViaSSH,
  listTorrentsViaSSH,
  checkTorrentCompleteViaSSH,
  getTorrentPath,
  removeTorrentViaSSH
};

