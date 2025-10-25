/**
 * @file Bot configuration and environment variables
 * @description Loads and validates environment variables, provides config object
 */

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// * Load environment variables
dotenv.config({ path: join(__dirname, '..', '.env') });

/**
 * Bot configuration object
 */
const config = {
  // * Discord credentials
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.CLIENT_ID,
  guildId: process.env.GUILD_ID,
  
  // * Database
  databasePath: process.env.DATABASE_PATH || './data/bot.db',
  
  // * Feature flags
  features: {
    autoModeration: process.env.ENABLE_AUTO_MODERATION === 'true',
    welcomeDm: process.env.ENABLE_WELCOME_DM === 'true',
    eventReminders: process.env.ENABLE_EVENT_REMINDERS === 'true',
  },
  
  // * Moderation settings
  moderation: {
    spamThreshold: parseInt(process.env.SPAM_THRESHOLD) || 5,
    spamWindowSeconds: parseInt(process.env.SPAM_WINDOW_SECONDS) || 10,
    spamTimeoutDuration: parseInt(process.env.SPAM_TIMEOUT_DURATION) || 300000, // 5 minutes
  },
  
  // * Channel IDs
  channels: {
    welcome: process.env.CHANNEL_WELCOME || '',
    rules: process.env.CHANNEL_RULES || '',
    announcements: process.env.CHANNEL_ANNOUNCEMENTS || '',
    general: process.env.CHANNEL_GENERAL || '',
    modLog: process.env.CHANNEL_MOD_LOG || '',
    botLog: process.env.CHANNEL_BOT_LOG || '',
    suggestions: process.env.CHANNEL_SUGGESTIONS || '',
    selfPromo: process.env.CHANNEL_SELF_PROMO || '',
    partnerships: process.env.CHANNEL_PARTNERSHIPS || '',
  },
  
  // * Role IDs
  roles: {
    admin: process.env.ROLE_ADMIN || '',
    mod: process.env.ROLE_MOD || '',
    member: process.env.ROLE_MEMBER || '',
    movies: process.env.ROLE_MOVIES || '',
    gaming: process.env.ROLE_GAMING || '',
    events: process.env.ROLE_EVENTS || '',
  },
  
  // * Server settings
  server: {
    name: process.env.SERVER_NAME || 'MonsterMunchers',
    streamingUrl: process.env.STREAMING_URL || '',
  },
  
  // * Colors for embeds
  colors: {
    primary: 0x5865F2,
    success: 0x57F287,
    warning: 0xFEE75C,
    error: 0xED4245,
    info: 0x5865F2,
  },
};

/**
 * Validates required configuration values
 * @throws {Error} If required values are missing
 */
export function validateConfig() {
  const required = ['token', 'clientId', 'guildId'];
  const missing = required.filter(key => !config[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ').toUpperCase()}`);
  }
}

export default config;




