/**
 * 🔒 Persistent Database-Backed Lock Service
 *
 * Replaces in-memory Sets with durable database locks
 * Prevents duplicate downloads and resource conflicts across restarts
 */

import Database from 'better-sqlite3';
import { existsSync, mkdirSync } from 'fs';
import { dirname } from 'path';
import dotenv from 'dotenv';

dotenv.config();

const DB_PATH = process.env.DATABASE_PATH?.replace('.json', '.db') || './server/database/videos.db';

export class PersistentLockService {
  constructor() {
    this.db = null;
    this.config = {
      lockTimeout: 60 * 60 * 1000, // 1 hour default timeout
      staleLockTimeout: 2 * 60 * 60 * 1000, // 2 hours for stale locks
      cleanupInterval: 5 * 60 * 1000, // Check every 5 minutes
      maxRetries: 3,
      retryDelay: 1000 // 1 second
    };

    this.lockTypes = {
      DOWNLOAD: 'download',
      UPLOAD: 'upload',
      TITLE: 'title',
      HASH: 'hash',
      SEASON_PACK: 'season_pack'
    };

    this.stats = {
      locksCreated: 0,
      locksAcquired: 0,
      locksReleased: 0,
      lockTimeouts: 0,
      staleLocksCleaned: 0
    };
  }

  initialize() {
    // Ensure database directory exists
    const dbDir = dirname(DB_PATH);
    if (!existsSync(dbDir)) {
      mkdirSync(dbDir, { recursive: true });
    }

    this.db = new Database(DB_PATH);

    // Create locks table if it doesn't exist
    this.createLocksTable();

    console.log('🔒 Persistent lock service initialized');

    // Start stale lock cleanup
    this.startStaleLockCleanup();
  }

  /**
   * Create locks table in database
   */
  createLocksTable() {
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS resource_locks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        lock_key TEXT NOT NULL,
        lock_type TEXT NOT NULL,
        resource_id TEXT NOT NULL,
        locked_by TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME NOT NULL,
        metadata TEXT,
        UNIQUE(lock_key, lock_type, resource_id)
      );
    `;

    try {
      this.db.exec(createTableSQL);

      // Create indexes for performance
      this.db.exec(`
        CREATE INDEX IF NOT EXISTS idx_locks_key_type ON resource_locks(lock_key, lock_type);
        CREATE INDEX IF NOT EXISTS idx_locks_expires ON resource_locks(expires_at);
        CREATE INDEX IF NOT EXISTS idx_locks_resource ON resource_locks(resource_id, lock_type);
      `);

      console.log('✅ Locks table initialized');

    } catch (error) {
      console.error('❌ Failed to create locks table:', error.message);
      throw error;
    }
  }

  /**
   * Generate lock key
   */
  generateLockKey(lockType, resourceId) {
    const typePrefix = {
      [this.lockTypes.DOWNLOAD]: 'dl',
      [this.lockTypes.UPLOAD]: 'ul',
      [this.lockTypes.TITLE]: 'title',
      [this.lockTypes.HASH]: 'hash',
      [this.lockTypes.SEASON_PACK]: 'sp'
    };

    const prefix = typePrefix[lockType] || 'lock';
    const normalizedResourceId = resourceId.toString().toLowerCase().replace(/[^a-z0-9]/g, '_');

    return `${prefix}:${normalizedResourceId}`;
  }

  /**
   * Acquire a lock with retry logic
   */
  async acquireLock(lockType, resourceId, lockHolder = 'default', timeout = null, metadata = null) {
    const lockKey = this.generateLockKey(lockType, resourceId);
    const lockTimeout = timeout || this.config.lockTimeout;
    const expiresAt = new Date(Date.now() + lockTimeout).toISOString();

    console.log(`🔒 Attempting to acquire lock: ${lockKey} for ${lockHolder}`);

    for (let attempt = 1; attempt <= this.config.maxRetries; attempt++) {
      try {
        const result = await this.tryAcquireLock(lockKey, lockType, resourceId, lockHolder, expiresAt, metadata);

        if (result.success) {
          this.stats.locksAcquired++;
          console.log(`✅ Lock acquired: ${lockKey} (attempt ${attempt})`);
          return {
            success: true,
            lockId: result.lockId,
            lockKey,
            expiresAt,
            attempt
          };
        } else {
          console.log(`⏳ Lock busy: ${lockKey} (attempt ${attempt}/${this.config.maxRetries})`);

          if (attempt < this.config.maxRetries) {
            await this.sleep(this.config.retryDelay * attempt);
          }
        }

      } catch (error) {
        console.error(`❌ Lock acquisition error (attempt ${attempt}):`, error.message);

        if (attempt === this.config.maxRetries) {
          throw error;
        }

        await this.sleep(this.config.retryDelay * attempt);
      }
    }

    // All attempts failed
    console.log(`❌ Failed to acquire lock after ${this.config.maxRetries} attempts: ${lockKey}`);
    return {
      success: false,
      lockKey,
      reason: 'Max retries exceeded'
    };
  }

  /**
   * Try to acquire a lock atomically
   */
  async tryAcquireLock(lockKey, lockType, resourceId, lockHolder, expiresAt, metadata) {
    const transaction = this.db.transaction(() => {
      // Clean up expired locks first
      this.cleanupExpiredLocks(lockKey, lockType);

      // Try to insert new lock
      const insertStmt = this.db.prepare(`
        INSERT OR IGNORE INTO resource_locks
        (lock_key, lock_type, resource_id, locked_by, expires_at, metadata)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      const result = insertStmt.run(lockKey, lockType, resourceId, lockHolder, expiresAt, metadata);

