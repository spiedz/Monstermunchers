/**
 * Comprehensive Error Handling and Fallback Service
 * Provides robust error handling, recovery mechanisms, and graceful degradation
 */

import chalk from 'chalk';
import { updateVideoStatus, addLog } from './database.js';

/**
 * Safe database operations with fallbacks
 */
export class SafeDatabase {
  static async getAllVideos(fallbackValue = []) {
    try {
      const { getAllVideos } = await import('./database.js');
      return getAllVideos();
    } catch (error) {
      console.error(chalk.red(`❌ Database error (getAllVideos): ${error.message}`));
      return fallbackValue;
    }
  }

  static async getVideo(videoId, fallbackValue = null) {
    try {
      const { getVideo } = await import('./database.js');
      return getVideo(videoId);
    } catch (error) {
      console.error(chalk.red(`❌ Database error (getVideo): ${error.message}`));
      return fallbackValue;
    }
  }

  static async updateVideoStatus(videoId, status, data = {}) {
    try {
      const { updateVideoStatus } = await import('./database.js');
      return updateVideoStatus(videoId, status, data);
    } catch (error) {
      console.error(chalk.red(`❌ Database error (updateVideoStatus): ${error.message}`));
      return false;
    }
  }

  static async addLog(videoId, action, message) {
    try {
      const { addLog } = await import('./database.js');
      return addLog(videoId, action, message);
    } catch (error) {
      console.error(chalk.red(`❌ Database error (addLog): ${error.message}`));
      return false;
    }
  }
}

/**
 * Safe qBittorrent operations with fallbacks
 */
export class SafeQBittorrent {
  static async getTorrentInfo(hash, fallbackValue = null) {
    try {
      const { getTorrentInfo } = await import('./qbittorrentClient.js');
      return await getTorrentInfo(hash);
    } catch (error) {
      console.error(chalk.red(`❌ qBittorrent error (getTorrentInfo): ${error.message}`));
      return fallbackValue;
    }
  }

  static async listTorrents(fallbackValue = []) {
    try {
      const { listTorrents } = await import('./qbittorrentClient.js');
      return await listTorrents();
    } catch (error) {
      console.error(chalk.red(`❌ qBittorrent error (listTorrents): ${error.message}`));
      return fallbackValue;
    }
  }

  static async removeTorrent(hash, deleteFiles = false) {
    try {
      const { removeTorrent } = await import('./qbittorrentClient.js');
      return await removeTorrent(hash, deleteFiles);
    } catch (error) {
      console.error(chalk.red(`❌ qBittorrent error (removeTorrent): ${error.message}`));
      return false;
    }
  }
}

/**
 * Safe file operations with fallbacks
 */
export class SafeFileSystem {
  static async readdir(path, fallbackValue = []) {
    try {
      const { promises: fs } = await import('fs');
      return await fs.readdir(path);
    } catch (error) {
      console.error(chalk.red(`❌ File system error (readdir): ${error.message}`));
      return fallbackValue;
    }
  }

  static async stat(path, fallbackValue = null) {
    try {
      const { promises: fs } = await import('fs');
      return await fs.stat(path);
    } catch (error) {
      console.error(chalk.red(`❌ File system error (stat): ${error.message}`));
      return fallbackValue;
    }
  }
}

/**
 * Comprehensive error recovery system
 */
export class ErrorRecovery {
  static async handleDatabaseError(videoId, operation, error) {
    console.error(chalk.red(`❌ Database error in ${operation}: ${error.message}`));
    
    // Mark video as failed with specific error
    await SafeDatabase.updateVideoStatus(videoId, 'failed', {
      error_message: `Database error in ${operation}: ${error.message}`
    });
    
    await SafeDatabase.addLog(videoId, 'DATABASE_ERROR', `${operation}: ${error.message}`);
    
    // Try to recover by resetting to queued status after a delay
    setTimeout(async () => {
      console.log(chalk.yellow(`🔄 Attempting recovery for video ${videoId}...`));
      await SafeDatabase.updateVideoStatus(videoId, 'queued', {
        error_message: null,
        retry_count: 0
      });
      await SafeDatabase.addLog(videoId, 'AUTO_RECOVERY', 'Reset to queued after database error');
    }, 30000); // 30 second delay
  }

