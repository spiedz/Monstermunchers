import xmlrpc from 'xmlrpc';

const SEEDBOX_CONFIG = {
  host: 'spiedz.moon.usbx.me',
  port: 443,
  path: '/rutorrent/plugins/httprpc/action.php',
  user: 'spiedz',
  password: 'Mike0989__'
};

console.log('🔍 Diagnosing ruTorrent API...\n');
console.log('Config:', SEEDBOX_CONFIG);

// * Create XML-RPC client
const client = xmlrpc.createSecureClient({
  host: SEEDBOX_CONFIG.host,
  port: SEEDBOX_CONFIG.port,
  path: SEEDBOX_CONFIG.path,
  basic_auth: {
    user: SEEDBOX_CONFIG.user,
    pass: SEEDBOX_CONFIG.password
  }
});

// * Get all torrents
console.log('\n📡 Calling d.multicall2...\n');

client.methodCall('d.multicall2', ['', 'main', 'd.hash=', 'd.name=', 'd.completed_bytes=', 'd.size_bytes='], (error, value) => {
  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  console.log(`✅ Found ${value.length} torrents:\n`);
  
  value.forEach((torrent, idx) => {
    const [hash, name, completed, total] = torrent;
    const progress = total > 0 ? (completed / total) * 100 : 0;
    
    console.log(`${idx + 1}. ${name}`);
    console.log(`   Hash: ${hash}`);
    console.log(`   Progress: ${progress.toFixed(2)}%`);
    console.log(`   Size: ${(total / 1024 / 1024 / 1024).toFixed(2)} GB`);
    console.log(`   Completed: ${(completed / 1024 / 1024 / 1024).toFixed(2)} GB`);
    console.log('');
  });

  // * Check specific hashes
  console.log('\n🔍 Checking specific hashes from database:\n');
  const hashesToCheck = [
    '8C7777D5373B82E9EE379A08185016',
    '8E1BBF74D8311760008136BC6ECEB0',
    '9B1F255CAD37E0DC0192ED52DAE64E'
  ];

  hashesToCheck.forEach(shortHash => {
    const found = value.find(t => t[0].toUpperCase().startsWith(shortHash.toUpperCase()));
    if (found) {
      console.log(`✅ Found hash ${shortHash}...`);
      console.log(`   Full hash: ${found[0]}`);
      console.log(`   Name: ${found[1]}`);
    } else {
      console.log(`❌ NOT FOUND: ${shortHash}...`);
    }
  });
});

