/**
 * File Path Monitoring Service
 * Comprehensive monitoring and alerting for file path issues
 * Provides real-time monitoring and proactive issue detection
 */

import chalk from 'chalk';
import cron from 'node-cron';
import { monitorFilePathIssues, cleanupOrphanedEpisodes } from './episodeValidationService.js';
import { addLog } from './database.js';

/**
 * File path monitoring results
 */
let lastMonitoringResults = {
  timestamp: null,
  issues_found: 0,
  issues: []
};

/**
 * Run comprehensive file path monitoring
 * @returns {Object} - Monitoring results
 */
export async function runFilePathMonitoring() {
  try {
    console.log(chalk.blue('🔍 Running comprehensive file path monitoring...'));
    
    const results = monitorFilePathIssues();
    lastMonitoringResults = {
      ...results,
      timestamp: new Date().toISOString()
    };
    
    // * Log critical issues
    if (results.issues_found > 0) {
      const criticalIssues = results.issues.filter(issue => issue.severity === 'high');
      if (criticalIssues.length > 0) {
        console.log(chalk.red(`🚨 CRITICAL: ${criticalIssues.length} high-severity file path issues detected`));
        
        // * Add system log for critical issues
        await addLog(null, 'FILE_PATH_CRITICAL', 
          `Detected ${criticalIssues.length} critical file path issues: ${
            criticalIssues.map(i => i.type).join(', ')
          }`
        );
      }
    }
    
    return results;
  } catch (error) {
    console.error(chalk.red(`❌ File path monitoring failed: ${error.message}`));
    await addLog(null, 'FILE_PATH_MONITORING_ERROR', `Monitoring failed: ${error.message}`);
    return { issues_found: 0, issues: [] };
  }
}

/**
 * Get monitoring statistics
 * @returns {Object} - Statistics
 */
export function getMonitoringStats() {
  return {
    last_check: lastMonitoringResults.timestamp,
    issues_found: lastMonitoringResults.issues_found,
    issues: lastMonitoringResults.issues,
    status: lastMonitoringResults.issues_found === 0 ? 'healthy' : 'issues_detected'
  };
}

/**
 * Run automatic remediation for detected issues
 * @returns {Object} - Remediation results
 */
export async function runAutomaticRemediation() {
  try {
    console.log(chalk.blue('🔧 Running automatic remediation...'));
    
    const results = await runFilePathMonitoring();
    
    if (results.issues_found === 0) {
      return {
        success: true,
        actions_taken: 0,
        message: 'No issues found - no remediation needed'
      };
    }
    
    let actionsTaken = 0;
    
    // * Clean up orphaned episodes
    const cleanedCount = cleanupOrphanedEpisodes();
    if (cleanedCount > 0) {
      actionsTaken += cleanedCount;
      await addLog(null, 'AUTO_REMEDIATION', `Cleaned up ${cleanedCount} orphaned episodes`);
    }
    
    // * Additional remediation actions can be added here
    // * For example: fixing file paths, re-queuing videos, etc.
    
    return {
      success: true,
      actions_taken: actionsTaken,
      issues_found: results.issues_found,
      message: `Remediation complete: ${actionsTaken} actions taken`
    };
  } catch (error) {
    console.error(chalk.red(`❌ Automatic remediation failed: ${error.message}`));
    await addLog(null, 'AUTO_REMEDIATION_ERROR', `Remediation failed: ${error.message}`);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Schedule monitoring and remediation
 */
export function scheduleFilePathMonitoring() {
  console.log(chalk.blue('📅 Scheduling file path monitoring every 30 minutes'));
  
  // * Monitor every 30 minutes
  cron.schedule('*/30 * * * *', async () => {
    console.log(chalk.blue(`\n🕐 Running scheduled file path monitoring...`));
    await runFilePathMonitoring();
  }, {
    scheduled: true,
    timezone: "UTC"
  });
  
  // * Remediation every 2 hours
  cron.schedule('0 */2 * * *', async () => {
    console.log(chalk.blue(`\n🔧 Running scheduled file path remediation...`));
    await runAutomaticRemediation();
  }, {
    scheduled: true,
    timezone: "UTC"
  });
  
  // * Initial monitoring after startup
  setTimeout(async () => {
    console.log(chalk.blue('🚀 Running initial file path monitoring...'));
    await runFilePathMonitoring();
  }, 60000); // * Wait 1 minute after startup
}

/**
 * Health check for file path monitoring
 * @returns {Object} - Health status
 */
export function getFilePathHealthStatus() {
  const now = new Date();
  const lastCheck = lastMonitoringResults.timestamp ? new Date(lastMonitoringResults.timestamp) : null;
  
  if (!lastCheck) {
    return {
      status: 'unknown',
      message: 'No monitoring data available',
      last_check: null
    };
  }
  
  const timeSinceLastCheck = now - lastCheck;
  const hoursSinceLastCheck = timeSinceLastCheck / (1000 * 60 * 60);
  
  if (hoursSinceLastCheck > 2) {
    return {
      status: 'warning',
      message: 'Monitoring data is stale',
      last_check: lastMonitoringResults.timestamp,
      hours_since_last_check: hoursSinceLastCheck.toFixed(1)
    };
  }
  
  if (lastMonitoringResults.issues_found > 0) {
    return {
      status: 'issues',
      message: `${lastMonitoringResults.issues_found} file path issues detected`,
      last_check: lastMonitoringResults.timestamp,
      issues: lastMonitoringResults.issues
    };
  }
  
  return {
    status: 'healthy',
    message: 'No file path issues detected',
    last_check: lastMonitoringResults.timestamp
  };
}

export default {
  runFilePathMonitoring,
  getMonitoringStats,
  runAutomaticRemediation,
  scheduleFilePathMonitoring,
  getFilePathHealthStatus
};
