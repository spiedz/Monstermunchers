/**
 * @file Ready event
 * @description Handles bot ready state
 */

import { ActivityType } from 'discord.js';
import config from '../config.js';

export default {
  name: 'clientReady',
  once: true,
  
  async execute(client) {
    console.log('\n🤖 ══════════════════════════════════════');
    console.log(`   Bot: ${client.user.tag}`);
    console.log(`   Servers: ${client.guilds.cache.size}`);
    console.log(`   Commands: ${client.commands.size}`);
    console.log('   Status: Online');
    console.log('══════════════════════════════════════\n');
    
    // * Set bot activity
    client.user.setActivity({
      name: config.server.streamingUrl || 'MonsterMunchers',
      type: ActivityType.Watching,
    });
    
    // * Load config from database
    const stmt = client.db.prepare('SELECT key, value FROM config');
    const configs = stmt.all();
    
    configs.forEach(({ key, value }) => {
      const [category, name] = key.split('_');
      if (config[`${category}s`]) {
        config[`${category}s`][name] = value;
      }
    });
    
    console.log('✅ Bot is ready!');
  },
};

