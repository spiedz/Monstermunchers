/**
 * @file Main bot entry point
 * @description Initializes bot, loads commands and events, handles interactions
 */

import { Client, GatewayIntentBits, Collection, Partials } from 'discord.js';
import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import config, { validateConfig } from './config.js';
import initDatabase from './database/database.js';
import { startScheduledJobs } from './utils/scheduler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// * Validate configuration
try {
  validateConfig();
} catch (error) {
  console.error('❌ Configuration error:', error.message);
  console.error('Please check your .env file and ensure all required variables are set.');
  process.exit(1);
}

// * Initialize database
let db;
try {
  db = initDatabase();
} catch (error) {
  console.error('❌ Database initialization failed:', error.message);
  process.exit(1);
}

// * Create Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildScheduledEvents,
    GatewayIntentBits.GuildVoiceStates,
  ],
  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.Reaction,
  ],
});

// * Attach database to client
client.db = db;

// * Initialize commands collection
client.commands = new Collection();

/**
 * Load all command files
 */
function loadCommands() {
  const commandsPath = join(__dirname, 'commands');
  const commandFiles = readdirSync(commandsPath).filter(file => file.endsWith('.js'));
  
  for (const file of commandFiles) {
    const filePath = join(commandsPath, file);
    // * Convert to file:// URL for Windows compatibility
    const fileUrl = pathToFileURL(filePath).href;
    import(fileUrl).then(command => {
      if ('data' in command.default && 'execute' in command.default) {
        client.commands.set(command.default.data.name, command.default);
        console.log(`✅ Loaded command: ${command.default.data.name}`);
      } else {
        console.warn(`⚠️  Command ${file} is missing required "data" or "execute" property`);
      }
    }).catch(error => {
      console.error(`❌ Error loading command ${file}:`, error);
    });
  }
}

/**
 * Load all event handlers
 */
function loadEvents() {
  const eventsPath = join(__dirname, 'events');
  const eventFiles = readdirSync(eventsPath).filter(file => file.endsWith('.js'));
  
  for (const file of eventFiles) {
    const filePath = join(eventsPath, file);
    // * Convert to file:// URL for Windows compatibility
    const fileUrl = pathToFileURL(filePath).href;
    import(fileUrl).then(event => {
      if (event.default.once) {
        client.once(event.default.name, (...args) => event.default.execute(...args, client));
      } else {
        client.on(event.default.name, (...args) => event.default.execute(...args, client));
      }
      console.log(`✅ Loaded event: ${event.default.name}`);
    }).catch(error => {
      console.error(`❌ Error loading event ${file}:`, error);
    });
  }
}

/**
 * Handle interaction events
 */
client.on('interactionCreate', async interaction => {
  // * Handle slash commands
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    
    if (!command) {
      console.error(`Command ${interaction.commandName} not found`);
      return;
    }
    
    try {
      await command.execute(interaction, client);
    } catch (error) {
      console.error(`Error executing command ${interaction.commandName}:`, error);
      
      const errorMessage = {
        content: '❌ An error occurred while executing this command.',
        ephemeral: true,
      };
      
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(errorMessage);
      } else {
        await interaction.reply(errorMessage);
      }
    }
  }
  
  // * Handle button interactions
  if (interaction.isButton()) {
    const { customId } = interaction;
    
    try {
      // * Import and execute button handlers
      if (customId.startsWith('giveaway_')) {
        const handlerPath = pathToFileURL(join(__dirname, 'handlers', 'giveaway-handler.js')).href;
        const { handleGiveawayButton } = await import(handlerPath);
        await handleGiveawayButton(interaction, client);
      } else if (customId.startsWith('suggest_')) {
        const handlerPath = pathToFileURL(join(__dirname, 'handlers', 'suggestion-handler.js')).href;
        const { handleSuggestionButton } = await import(handlerPath);
        await handleSuggestionButton(interaction, client);
      } else if (customId.startsWith('welcome_')) {
        const handlerPath = pathToFileURL(join(__dirname, 'handlers', 'welcome-handler.js')).href;
        const { handleWelcomeButton } = await import(handlerPath);
        await handleWelcomeButton(interaction, client);
      }
    } catch (error) {
      console.error(`Error handling button ${customId}:`, error);
      await interaction.reply({
        content: '❌ An error occurred while processing this action.',
        ephemeral: true,
      });
    }
  }
  
  // * Handle select menu interactions
  if (interaction.isStringSelectMenu()) {
    const { customId } = interaction;
    
    try {
      if (customId === 'role_select') {
        const handlerPath = pathToFileURL(join(__dirname, 'handlers', 'role-handler.js')).href;
        const { handleRoleSelect } = await import(handlerPath);
        await handleRoleSelect(interaction, client);
      }
    } catch (error) {
      console.error(`Error handling select menu ${customId}:`, error);
      await interaction.reply({
        content: '❌ An error occurred while processing this action.',
        ephemeral: true,
      });
    }
  }
});

// * Handle errors
client.on('error', error => {
  console.error('Discord client error:', error);
});

process.on('unhandledRejection', error => {
  console.error('Unhandled promise rejection:', error);
});

// * Load commands and events
loadCommands();
loadEvents();

// * Start scheduled jobs
client.once('clientReady', () => {
  startScheduledJobs(client);
});

// * Login
client.login(config.token).catch(error => {
  console.error('❌ Failed to login:', error.message);
  process.exit(1);
});

// * Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n⏹️  Shutting down bot...');
  client.destroy();
  db.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n⏹️  Shutting down bot...');
  client.destroy();
  db.close();
  process.exit(0);
});

