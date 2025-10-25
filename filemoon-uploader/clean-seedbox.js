import SFTPClient from 'ssh2-sftp-client';
import chalk from 'chalk';
import dotenv from 'dotenv';

dotenv.config();

const SEEDBOX_CONFIG = {
  host: process.env.SEEDBOX_IP,
  port: parseInt(process.env.SEEDBOX_PORT),
  username: process.env.SEEDBOX_USER,
  password: process.env.SEEDBOX_PASS,
  downloads: process.env.SEEDBOX_DOWNLOADS
};

async function cleanSeedbox() {
  console.log(chalk.red('🧹 CLEANING SEEDBOX DOWNLOADS...'));
  console.log();
  
  const sftp = new SFTPClient();
  
  try {
    console.log(chalk.cyan('📡 Connecting to seedbox...'));
    await sftp.connect(SEEDBOX_CONFIG);
    console.log(chalk.green('✅ Connected!'));
    console.log();
    
    // * List all files in downloads directory
    const items = await sftp.list(SEEDBOX_CONFIG.downloads);
    
    console.log(chalk.yellow(`Found ${items.length} items in downloads directory:`));
    for (const item of items) {
      console.log(`  ${item.type === 'd' ? '📁' : '📄'} ${item.name} (${(item.size / 1024 / 1024).toFixed(2)} MB)`);
    }
    console.log();
    
    // * Delete all items
    console.log(chalk.red('🗑️  Deleting all items...'));
    let deleted = 0;
    
    for (const item of items) {
      const fullPath = `${SEEDBOX_CONFIG.downloads}/${item.name}`;
      try {
        if (item.type === 'd') {
          await sftp.rmdir(fullPath, true); // * Recursive delete
          console.log(chalk.green(`  ✅ Deleted directory: ${item.name}`));
        } else {
          await sftp.delete(fullPath);
          console.log(chalk.green(`  ✅ Deleted file: ${item.name}`));
        }
        deleted++;
      } catch (error) {
        console.log(chalk.red(`  ❌ Failed to delete ${item.name}: ${error.message}`));
      }
    }
    
    await sftp.end();
    
    console.log();
    console.log(chalk.cyan(`🎯 Cleanup complete: ${deleted}/${items.length} items deleted`));
    
  } catch (error) {
    console.error(chalk.red('❌ Error:'), error.message);
    await sftp.end();
    process.exit(1);
  }
}

cleanSeedbox();


