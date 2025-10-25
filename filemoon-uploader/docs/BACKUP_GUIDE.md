# Database Backup Guide

This guide explains how to use the automated backup system for MonsterMunchers database.

## Overview

The backup system provides:
- **Automated scheduled backups** (hourly, daily, weekly, monthly)
- **Manual backup creation**
- **Database restoration**
- **Backup health monitoring**
- **Automatic cleanup of old backups**

## Backup Schedule

| Frequency | Time | Retention | Purpose |
|-----------|------|-----------|---------|
| **Hourly** | Every hour (at :00) | 1 day | Quick recovery from recent issues |
| **Daily** | 2:00 AM | 7 days | Point-in-time recovery |
| **Weekly** | Sunday 3:00 AM | 4 weeks | Weekly snapshots |
| **Monthly** | 1st of month 4:00 AM | 12 months | Long-term archives |
| **Cleanup** | Daily 5:00 AM | - | Remove old backups |

## File Locations

- **Database**: `/opt/filemoon-uploader/server/database/videos.db`
- **Backups**: `/opt/filemoon-uploader/server/database/backups/`
- **Logs**: `/opt/filemoon-uploader/logs/backup.log`
- **Scripts**: `/opt/filemoon-uploader/scripts/`

## Backup Commands

### 1. Create Manual Backup

```bash
cd /opt/filemoon-uploader
node scripts/backup-database.js backup
```

**Output:**
```
🗄️  Creating manual backup: videos-2025-10-18T15-30-00-manual.db
✅ Backup created: videos-2025-10-18T15-30-00-manual.db (0.53 MB)
📄 JSON export created: videos-2025-10-18T15-30-00-manual.json
🧹 Cleaning up old backups...
✅ Cleanup completed. Deleted 0 old backups.
```

### 2. List Available Backups

```bash
cd /opt/filemoon-uploader
node scripts/backup-database.js list
```

**Output:**
```
📋 Available Backups:
────────────────────────────────────────────────────────────────────────────────
videos-2025-10-18T15-30-00-manual.db                      0.53 MB  Just now
videos-2025-10-18T03-00-00-scheduled.db                  0.53 MB  12h ago
videos-2025-10-17T03-00-00-scheduled.db                  0.53 MB  1d ago
────────────────────────────────────────────────────────────────────────────────
Total: 3 backups
```

### 3. Restore from Backup

⚠️ **Warning**: This will replace the current database. Make sure to create a backup first!

```bash
cd /opt/filemoon-uploader
node scripts/backup-database.js restore <backup-filename>
```

**Example:**
```bash
node scripts/backup-database.js restore videos-2025-10-18T15-30-00-manual.db
```

**Output:**
```
🔄 Restoring from backup: videos-2025-10-18T15-30-00-manual.db
   Stopping database processes...
   ✅ Created pre-restore backup: videos-2025-10-18T15-45-00-pre-restore.db
   ✅ Database restored from videos-2025-10-18T15-30-00-manual.db
   ✅ Restarted filemoon-uploader service
✅ Restore completed successfully!
```

### 4. View Database Statistics

```bash
cd /opt/filemoon-uploader
node scripts/backup-database.js stats
```

**Output:**
```
📊 Database Statistics:
──────────────────────────────────────────────────
Total Videos:           1,395
Completed Videos:       1,395
Movies with TMDB:       1,018
TV Episodes with TMDB:  377
Unique TV Shows:        31
Database Size:          0.53 MB
──────────────────────────────────────────────────
```

### 5. Backup Health Check

```bash
cd /opt/filemoon-uploader
node scripts/backup-monitor.js
```

**Output:**
```
🏥 Backup Health Check
──────────────────────────────────────────────────
📊 Found 5 backup files
✅ Most recent backup: 0 hours ago
✅ Database file exists (0.53 MB)
──────────────────────────────────────────────────
🏥 Overall Status: HEALTHY
✅ All checks passed

📈 Backup Statistics:
──────────────────────────────────────────────────
Total Backups:        5
Total Storage Used:   2.65 MB
Oldest Backup:        3 days ago
Backup Directory:     /opt/filemoon-uploader/server/database/backups
Last 24 hours:        5 backups
Last 7 days:          5 backups

✅ Backup system is healthy!
```

### 6. Manual Cleanup

```bash
cd /opt/filemoon-uploader
node scripts/backup-database.js cleanup
```