      if (result.changes > 0) {
        this.stats.locksCreated++;

        // Get the inserted lock ID
        const selectStmt = this.db.prepare(`
          SELECT id FROM resource_locks
          WHERE lock_key = ? AND lock_type = ? AND resource_id = ? AND locked_by = ?
          ORDER BY id DESC LIMIT 1
        `);

        const lock = selectStmt.get(lockKey, lockType, resourceId, lockHolder);

        return {
          success: true,
          lockId: lock.id
        };
      } else {
        // Check if lock exists and is still valid
        const existingLock = this.db.prepare(`
          SELECT id, expires_at, locked_by FROM resource_locks
          WHERE lock_key = ? AND lock_type = ? AND resource_id = ?
          ORDER BY id DESC LIMIT 1
        `).get(lockKey, lockType, resourceId);

        if (existingLock) {
          const isExpired = new Date(existingLock.expires_at) < new Date();

          if (isExpired) {
            // Lock expired, try to remove and retry
            this.db.prepare(`
              DELETE FROM resource_locks
              WHERE id = ?
            `).run(existingLock.id);

            return { success: false, reason: 'Lock expired and cleaned' };
          } else {
            return {
              success: false,
              reason: 'Lock exists and is valid',
              lockedBy: existingLock.locked_by,
              expiresAt: existingLock.expires_at
            };
          }
        }

        return { success: false, reason: 'Unknown lock conflict' };
      }
    });

    return transaction();
  }

  /**
   * Release a lock
   */
  releaseLock(lockId, lockHolder = null) {
    try {
      let whereClause = 'id = ?';
      let params = [lockId];

      if (lockHolder) {
        whereClause += ' AND locked_by = ?';
        params.push(lockHolder);
      }

      const result = this.db.prepare(`
        DELETE FROM resource_locks
        WHERE ${whereClause}
      `).run(...params);

      if (result.changes > 0) {
        this.stats.locksReleased++;
        console.log(`🔓 Lock released: ${lockId}`);
        return { success: true, released: result.changes };
      } else {
        console.log(`ℹ️  Lock not found or not owned: ${lockId}`);
        return { success: false, reason: 'Lock not found or not owned' };
      }

    } catch (error) {
      console.error(`❌ Error releasing lock ${lockId}:`, error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Release locks by criteria
   */
  releaseLocksByCriteria(criteria) {
    try {
      let whereClause = '1=1';
      let params = [];

      if (criteria.lockType) {
        whereClause += ' AND lock_type = ?';
        params.push(criteria.lockType);
      }

      if (criteria.resourceId) {
        whereClause += ' AND resource_id = ?';
        params.push(criteria.resourceId);
      }

      if (criteria.lockHolder) {
        whereClause += ' AND locked_by = ?';
        params.push(criteria.lockHolder);
      }

      if (criteria.lockKey) {
        whereClause += ' AND lock_key = ?';
        params.push(criteria.lockKey);
      }

      const result = this.db.prepare(`
        DELETE FROM resource_locks
        WHERE ${whereClause}
      `).run(...params);

      this.stats.locksReleased += result.changes;
      console.log(`🔓 Released ${result.changes} locks by criteria`);

      return { success: true, released: result.changes };

    } catch (error) {
      console.error('❌ Error releasing locks by criteria:', error.message);
      return { success: false, error: error.message };
    }
  }

  /**
   * Check if a lock exists and is valid
   */
  checkLock(lockType, resourceId) {
    try {
      const lockKey = this.generateLockKey(lockType, resourceId);

      const lock = this.db.prepare(`
        SELECT id, locked_by, expires_at, metadata
        FROM resource_locks
        WHERE lock_key = ? AND lock_type = ? AND resource_id = ?
        ORDER BY id DESC LIMIT 1
      `).get(lockKey, lockType, resourceId);

      if (!lock) {
        return { exists: false };
      }

      const isExpired = new Date(lock.expires_at) < new Date();

      if (isExpired) {
        // Clean up expired lock
        this.releaseLock(lock.id);
        return { exists: false, reason: 'Lock expired and cleaned' };
      }

      return {
        exists: true,
        lockId: lock.id,
        lockedBy: lock.locked_by,
        expiresAt: lock.expires_at,
        metadata: lock.metadata ? JSON.parse(lock.metadata) : null
      };

    } catch (error) {
      console.error('❌ Error checking lock:', error.message);
      return { exists: false, error: error.message };
    }
  }

  /**
   * Get all active locks
   */
  getActiveLocks(filter = {}) {
    try {
      let whereClause = 'expires_at > CURRENT_TIMESTAMP';
      let params = [];

      if (filter.lockType) {
        whereClause += ' AND lock_type = ?';
        params.push(filter.lockType);
      }

      if (filter.lockHolder) {
        whereClause += ' AND locked_by = ?';
        params.push(filter.lockHolder);
      }

      const locks = this.db.prepare(`
        SELECT id, lock_key, lock_type, resource_id, locked_by,
               created_at, expires_at, metadata
        FROM resource_locks
        WHERE ${whereClause}
        ORDER BY created_at DESC
      `).all(...params);

      // Parse metadata
      return locks.map(lock => ({
        ...lock,
        metadata: lock.metadata ? JSON.parse(lock.metadata) : null
      }));

    } catch (error) {
      console.error('❌ Error getting active locks:', error.message);
      return [];
    }
  }

  /**
   * Clean up expired locks
   */
  cleanupExpiredLocks(lockKey = null, lockType = null) {
    try {
      let whereClause = 'expires_at < CURRENT_TIMESTAMP';
      let params = [];

      if (lockKey && lockType) {
        whereClause += ' AND lock_key = ? AND lock_type = ?';
        params.push(lockKey, lockType);
      }

      const result = this.db.prepare(`
        DELETE FROM resource_locks
        WHERE ${whereClause}
      `).run(...params);

      if (result.changes > 0) {
        this.stats.lockTimeouts += result.changes;
      }

      return result.changes;

    } catch (error) {
      console.error('❌ Error cleaning expired locks:', error.message);
      return 0;
    }
  }

  /**
   * Clean up stale locks (older than stale timeout)
   */
  cleanupStaleLocks() {
    try {
      const staleTime = new Date(Date.now() - this.config.staleLockTimeout).toISOString();

      const result = this.db.prepare(`
        DELETE FROM resource_locks
        WHERE created_at < ? AND expires_at < CURRENT_TIMESTAMP
      `).run(staleTime);

      if (result.changes > 0) {
        this.stats.staleLocksCleaned += result.changes;
        console.log(`🧹 Cleaned ${result.changes} stale locks`);
      }

      return result.changes;

    } catch (error) {
      console.error('❌ Error cleaning stale locks:', error.message);
      return 0;
    }
  }

  /**
   * Start automatic stale lock cleanup
   */
  startStaleLockCleanup() {
    setInterval(() => {
      try {
        this.cleanupStaleLocks();
      } catch (error) {
        console.error('❌ Stale lock cleanup error:', error);
      }
    }, this.config.cleanupInterval);
  }

  /**
   * Get lock statistics
   */
  getStats() {
    const activeLocks = this.getActiveLocks();

    return {
      ...this.stats,
      activeLocksCount: activeLocks.length,
      activeLocksByType: this.getLocksByType(activeLocks),
      config: this.config
    };
  }

  /**
   * Group locks by type
   */
  getLocksByType(locks) {
    const byType = {};

    for (const lock of locks) {
      if (!byType[lock.lock_type]) {
        byType[lock.lock_type] = 0;
      }
      byType[lock.lock_type]++;
    }

    return byType;
  }

  /**
   * Utility function for delays
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

export default PersistentLockService;