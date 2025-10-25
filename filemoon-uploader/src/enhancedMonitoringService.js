/**
 * 📊 Enhanced Monitoring & Alerting Service
 *
 * Real-time monitoring with intelligent alerting for:
 * - Disk space issues
 * - Failed videos threshold
 * - Service downtime
 * - Processing queue stagnation
 * - Performance degradation
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import { existsSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const DB_PATH = process.env.DATABASE_PATH?.replace('.json', '.db') || './server/database/videos.db';

export class EnhancedMonitoringService {
  constructor() {
    this.db = null;
    this.config = {
      // Alert thresholds
      diskSpaceWarning: 75,    // 75% disk usage
      diskSpaceCritical: 85,   // 85% disk usage
      diskSpaceEmergency: 95,  // 95% disk usage

      failedVideosWarning: 20,  // 20 failed videos
      failedVideosCritical: 50, // 50 failed videos

      queueStagnationMinutes: 30, // No processing for 30 minutes
      serviceDowntimeSeconds: 60, // Service not responding

      performanceThresholds: {
        downloadSpeedMin: 1,     // 1 MB/s minimum
        uploadSpeedMin: 0.5,     // 0.5 MB/s minimum
        processingTimeMax: 7200, // 2 hours max per video
        errorRateMax: 0.1        // 10% error rate max
      },

      // Monitoring intervals
      checkInterval: 60 * 1000,      // Every minute
      deepCheckInterval: 5 * 60 * 1000, // Every 5 minutes
      alertCooldown: 30 * 60 * 1000,  // 30 minutes between same alerts

      // Alert destinations
      enableConsoleAlerts: true,
      enableFileAlerts: true,
      enableWebhookAlerts: process.env.WEBHOOK_URL ? true : false,
      webhookUrl: process.env.WEBHOOK_URL,
      alertLogFile: './logs/alerts.log'
    };

    this.alertHistory = new Map();
    this.metrics = {
      startTime: Date.now(),
      totalChecks: 0,
      alertsTriggered: 0,
      lastSuccessfulCheck: null,
      systemUptime: 0
    };

    this.status = {
      healthy: true,
      issues: [],
      lastCheck: null,
      uptime: 0
    };

    this.alertLogs = [];
  }

  initialize() {
    try {
      this.db = new Database(DB_PATH);

      // Create monitoring tables
      this.createMonitoringTables();

      // Ensure alert log directory exists
      if (this.config.enableFileAlerts) {
        const logDir = path.dirname(this.config.alertLogFile);
        if (!existsSync(logDir)) {
          fs.mkdirSync(logDir, { recursive: true });
        }
      }

      console.log('📊 Enhanced monitoring service initialized');
      this.metrics.startTime = Date.now();

    } catch (error) {
      console.error('❌ Failed to initialize monitoring service:', error.message);
      throw error;
    }
  }

  /**
   * Create monitoring tables
   */
  createMonitoringTables() {
    try {
      // System metrics table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS system_metrics (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
          metric_name TEXT NOT NULL,
          metric_value REAL NOT NULL,
          metadata TEXT
        );
      `);

      // Alerts table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS alerts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          alert_type TEXT NOT NULL,
          severity TEXT NOT NULL,
          message TEXT NOT NULL,
          details TEXT,
          triggered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          resolved_at DATETIME,
          status TEXT DEFAULT 'active'
        );
      `);

      // Service status table
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS service_status (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          service_name TEXT NOT NULL,
          status TEXT NOT NULL,
          response_time REAL,
          last_check DATETIME DEFAULT CURRENT_TIMESTAMP,
          metadata TEXT
        );
      `);

      console.log('✅ Monitoring tables initialized');

    } catch (error) {
      console.error('❌ Failed to create monitoring tables:', error.message);
      throw error;
    }
  }

  /**
   * Perform comprehensive system health check
   */
  async performHealthCheck() {
    const startTime = Date.now();
    this.metrics.totalChecks++;

    try {
      console.log('🔍 Performing comprehensive health check...');

      const healthReport = {
        timestamp: new Date().toISOString(),
        overall: 'healthy',
        checks: {},
        issues: [],
        metrics: {}
      };

      // 1. Disk space check
      const diskCheck = await this.checkDiskSpace();
      healthReport.checks.diskSpace = diskCheck;
      if (!diskCheck.healthy) {
        healthReport.issues.push(diskCheck);
      }

      // 2. Database connectivity check
      const dbCheck = this.checkDatabaseConnectivity();
      healthReport.checks.database = dbCheck;
      if (!dbCheck.healthy) {
        healthReport.issues.push(dbCheck);
      }

      // 3. Queue health check
      const queueCheck = await this.checkQueueHealth();
      healthReport.checks.queue = queueCheck;
      if (!queueCheck.healthy) {
        healthReport.issues.push(queueCheck);
      }

      // 4. Failed videos check
      const failedCheck = this.checkFailedVideos();
      healthReport.checks.failedVideos = failedCheck;
      if (!failedCheck.healthy) {
        healthReport.issues.push(failedCheck);
      }

      // 5. Service response check
      const serviceCheck = await this.checkServiceResponse();
      healthReport.checks.service = serviceCheck;
      if (!serviceCheck.healthy) {
        healthReport.issues.push(serviceCheck);
      }

      // 6. Performance metrics check
      const performanceCheck = await this.checkPerformanceMetrics();
      healthReport.checks.performance = performanceCheck;
      if (!performanceCheck.healthy) {
        healthReport.issues.push(performanceCheck);
      }

      // Determine overall health
      healthReport.overall = healthReport.issues.length === 0 ? 'healthy' : 'degraded';
      if (healthReport.issues.some(issue => issue.severity === 'critical')) {
        healthReport.overall = 'critical';
      }

      // Update status
      this.status = {
        healthy: healthReport.overall === 'healthy',
        issues: healthReport.issues,
        lastCheck: new Date(),
        uptime: Date.now() - this.metrics.startTime
      };

      // Process alerts
      await this.processAlerts(healthReport);

      // Store metrics
      this.storeHealthMetrics(healthReport);

      // Log check completion
      const duration = Date.now() - startTime;
      console.log(`✅ Health check completed in ${duration}ms - Status: ${healthReport.overall}`);

      if (healthReport.issues.length > 0) {
        console.log(`⚠️  Found ${healthReport.issues.length} issues`);
      }

      this.metrics.lastSuccessfulCheck = Date.now();

      return healthReport;

    } catch (error) {
      console.error('❌ Health check failed:', error);

      const errorAlert = {
        type: 'health_check_error',
        severity: 'critical',
        message: `Health check failed: ${error.message}`,
        details: error.stack
      };

      await this.sendAlert(errorAlert);

      return {
        timestamp: new Date().toISOString(),
        overall: 'error',
        error: error.message,
        checks: {},
        issues: [errorAlert]
      };
    }
  }

  /**
   * Check disk space usage
   */
  async checkDiskSpace() {
    try {
      const torrentPath = './server/torrents';

      if (!existsSync(torrentPath)) {
        return {
          healthy: true,
          usage: 0,
          free: 'unknown',
          message: 'Torrents directory not found'
        };
      }

      // Calculate directory size
      const totalSize = this.calculateDirectorySize(torrentPath);
      const usagePercent = Math.min(95, (totalSize / (150 * 1024 * 1024 * 1024)) * 100); // Assume 150GB total

      let severity = null;
      let healthy = true;

      if (usagePercent >= this.config.diskSpaceEmergency) {
        severity = 'critical';
        healthy = false;
      } else if (usagePercent >= this.config.diskSpaceCritical) {
        severity = 'warning';
        healthy = false;
      } else if (usagePercent >= this.config.diskSpaceWarning) {
        severity = 'info';
      }

      return {
        healthy,
        severity,
        usage: Math.round(usagePercent),
        free: Math.round(150 - (totalSize / 1024 / 1024 / 1024)) + 'GB',
        message: `Disk usage: ${Math.round(usagePercent)}%`,
        sizeGB: Math.round(totalSize / 1024 / 1024 / 1024)
      };

    } catch (error) {
      return {
        healthy: false,
        severity: 'critical',
        message: `Disk check failed: ${error.message}`,
        error: error.message
      };
    }
  }

  /**
   * Calculate directory size
   */
  calculateDirectorySize(dirPath) {
    let totalSize = 0;

    try {
      const files = fs.readdirSync(dirPath);

      for (const file of files) {
        const filePath = path.join(dirPath, file);
        const stats = fs.statSync(filePath);

        if (stats.isFile()) {
          totalSize += stats.size;
        } else if (stats.isDirectory()) {
          totalSize += this.calculateDirectorySize(filePath);
        }
      }
    } catch (error) {
      console.warn(`⚠️  Error calculating directory size: ${error.message}`);
    }

    return totalSize;
  }

  /**
   * Check database connectivity
   */
  checkDatabaseConnectivity() {
    try {
      const result = this.db.prepare('SELECT COUNT(*) as count FROM videos LIMIT 1').get();
      return {
        healthy: true,
        message: 'Database connection OK',
        videoCount: result.count
      };
    } catch (error) {
      return {
        healthy: false,
        severity: 'critical',
        message: `Database connection failed: ${error.message}`,
        error: error.message
      };
    }
  }

  /**
   * Check queue health
   */
  async checkQueueHealth() {
    try {
      const stats = this.db.prepare(`
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'queued' THEN 1 ELSE 0 END) as queued,
          SUM(CASE WHEN status = 'downloading' THEN 1 ELSE 0 END) as downloading,
          SUM(CASE WHEN status = 'uploading' THEN 1 ELSE 0 END) as uploading,
          SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing
        FROM videos
      `).get();

      // Check for queue stagnation
      const lastProcessing = this.db.prepare(`
        SELECT MAX(updated_at) as last_update FROM videos
        WHERE status IN ('downloading', 'uploading', 'processing')
      `).get();

      let healthy = true;
      let severity = null;
      let message = `Queue: ${stats.queued} queued, ${stats.downloading} downloading, ${stats.uploading} uploading`;

      // Check if queue is stagnant
      if (stats.downloading === 0 && stats.uploading === 0 && stats.queued > 0) {
        if (lastProcessing.last_update) {
          const lastUpdate = new Date(lastProcessing.last_update);
          const minutesSinceProcessing = (Date.now() - lastUpdate.getTime()) / (1000 * 60);

          if (minutesSinceProcessing > this.config.queueStagnationMinutes) {
            healthy = false;
            severity = 'warning';
            message += ` - Stagnant for ${Math.round(minutesSinceProcessing)} minutes`;
          }
        }
      }

      return {
        healthy,
        severity,
        message,
        stats,
        lastProcessing: lastProcessing.last_update
      };

    } catch (error) {
      return {
        healthy: false,
        severity: 'critical',
        message: `Queue check failed: ${error.message}`,
        error: error.message
      };
    }
  }

  /**
   * Check failed videos count
   */
  checkFailedVideos() {
    try {
      const failedCount = this.db.prepare('SELECT COUNT(*) as count FROM videos WHERE status = "failed"').get().count;
      const recentFailures = this.db.prepare(`
        SELECT COUNT(*) as count FROM videos
        WHERE status = 'failed' AND updated_at > datetime('now', '-1 hour')
      `).get().count;

      let healthy = true;
      let severity = null;
      let message = `Failed videos: ${failedCount}`;

      if (failedCount >= this.config.failedVideosCritical) {
        healthy = false;
        severity = 'critical';
        message += ` (CRITICAL)`;
      } else if (failedCount >= this.config.failedVideosWarning) {
        healthy = false;
        severity = 'warning';
        message += ` (WARNING)`;
      }

      if (recentFailures > 5) {
        message += ` - ${recentFailures} in last hour`;
      }

      return {
        healthy,
        severity,
        message,
        failedCount,
        recentFailures
      };

    } catch (error) {
      return {
        healthy: false,
        severity: 'critical',
        message: `Failed videos check error: ${error.message}`,
        error: error.message
      };
    }
  }

  /**
   * Check service response time
   */
  async checkServiceResponse() {
    try {
      const startTime = Date.now();

      // Try to access the API
      const response = await fetch('http://localhost:3001/api/stats', {
        headers: { 'X-API-Key': process.env.API_SECRET || 'monstermunchers_secret_2025' },
        signal: AbortSignal.timeout(10000) // 10 second timeout
      });

      const responseTime = Date.now() - startTime;

      if (response.ok) {
        return {
          healthy: true,
          responseTime,
          message: `Service responding in ${responseTime}ms`
        };
      } else {
        return {
          healthy: false,
          severity: 'critical',
          responseTime,
          message: `Service returned status: ${response.status}`,
          status: response.status
        };
      }

    } catch (error) {
      return {
        healthy: false,
        severity: 'critical',
        message: `Service not responding: ${error.message}`,
        error: error.message
      };
    }
  }

  /**
   * Check performance metrics
   */
  async checkPerformanceMetrics() {
    try {
      const metrics = {
        avgProcessingTime: 0,
        successRate: 0,
        errorRate: 0,
        activeDownloads: 0
      };

      // Calculate success rate
      const totalStats = this.db.prepare(`
        SELECT
          COUNT(*) as total,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
        FROM videos
      `).get();

      if (totalStats.total > 0) {
        metrics.successRate = totalStats.completed / totalStats.total;
        metrics.errorRate = totalStats.failed / totalStats.total;
      }

      // Get active downloads
      const activeStats = this.db.prepare(`
        SELECT COUNT(*) as count FROM videos
        WHERE status IN ('downloading', 'uploading', 'processing')
      `).get();

      metrics.activeDownloads = activeStats.count;

      let healthy = true;
      let severity = null;
      let message = `Success rate: ${(metrics.successRate * 100).toFixed(1)}%`;

      // Check error rate
      if (metrics.errorRate > this.config.performanceThresholds.errorRateMax) {
        healthy = false;
        severity = 'warning';
        message += ` - High error rate: ${(metrics.errorRate * 100).toFixed(1)}%`;
      }

      return {
        healthy,
        severity,
        message,
        metrics
      };

    } catch (error) {
      return {
        healthy: false,
        severity: 'critical',
        message: `Performance check failed: ${error.message}`,
        error: error.message
      };
    }
  }

  /**
   * Process alerts from health check
   */
  async processAlerts(healthReport) {
    for (const issue of healthReport.issues) {
      const alertKey = `${issue.type || issue.severity}_${issue.message?.substring(0, 50) || 'unknown'}`;

      // Check cooldown
      if (this.alertHistory.has(alertKey)) {
        const lastAlert = this.alertHistory.get(alertKey);
        const timeSinceLastAlert = Date.now() - lastAlert;

        if (timeSinceLastAlert < this.config.alertCooldown) {
          continue; // Skip due to cooldown
        }
      }

      // Create alert
      const alert = {
        type: issue.type || 'system_health',
        severity: issue.severity || 'warning',
        message: issue.message,
        details: {
          check: Object.keys(issue)[0],
          ...issue
        },
        timestamp: new Date().toISOString()
      };

      // Send alert
      await this.sendAlert(alert);

      // Update alert history
      this.alertHistory.set(alertKey, Date.now());
      this.metrics.alertsTriggered++;
    }
  }

  /**
   * Send alert through all configured channels
   */
  async sendAlert(alert) {
    try {
      console.log(`🚨 ALERT [${alert.severity.toUpperCase()}]: ${alert.message}`);

      // Console alert
      if (this.config.enableConsoleAlerts) {
        console.log(`🚨 [${alert.severity.toUpperCase()}] ${alert.message}`);
        if (alert.details) {
          console.log(`   Details:`, JSON.stringify(alert.details, null, 2));
        }
      }

      // File alert
      if (this.config.enableFileAlerts) {
        const logEntry = `[${new Date().toISOString()}] [${alert.severity.toUpperCase()}] ${alert.type}: ${alert.message}\n`;
        if (alert.details) {
          logEntry += `Details: ${JSON.stringify(alert.details, null, 2)}\n`;
        }
        fs.appendFileSync(this.config.alertLogFile, logEntry);
      }

      // Webhook alert
      if (this.config.enableWebhookAlerts && this.config.webhookUrl) {
        await this.sendWebhookAlert(alert);
      }

      // Store in database
      this.storeAlert(alert);

      // Add to memory logs
      this.alertLogs.push(alert);

      // Keep only last 100 alerts in memory
      if (this.alertLogs.length > 100) {
        this.alertLogs = this.alertLogs.slice(-100);
      }

    } catch (error) {
      console.error('❌ Failed to send alert:', error.message);
    }
  }

  /**
   * Send webhook alert
   */
  async sendWebhookAlert(alert) {
    try {
      const payload = {
        service: 'FileMoon Uploader',
        alert: {
          type: alert.type,
          severity: alert.severity,
          message: alert.message,
          details: alert.details,
          timestamp: alert.timestamp
        },
        system: {
          uptime: this.status.uptime,
          totalChecks: this.metrics.totalChecks,
          alertsTriggered: this.metrics.alertsTriggered
        }
      };

      const response = await fetch(this.config.webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'FileMoon-Monitor/1.0'
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000)
      });

      if (!response.ok) {
        console.error(`❌ Webhook alert failed: ${response.status} ${response.statusText}`);
      }

    } catch (error) {
      console.error('❌ Webhook alert error:', error.message);
    }
  }

  /**
   * Store alert in database
   */
  storeAlert(alert) {
    try {
      this.db.prepare(`
        INSERT INTO alerts (alert_type, severity, message, details)
        VALUES (?, ?, ?, ?)
      `).run(
        alert.type,
        alert.severity,
        alert.message,
        JSON.stringify(alert.details)
      );
    } catch (error) {
      console.error('❌ Failed to store alert:', error.message);
    }
  }

  /**
   * Store health metrics
   */
  storeHealthMetrics(healthReport) {
    try {
      // Store individual metrics
      for (const [checkName, result] of Object.entries(healthReport.checks)) {
        if (result.usage !== undefined) {
          this.db.prepare(`
            INSERT INTO system_metrics (metric_name, metric_value, metadata)
            VALUES (?, ?, ?)
          `).run(
            `disk_usage_${checkName}`,
            result.usage,
            JSON.stringify(result)
          );
        }
      }

    } catch (error) {
      console.error('❌ Failed to store metrics:', error.message);
    }
  }

  /**
   * Start automated monitoring
   */
  startMonitoring() {
    console.log('🔍 Starting automated monitoring...');
    console.log(`   Check interval: ${this.config.checkInterval / 1000}s`);
    console.log(`   Deep check interval: ${this.config.deepCheckInterval / 1000}s`);

    // Regular health checks
    setInterval(async () => {
      try {
        await this.performHealthCheck();
      } catch (error) {
        console.error('❌ Monitoring check error:', error);
      }
    }, this.config.checkInterval);

    // Deep monitoring with additional metrics
    setInterval(async () => {
      try {
        console.log('🔍 Running deep monitoring analysis...');
        // Additional deep checks can be added here
      } catch (error) {
        console.error('❌ Deep monitoring error:', error);
      }
    }, this.config.deepCheckInterval);
  }

  /**
   * Get monitoring dashboard data
   */
  getDashboardData() {
    return {
      status: this.status,
      metrics: this.metrics,
      config: this.config,
      recentAlerts: this.alertLogs.slice(-10),
      alertHistory: Array.from(this.alertHistory.entries()).slice(-20)
    };
  }

  /**
   * Get historical metrics
   */
  getHistoricalMetrics(hours = 24) {
    try {
      const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

      const metrics = this.db.prepare(`
        SELECT * FROM system_metrics
        WHERE timestamp > ?
        ORDER BY timestamp DESC
      `).all(since);

      return metrics;

    } catch (error) {
      console.error('❌ Failed to get historical metrics:', error.message);
      return [];
    }
  }

  /**
   * Get recent alerts
   */
  getRecentAlerts(hours = 24) {
    try {
      const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

      const alerts = this.db.prepare(`
        SELECT * FROM alerts
        WHERE triggered_at > ?
        ORDER BY triggered_at DESC
      `).all(since);

      return alerts;

    } catch (error) {
      console.error('❌ Failed to get recent alerts:', error.message);
      return [];
    }
  }

  close() {
    if (this.db) {
      this.db.close();
    }
  }
}

export default EnhancedMonitoringService;