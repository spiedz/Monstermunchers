/**
 * Configuration Module
 * Centralized configuration with validation and defaults
 */

import dotenv from 'dotenv';

dotenv.config();

// * Helper to parse boolean env vars
function parseBool(value, defaultValue = false) {
  if (value === undefined || value === null || value === '') {
    return defaultValue;
  }
  return value === 'true' || value === '1';
}

// * Helper to parse number env vars
function parseNumber(value, defaultValue = 0) {
  const num = Number(value);
  return isNaN(num) ? defaultValue : num;
}

// * FileMoon Configuration
export const FILEMOON = {
  FTP_HOST: process.env.FILEMOON_FTP_HOST || 'ftp.filemoon.sx',
  FTP_USER: process.env.FILEMOON_FTP_USER,
  FTP_PASSWORD: process.env.FILEMOON_FTP_PASSWORD,
  API_KEY: process.env.FILEMOON_API_KEY
};

// * SeekStreaming Configuration
export const SEEKSTREAMING = {
  API_KEY: process.env.SEEKSTREAMING_API_KEY,
  API_URL: process.env.SEEKSTREAMING_API_URL || 'https://seekstreaming.com/api/v1'
};

// * Upload Provider Selection
export const UPLOAD = {
  PROVIDER: process.env.UPLOAD_PROVIDER || 'seekstreaming', // * 'seekstreaming' or 'filemoon'
  FALLBACK_PROVIDER: process.env.FALLBACK_PROVIDER || 'filemoon'
};

// * Prowlarr Configuration (Preferred - Modern indexer manager)
export const PROWLARR = {
  URL: process.env.PROWLARR_URL || 'https://spiedz.moon.usbx.me/prowlarr',
  API_KEY: process.env.PROWLARR_API_KEY,
  ENABLED: parseBool(process.env.USE_PROWLARR, true) // * Use Prowlarr by default
};

// * Jackett Configuration (Legacy fallback)
export const JACKETT = {
  URL: process.env.JACKETT_URL || 'http://localhost:9117',
  API_KEY: process.env.JACKETT_API_KEY
};

// * Download Settings
export const DOWNLOAD = {
  PATH: process.env.TORRENT_DOWNLOAD_PATH || './server/torrents',
  MAX_CONCURRENT: parseNumber(process.env.MAX_CONCURRENT_DOWNLOADS, 8), // * Increased to 8 for maximum library building speed
  MAX_CONCURRENT_SEASON_PACKS: parseNumber(process.env.MAX_CONCURRENT_SEASON_PACKS, 3), // * Season pack concurrent downloads
  AUTO_DELETE: parseBool(process.env.AUTO_DELETE_AFTER_UPLOAD, true)
};

// * Quality Preferences
export const QUALITY = {
  PREFER: process.env.PREFER_QUALITY || '1080p',
  MIN: process.env.MIN_QUALITY || '720p',
  MAX: process.env.MAX_QUALITY || '2160p',
  AVOID_CAM: parseBool(process.env.AVOID_CAM, true),
  AVOID_TS: parseBool(process.env.AVOID_TS, true)
};

// * Size Limits
export const SIZE_LIMITS = {
  MAX_GB: parseNumber(process.env.MAX_FILE_SIZE_GB, 15),
  MIN_GB: parseNumber(process.env.MIN_FILE_SIZE_GB, 0.5)
};

// * Torrent Preferences
export const TORRENT = {
  MIN_SEEDERS: parseNumber(process.env.MIN_SEEDERS, 5),
  MAX_CONNECTIONS: parseNumber(process.env.TORRENT_MAX_CONNECTIONS, 200),
  UPLOAD_LIMIT: parseNumber(process.env.TORRENT_UPLOAD_LIMIT, 512 * 1024)
};

// * Retry Settings
export const RETRY = {
  MAX_DOWNLOAD_RETRIES: parseNumber(process.env.MAX_DOWNLOAD_RETRIES, 3),
  MAX_UPLOAD_RETRIES: parseNumber(process.env.MAX_UPLOAD_RETRIES, 2),
  RETRY_AFTER_MINUTES: parseNumber(process.env.RETRY_FAILED_AFTER_MINUTES, 30)
};

// * Notifications
export const NOTIFICATIONS = {
  DISCORD_WEBHOOK: process.env.DISCORD_WEBHOOK_URL || null,
  EMAIL_ENABLED: parseBool(process.env.EMAIL_NOTIFICATIONS, false),
  SMTP_HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
  SMTP_PORT: parseNumber(process.env.SMTP_PORT, 587),
  SMTP_SECURE: parseBool(process.env.SMTP_SECURE, false), // * true for 465, false for 587
  SMTP_USER: process.env.SMTP_USER || null,
  SMTP_PASS: process.env.SMTP_PASS || null,
  EMAIL_FROM: process.env.EMAIL_FROM || process.env.SMTP_USER,
  EMAIL_TO: process.env.EMAIL_TO || null
};

// * TMDB API
export const TMDB = {
  API_KEY: process.env.TMDB_API_KEY || null
};

// * qBittorrent Configuration (Primary torrent client)
export const QBITTORRENT = {
  URL: process.env.QBITTORRENT_URL || 'http://spiedz.moon.usbx.me:18241',
  USERNAME: process.env.QBITTORRENT_USERNAME || 'spiedz',
  PASSWORD: process.env.QBITTORRENT_PASSWORD || 'Mike0989__',
  ENABLED: parseBool(process.env.USE_QBITTORRENT, true),
  DOWNLOAD_PATH: '/home/spiedz/downloads/qbittorrent'
};

// * Scheduled Downloads
export const SCHEDULE = {
  ENABLED: parseBool(process.env.ENABLE_SCHEDULE, false),
  START_HOUR: parseNumber(process.env.SCHEDULE_START_HOUR, 2),
  END_HOUR: parseNumber(process.env.SCHEDULE_END_HOUR, 8)
};

// * Database
export const DATABASE = {
  PATH: process.env.DATABASE_PATH || './server/database/videos.json'
};

// * API Settings
export const API = {
  PORT: parseNumber(process.env.API_PORT, 3001),
  KEY: process.env.API_KEY || 'monstermunchers_secret_2025'
};

// * Environment
export const ENV = {
  NODE_ENV: process.env.NODE_ENV || 'production',
  IS_DEV: process.env.NODE_ENV === 'development'
};

// * Validate required configuration
export function validateConfig() {
  const errors = [];
  
  if (!FILEMOON.FTP_USER) {
    errors.push('FILEMOON_FTP_USER is required');
  }
  
  if (!FILEMOON.FTP_PASSWORD) {
    errors.push('FILEMOON_FTP_PASSWORD is required');
  }
  
  if (!JACKETT.API_KEY) {
    errors.push('JACKETT_API_KEY is required');
  }
  
  if (!FILEMOON.API_KEY) {
    console.warn('⚠️  FILEMOON_API_KEY not set - will use fallback file code generation');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

export default {
  FILEMOON,
  JACKETT,
  DOWNLOAD,
  QUALITY,
  SIZE_LIMITS,
  TORRENT,
  RETRY,
  NOTIFICATIONS,
  TMDB,
  QBITTORRENT,
  SCHEDULE,
  DATABASE,
  API,
  ENV,
  validateConfig
};

