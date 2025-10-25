# Episode File Path Prevention System

## Overview
This comprehensive system prevents episodes from being created before season packs are fully downloaded, which was causing "file path is undefined" errors. The system includes validation, monitoring, and automatic cleanup to maintain database integrity.

## Problem Solved
- **Issue**: Episodes were created before season packs finished downloading, resulting in undefined file paths
- **Symptom**: "Cannot upload - file path is undefined (episode created before season pack download)"
- **Root Cause**: Race condition between episode creation and season pack completion

## Solution Components

### 1. Episode Validation Service (`episodeValidationService.js`)
**Purpose**: Core validation logic for file paths and episode creation

**Key Functions**:
- `validateFilePath()` - Validates file existence and accessibility
- `isSeasonPackComplete()` - Ensures season pack is fully downloaded before episode creation
- `validateEpisodeCreation()` - Prevents episode creation until season pack is complete
- `cleanupOrphanedEpisodes()` - Removes episodes with invalid file paths
- `monitorFilePathIssues()` - Detects and reports file path problems

**Validation Types**:
- ✅ File path exists and is not undefined
- ✅ File is accessible and readable
- ✅ File is not empty (size > 0)
- ✅ Season pack is fully downloaded (status = 'completed' or progress = 100%)
- ✅ Season pack directory exists

### 2. Enhanced Upload Validation (`index.js`)
**Purpose**: Prevents upload attempts with invalid file paths

**Enhancements**:
- Comprehensive file path validation before upload
- Detailed error messages for different failure types
- Automatic status updates to 'failed' with specific error messages
- File size validation and reporting

**Error Types Handled**:
- `episode_created_before_season_pack` - File path is undefined
- `file_not_found` - File doesn't exist at specified path
- `empty_file` - File exists but is empty
- `path_not_file` - Path exists but is not a file

### 3. Season Pack Creation Validation (`seasonPackService.js`)
**Purpose**: Validates episode creation during season pack processing

**Protection**:
- Checks season pack completion before creating individual episodes
- Skips episode creation if season pack is not ready
- Provides clear error messages for skipped episodes
- Maintains creation count accuracy

### 4. Orphaned Episode Cleanup Service (`orphanedEpisodeCleanupService.js`)
**Purpose**: Automatically removes orphaned episodes

**Features**:
- Runs every hour to detect orphaned episodes
- Cleans up episodes with undefined or invalid file paths
- Provides detailed cleanup reports
- Integrates with monitoring system

**Cleanup Criteria**:
- Episodes with `file_path` = NULL, empty, 'undefined', or 'UNDEFINED'
- Episodes in 'failed' or 'queued' status (safe to remove)
- Only affects TV episodes and series

### 5. File Path Monitoring Service (`filePathMonitoringService.js`)
**Purpose**: Comprehensive monitoring and alerting system

**Monitoring Schedule**:
- **Every 30 minutes**: File path issue detection
- **Every 2 hours**: Automatic remediation
- **On startup**: Initial health check

**Monitoring Features**:
- Real-time issue detection
- Severity classification (high, medium, low)
- Automatic remediation attempts
- Health status reporting
- System logging for critical issues

**Alert Types**:
- `undefined_file_paths` - Episodes with undefined paths
- `missing_files` - Episodes pointing to non-existent files
- `empty_files` - Episodes with empty files
- `season_pack_incomplete` - Episodes created before season pack completion

## Prevention Mechanisms

### 1. Pre-Creation Validation
```javascript
// Before creating any episode
const validation = validateEpisodeCreation(episodeData);
if (!validation.valid) {
  console.log(`❌ Cannot create episode: ${validation.error}`);
  return; // Skip creation
}
```

### 2. Upload-Time Validation
```javascript
// Before any upload attempt
const validation = validateFilePath(filePath);
if (!validation.valid) {
  throw new Error(`Upload validation failed: ${validation.error}`);
}
```

### 3. Automatic Cleanup
```javascript
// Every hour
const cleanedCount = cleanupOrphanedEpisodes();
console.log(`✅ Cleaned up ${cleanedCount} orphaned episodes`);
```