  static async handleQBittorrentError(videoId, operation, error) {
    console.error(chalk.red(`❌ qBittorrent error in ${operation}: ${error.message}`));
    
    await SafeDatabase.updateVideoStatus(videoId, 'failed', {
      error_message: `qBittorrent error in ${operation}: ${error.message}`
    });
    
    await SafeDatabase.addLog(videoId, 'QBITTORRENT_ERROR', `${operation}: ${error.message}`);
  }

  static async handleFileSystemError(videoId, operation, error) {
    console.error(chalk.red(`❌ File system error in ${operation}: ${error.message}`));
    
    await SafeDatabase.updateVideoStatus(videoId, 'failed', {
      error_message: `File system error in ${operation}: ${error.message}`
    });
    
    await SafeDatabase.addLog(videoId, 'FILESYSTEM_ERROR', `${operation}: ${error.message}`);
  }

  static async handleGenericError(videoId, operation, error) {
    console.error(chalk.red(`❌ Generic error in ${operation}: ${error.message}`));
    
    await SafeDatabase.updateVideoStatus(videoId, 'failed', {
      error_message: `Error in ${operation}: ${error.message}`
    });
    
    await SafeDatabase.addLog(videoId, 'GENERIC_ERROR', `${operation}: ${error.message}`);
  }
}

/**
 * Graceful degradation system
 */
export class GracefulDegradation {
  static async withFallback(operation, fallbackOperation, errorHandler) {
    try {
      return await operation();
    } catch (error) {
      console.log(chalk.yellow(`⚠️  Primary operation failed, trying fallback...`));
      
      if (errorHandler) {
        await errorHandler(error);
      }
      
      try {
        return await fallbackOperation();
      } catch (fallbackError) {
        console.error(chalk.red(`❌ Fallback operation also failed: ${fallbackError.message}`));
        throw fallbackError;
      }
    }
  }

  static async retryWithBackoff(operation, maxRetries = 3, baseDelay = 1000) {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        if (attempt === maxRetries) {
          console.error(chalk.red(`❌ Operation failed after ${maxRetries} attempts: ${error.message}`));
          throw error;
        }
        
        const delay = baseDelay * Math.pow(2, attempt - 1); // Exponential backoff
        console.log(chalk.yellow(`⚠️  Attempt ${attempt} failed, retrying in ${delay}ms...`));
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw lastError;
  }
}

/**
 * System health monitoring
 */
export class SystemHealth {
  static async checkDatabaseHealth() {
    try {
      const videos = await SafeDatabase.getAllVideos();
      return {
        healthy: true,
        videoCount: videos.length,
        message: 'Database is healthy'
      };
    } catch (error) {
      return {
        healthy: false,
        error: error.message,
        message: 'Database is unhealthy'
      };
    }
  }

  static async checkQBittorrentHealth() {
    try {
      const torrents = await SafeQBittorrent.listTorrents();
      return {
        healthy: true,
        torrentCount: torrents.length,
        message: 'qBittorrent is healthy'
      };
    } catch (error) {
      return {
        healthy: false,
        error: error.message,
        message: 'qBittorrent is unhealthy'
      };
    }
  }

  static async performHealthCheck() {
    console.log(chalk.blue('\n🩺 Performing system health check...'));
    
    const dbHealth = await this.checkDatabaseHealth();
    const qbHealth = await this.checkQBittorrentHealth();
    
    console.log(`📊 Database: ${dbHealth.healthy ? '✅' : '❌'} ${dbHealth.message}`);
    console.log(`📊 qBittorrent: ${qbHealth.healthy ? '✅' : '❌'} ${qbHealth.message}`);
    
    return {
      database: dbHealth,
      qbittorrent: qbHealth,
      overall: dbHealth.healthy && qbHealth.healthy
    };
  }
}

export default {
  SafeDatabase,
  SafeQBittorrent,
  SafeFileSystem,
  ErrorRecovery,
  GracefulDegradation,
  SystemHealth
};


