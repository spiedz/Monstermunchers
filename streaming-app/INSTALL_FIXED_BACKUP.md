# 🔧 Install Fixed Daily Stats Backup Script

## Problem
The old backup script wasn't capturing stats correctly because nginx log rotation was moving logs before the script could read them.

## Solution
This fixed script checks rotated logs (including compressed `.gz` files) to ensure all stats are captured.

---

## 📋 Installation Steps

### 1. Upload the Fixed Script to Your VPS

From your **local machine** (Windows), run:

```powershell
# Navigate to streaming-app directory
cd C:\Users\marci\Desktop\MonsterMunchers\streaming-app

# Upload the fixed script to your VPS
scp backup-daily-stats-fixed.sh root@YOUR_VPS_IP:/usr/local/bin/
```

Replace `YOUR_VPS_IP` with your actual server IP.

---

### 2. SSH into Your VPS

```powershell
ssh root@YOUR_VPS_IP
```

---

### 3. Make the Script Executable

```bash
chmod +x /usr/local/bin/backup-daily-stats-fixed.sh
```

---

### 4. Test the Script Manually

```bash
# Run it to see if it works
/usr/local/bin/backup-daily-stats-fixed.sh

# Check if it created today's stats
ls -lh /var/www/stats/

# View the latest stats file
cat /var/www/stats/$(date -d "yesterday" +%Y-%m-%d).json | python3 -m json.tool
```

---

### 5. Update Cron Job

```bash
# Edit crontab
crontab -e

# Find this line:
# 59 23 * * * /usr/local/bin/backup-daily-stats.sh

# Replace it with:
59 23 * * * /usr/local/bin/backup-daily-stats-fixed.sh

# Save and exit (Ctrl+X, then Y, then Enter)
```

---

### 6. Verify Cron Job

```bash
# Check if cron job is updated
crontab -l | grep backup-daily-stats
```

You should see:
```
59 23 * * * /usr/local/bin/backup-daily-stats-fixed.sh
```

---

### 7. Check Backup Logs

```bash
# View backup log to see if it's working
tail -20 /var/log/stats-backup.log
```

---

## 🎯 What This Script Does Better

### ✅ Improvements:
1. **Checks Rotated Logs** - Reads from `access.log.1` or `access.log.1.gz`
2. **Handles Compression** - Uses `zcat` for `.gz` files
3. **Better Error Handling** - Logs warnings if no data found
4. **Debug Info** - Includes which log file was used
5. **Proper Permissions** - Sets correct ownership for web access

### 📊 Output Format:
```json
{
  "date": "2025-10-05",
  "totalRequests": 662,
  "uniqueVisitors": 465,
  "pageViews": 138,
  "moviePages": 21,
  "seriesPages": 25,
  "homepageViews": 81,
  "searchQueries": 1,
  "timestamp": "2025-10-06T23:59:01Z",
  "logFile": "/var/log/nginx/access.log.1"
}
```

---

## 🔍 Troubleshooting

### If stats are still 0:

```bash
# Check nginx log rotation schedule
cat /etc/logrotate.d/nginx

# Check when logs were last rotated
ls -lh /var/log/nginx/access.log*

# Manually test with specific date
DATE="2025-10-05"
NGINX_DATE="05/Oct/2025"
zcat /var/log/nginx/access.log.1.gz | grep "$NGINX_DATE" | wc -l
```

### If you need to regenerate yesterday's stats:

```bash
# Run the script manually for yesterday
/usr/local/bin/backup-daily-stats-fixed.sh

# Check the output
cat /var/www/stats/$(date -d "yesterday" +%Y-%m-%d).json
```

---

## 📅 Schedule

The script runs **daily at 11:59 PM** to capture the full day's stats before midnight.

---

## ✅ Success Indicators

After installation, you should see:
- ✅ New JSON files in `/var/www/stats/` with accurate data
- ✅ Log entries in `/var/log/stats-backup.log` showing request counts
- ✅ No more "0 requests" in historical stats

---

## 🚀 Next Steps

1. Wait until tomorrow (Oct 7) at 11:59 PM
2. Check if today's stats (Oct 6) are saved correctly:
   ```bash
   cat /var/www/stats/2025-10-06.json
   ```
3. You should see ~662 requests, 465 visitors! 🎉

---

## 📞 Need Help?

If you encounter any issues, check:
- `/var/log/stats-backup.log` - Backup script logs
- `/var/log/nginx/error.log` - Nginx errors
- Run the script manually to see real-time output

---

**Created:** October 6, 2025  
**Status:** Ready to Deploy ✅















