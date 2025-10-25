/**
 * @file Deploy slash commands to Discord
 * @description Registers all slash commands with Discord API
 */

import { REST, Routes } from 'discord.js';
import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import config, { validateConfig } from './config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// * Validate configuration
try {
  validateConfig();
} catch (error) {
  console.error('❌ Configuration error:', error.message);
  process.exit(1);
}

const commands = [];
const commandsPath = join(__dirname, 'commands');
const commandFiles = readdirSync(commandsPath).filter(file => file.endsWith('.js'));

// * Load all commands
console.log('📦 Loading commands...');
for (const file of commandFiles) {
  const filePath = join(commandsPath, file);
  // * Convert to file:// URL for Windows compatibility
  const fileUrl = pathToFileURL(filePath).href;
  const command = await import(fileUrl);
  
  if ('data' in command.default && 'execute' in command.default) {
    commands.push(command.default.data.toJSON());
    console.log(`  ✅ ${command.default.data.name}`);
  } else {
    console.warn(`  ⚠️  ${file} is missing required "data" or "execute" property`);
  }
}

// * Deploy commands
const rest = new REST().setToken(config.token);

(async () => {
  try {
    console.log(`\n🚀 Deploying ${commands.length} slash commands...`);
    
    // * Register commands to guild (faster for development)
    const data = await rest.put(
      Routes.applicationGuildCommands(config.clientId, config.guildId),
      { body: commands }
    );
    
    console.log(`✅ Successfully deployed ${data.length} commands to guild!`);
    console.log('\n📝 Deployed commands:');
    data.forEach(cmd => console.log(`  - /${cmd.name}`));
    
  } catch (error) {
    console.error('❌ Error deploying commands:', error);
  }
})();

