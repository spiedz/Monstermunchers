import { Client as SSHClient } from 'ssh2';
import dotenv from 'dotenv';

dotenv.config();

async function testCommands() {
  const conn = new SSHClient();
  
  return new Promise((resolve, reject) => {
    conn.on('ready', () => {
      console.log('✅ SSH Connected!\n');
      
      // Test which commands are available
      const testCommands = [
        'which rtxmlrpc',
        'which rtorrent',
        'ls ~/.config/rtorrent/',
        'screen -list',
        'ls ~/bin/'
      ];
      
      let current = 0;
      
      function runNext() {
        if (current >= testCommands.length) {
          conn.end();
          resolve();
          return;
        }
        
        const cmd = testCommands[current];
        console.log(`Running: ${cmd}`);
        
        conn.exec(cmd, (err, stream) => {
          let output = '';
          
          stream.on('close', () => {
            console.log(`  Output: ${output || '(none)'}`);
            console.log('');
            current++;
            runNext();
          });
          
          stream.on('data', (data) => {
            output += data.toString();
          });
          
          stream.stderr.on('data', (data) => {
            output += data.toString();
          });
        });
      }
      
      runNext();
    });
    
    conn.on('error', reject);
    
    conn.connect({
      host: process.env.SEEDBOX_HOST,
      port: parseInt(process.env.SEEDBOX_PORT),
      username: process.env.SEEDBOX_USER,
      password: process.env.SEEDBOX_PASS
    });
  });
}

testCommands().catch(console.error);