## Backup File Naming

Backup files follow this pattern:
```
videos-YYYY-MM-DDTHH-MM-SS-<type>.db
```

Examples:
- `videos-2025-10-18T15-30-00-manual.db` - Manual backup
- `videos-2025-10-18T03-00-00-scheduled.db` - Scheduled backup
- `videos-2025-10-18T15-30-00-pre-restore.db` - Pre-restore backup

## Emergency Procedures

### Scenario 1: Database Corruption

1. **Stop the application**:
   ```bash
   pm2 stop filemoon-uploader
   ```

2. **Check backup health**:
   ```bash
   node scripts/backup-monitor.js
   ```

3. **List recent backups**:
   ```bash
   node scripts/backup-database.js list
   ```

4. **Restore from latest good backup**:
   ```bash
   node scripts/backup-database.js restore <latest-backup>
   ```

5. **Verify restoration**:
   ```bash
   node scripts/backup-database.js stats
   ```

### Scenario 2: Accidental Data Deletion

1. **Immediately stop the application**:
   ```bash
   pm2 stop filemoon-uploader
   ```

2. **Create emergency backup** (preserves current state):
   ```bash
   node scripts/backup-database.js backup
   ```

3. **Restore from backup before deletion**:
   ```bash
   node scripts/backup-database.js restore <backup-before-deletion>
   ```

### Scenario 3: Server Migration

1. **Create final backup on old server**:
   ```bash
   node scripts/backup-database.js backup
   ```

2. **Copy backup files to new server**:
   ```bash
   scp /opt/filemoon-uploader/server/database/backups/* user@newserver:/opt/filemoon-uploader/server/database/backups/
   ```

3. **On new server, restore backup**:
   ```bash
   node scripts/backup-database.js restore <backup-file>
   ```

## Monitoring and Alerts

### Manual Health Check

Run this daily or set up as monitoring:
```bash
cd /opt/filemoon-uploader && node scripts/backup-monitor.js
```

The monitor will:
- Check if recent backups exist (within 24 hours)
- Verify backup file integrity
- Check database file accessibility
- Report any issues

### Log Monitoring

Check backup logs:
```bash
tail -f /opt/filemoon-uploader/logs/backup.log
```

### Storage Monitoring

Check backup directory size:
```bash
du -sh /opt/filemoon-uploader/server/database/backups/
```

## Troubleshooting

### Common Issues

1. **"Permission denied" errors**:
   ```bash
   sudo chown -R root:root /opt/filemoon-uploader
   chmod +x /opt/filemoon-uploader/scripts/*.js
   ```

2. **"Database locked" errors**:
   ```bash
   pm2 stop filemoon-uploader
   # Try backup again
   pm2 start filemoon-uploader
   ```

3. **"No such file or directory"**:
   ```bash
   # Check if database exists
   ls -la /opt/filemoon-uploader/server/database/videos.db
   ```

4. **Cron jobs not running**:
   ```bash
   # Check cron service
   systemctl status cron

   # Check cron jobs
   crontab -l

   # Check cron logs
   tail -f /var/log/cron.log
   ```

### Getting Help

1. Check logs: `/opt/filemoon-uploader/logs/backup.log`
2. Run health monitor: `node scripts/backup-monitor.js`
3. List available backups: `node scripts/backup-database.js list`

## Best Practices

1. **Regular Monitoring**: Check backup health weekly
2. **Test Restores**: Perform test restores monthly on non-production
3. **Offsite Backup**: Consider copying backups to cloud storage
4. **Documentation**: Keep this guide accessible
5. **Monitoring**: Set up alerts for backup failures

## Automation Status

✅ **Cron jobs installed**:
- Hourly backups: `0 * * * *`
- Daily backups: `0 2 * * *`
- Weekly backups: `0 3 * * 0`
- Monthly backups: `0 4 1 * *`
- Cleanup: `0 5 * * *`

✅ **Retention Policy**:
- Hourly: 1 day
- Daily: 7 days
- Weekly: 4 weeks
- Monthly: 12 months

✅ **Backup Types**:
- SQLite database files (.db)
- JSON exports (.json)
- Pre-restore backups

✅ **Monitoring**:
- Health checks included
- Size verification
- Integrity checks
- Logging enabled

---

**Last Updated**: 2025-10-18
**Version**: 1.0
**Maintainer**: MonsterMunchers Team