### 4. Continuous Monitoring
```javascript
// Every 30 minutes
const results = monitorFilePathIssues();
if (results.issues_found > 0) {
  console.log(`🚨 ${results.issues_found} file path issues detected`);
}
```

## Integration Points

### Main Application (`index.js`)
- Imported all validation services
- Scheduled cleanup and monitoring
- Enhanced upload validation
- Integrated with existing error handling

### Season Pack Service (`seasonPackService.js`)
- Added episode creation validation
- Prevents premature episode creation
- Maintains data integrity during processing

### Database Operations
- All operations now validate file paths
- Automatic cleanup of invalid records
- Comprehensive logging of issues

## Benefits

### 1. Prevention
- **Proactive**: Prevents issues before they occur
- **Validation**: Multiple validation layers
- **Timing**: Ensures proper sequencing of operations

### 2. Detection
- **Real-time**: Continuous monitoring
- **Comprehensive**: Multiple issue types detected
- **Detailed**: Specific error messages and classifications

### 3. Remediation
- **Automatic**: Self-healing system
- **Scheduled**: Regular cleanup and monitoring
- **Safe**: Only removes truly orphaned episodes

### 4. Monitoring
- **Visibility**: Clear status reporting
- **Alerting**: Critical issue notifications
- **Health**: System health status tracking

## Configuration

### Environment Variables
No additional environment variables required - uses existing database and file system access.

### Scheduling
- **Cleanup**: Every hour (configurable)
- **Monitoring**: Every 30 minutes (configurable)
- **Remediation**: Every 2 hours (configurable)

### Logging
All operations are logged with appropriate severity levels:
- `FILE_PATH_CRITICAL` - High severity issues
- `AUTO_REMEDIATION` - Cleanup actions taken
- `FILE_PATH_MONITORING_ERROR` - Monitoring failures

## Usage

### Automatic Operation
The system runs automatically once deployed. No manual intervention required.

### Manual Operations
```javascript
// Run cleanup manually
import { runOrphanedEpisodeCleanup } from './orphanedEpisodeCleanupService.js';
await runOrphanedEpisodeCleanup();

// Run monitoring manually
import { runFilePathMonitoring } from './filePathMonitoringService.js';
await runFilePathMonitoring();

// Get health status
import { getFilePathHealthStatus } from './filePathMonitoringService.js';
const health = getFilePathHealthStatus();
```

### API Integration
The system integrates with existing API endpoints and maintains compatibility with all current functionality.

## Deployment

### Files Added/Modified
- ✅ `src/episodeValidationService.js` - New validation service
- ✅ `src/orphanedEpisodeCleanupService.js` - New cleanup service
- ✅ `src/filePathMonitoringService.js` - New monitoring service
- ✅ `src/index.js` - Enhanced upload validation
- ✅ `src/seasonPackService.js` - Episode creation validation

### Dependencies
- Uses existing dependencies (better-sqlite3, chalk, node-cron)
- No additional packages required

### Database Changes
- No schema changes required
- Uses existing tables and columns
- Maintains backward compatibility

## Results

### Before Implementation
- Episodes created before season pack completion
- "File path is undefined" errors
- Manual cleanup required
- Database integrity issues

### After Implementation
- ✅ Episodes only created after season pack completion
- ✅ Comprehensive file path validation
- ✅ Automatic cleanup of orphaned episodes
- ✅ Continuous monitoring and alerting
- ✅ Self-healing system
- ✅ Database integrity maintained

## Maintenance

### Monitoring
- Check logs for `FILE_PATH_CRITICAL` messages
- Review cleanup statistics
- Monitor health status

### Tuning
- Adjust cleanup frequency if needed
- Modify validation criteria if required
- Update monitoring thresholds

### Troubleshooting
- All operations are logged with detailed messages
- Health status provides current system state
- Manual operations available for testing

This system provides comprehensive protection against file path issues while maintaining system performance and reliability.




