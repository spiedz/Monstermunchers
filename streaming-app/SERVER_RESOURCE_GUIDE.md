# 🖥️ Server Resource Monitoring Guide

## Quick Check: Run the Diagnostic Script

### 1. Upload the script to your VPS

From your **local machine**:
```powershell
scp streaming-app/check-server-resources.sh root@YOUR_VPS_IP:/root/
```

### 2. SSH into your server

```powershell
ssh root@YOUR_VPS_IP
```

### 3. Make the script executable and run it

```bash
chmod +x /root/check-server-resources.sh
/root/check-server-resources.sh
```

### 4. Save the report (optional)

```bash
/root/check-server-resources.sh > server-report-$(date +%Y-%m-%d).txt
cat server-report-$(date +%Y-%m-%d).txt
```

---

## 📊 What to Look For

### ✅ **Healthy Indicators**
- **CPU Load**: Less than number of cores (e.g., 2-core CPU should have load < 2.0)
- **Memory Usage**: Below 70%
- **Disk Usage**: Below 60%
- **Nginx**: Running with minimal errors

### ⚠️ **Warning Signs**
- **CPU Load**: Consistently above number of cores
- **Memory Usage**: 70-85%
- **Disk Usage**: 60-80%
- **Nginx errors**: More than 10 in recent logs

### 🚨 **Critical Issues**
- **CPU Load**: 2x number of cores or higher
- **Memory Usage**: Above 85%
- **Disk Usage**: Above 80%
- **Nginx**: Not running or frequent crashes

---

## 🔍 Manual Checks (If Script Doesn't Work)

### Check Memory

```bash
free -h
```

**What you want to see:**
```
              total        used        free      shared  buff/cache   available
Mem:           3.8Gi       1.2Gi       500Mi        50Mi       2.1Gi       2.3Gi
```

- **4GB RAM**: Used should be < 2.8GB (70%)
- **2GB RAM**: Used should be < 1.4GB (70%)
- **1GB RAM**: Used should be < 700MB (70%)

---

### Check CPU

```bash
top -bn1 | head -20
```

Look at the **load average** line:
```
top - 15:30:42 up 5 days,  3:21,  1 user,  load average: 0.52, 0.58, 0.59
```

**Interpretation:**
- `0.52` = Last 1 minute average
- `0.58` = Last 5 minute average  
- `0.59` = Last 15 minute average

**Rule of thumb:**
- 1-core CPU: Load should be < 1.0
- 2-core CPU: Load should be < 2.0
- 4-core CPU: Load should be < 4.0

---

### Check Disk Space

```bash
df -h
```

**What you want to see:**
```
Filesystem      Size  Used Avail Use% Mounted on
/dev/vda1        25G   12G   12G  50% /
```

- **Use% should be < 60%** for comfort
- **Use% > 80%** = Clean up logs immediately

---

### Check Active Connections

```bash
ss -ant | grep -E ':80|:443' | grep ESTAB | wc -l
```

Shows number of active HTTP/HTTPS connections.

**Typical values:**
- Low traffic: 5-20 connections
- Medium traffic: 20-100 connections
- High traffic: 100+ connections

---

## 📈 What Server Specs Do You Need?

### Current MonsterMunchers Setup

Based on your hosting cost of **£10/month**, you likely have:
- **2GB RAM** (or 4GB)
- **1-2 CPU cores**
- **25-50GB storage**
- **Shared bandwidth**

### Traffic Capacity Estimates

#### **1GB RAM Server** (Budget)
- ✅ Up to **500 daily visitors**
- ✅ Up to **5,000 page views/day**
- ⚠️ Struggles with traffic spikes

#### **2GB RAM Server** (Your likely setup)
- ✅ Up to **1,500 daily visitors**
- ✅ Up to **15,000 page views/day**
- ✅ Handles moderate traffic spikes
- **This is probably sufficient for now**

#### **4GB RAM Server** (Upgrade option)
- ✅ Up to **5,000 daily visitors**
- ✅ Up to **50,000 page views/day**
- ✅ Handles large traffic spikes
- **Upgrade to this if you go viral**

---

## 🚀 When to Upgrade?

### Signs You Need More RAM
- Memory usage consistently > 80%
- Site becomes slow during peak hours
- Nginx/PHP-FPM crashes
- Server starts swapping (very slow)

### Signs You Need More CPU
- Load average consistently > number of cores
- Pages take > 3 seconds to load
- Video players buffer frequently
- Admin panel is sluggish

### Signs You Need More Storage
- Disk usage > 80%
- Logs filling up fast
- Running out of space for backups

---

## 💡 Optimization Tips (Before Upgrading)

### 1. **Clean Up Logs**

```bash
# Check log sizes
du -sh /var/log/nginx/*

# Clean old logs (keep last 7 days)
find /var/log/nginx/ -name "*.gz" -mtime +7 -delete
find /var/log/nginx/ -name "*.log.*" -mtime +7 -delete

# Truncate large error logs (if safe)
truncate -s 0 /var/log/nginx/error.log
```

### 2. **Enable Nginx Caching**

Already in your `nginx.conf`, but verify:
```bash
grep -A 5 "proxy_cache" /etc/nginx/nginx.conf
```

### 3. **Optimize PHP-FPM** (if using PHP)

```bash
# Edit PHP-FPM config
nano /etc/php/*/fpm/pool.d/www.conf

# Set these values:
pm = dynamic
pm.max_children = 10      # For 2GB RAM
pm.start_servers = 2
pm.min_spare_servers = 1
pm.max_spare_servers = 3
```

### 4. **Monitor and Kill Zombie Processes**

```bash
# Find zombie processes
ps aux | grep defunct

# Kill if needed (be careful!)
kill -9 PID
```

---

## 📊 Recommended Monitoring Schedule

### Daily (Automated)
- ✅ Already set up: Daily stats backup
- ✅ Consider adding: Daily resource check

### Weekly (Manual)
- Run `check-server-resources.sh`
- Review Nginx error logs
- Check disk space

### Monthly (Manual)
- Full server audit
- Review traffic trends
- Plan for upgrades if needed

---

## 🔔 Set Up Automated Alerts (Optional)

### Create a monitoring script:

```bash
nano /root/monitor-resources.sh
```

```bash
#!/bin/bash
MEMORY_THRESHOLD=80
DISK_THRESHOLD=75

MEM_USAGE=$(free | awk '/Mem/{printf("%.0f"), $3/$2*100}')
DISK_USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')

if [ $MEM_USAGE -gt $MEMORY_THRESHOLD ]; then
    echo "⚠️ WARNING: Memory usage at ${MEM_USAGE}%" | mail -s "MonsterMunchers Memory Alert" your@email.com
fi

if [ $DISK_USAGE -gt $DISK_THRESHOLD ]; then
    echo "⚠️ WARNING: Disk usage at ${DISK_USAGE}%" | mail -s "MonsterMunchers Disk Alert" your@email.com
fi
```

### Add to cron:
```bash
crontab -e

# Add this line (checks every 6 hours)
0 */6 * * * /root/monitor-resources.sh
```

---

## 🆘 Emergency: Server Overloaded

If your server is currently struggling:

### 1. **Restart Nginx**
```bash
systemctl restart nginx
```

### 2. **Clear Caches**
```bash
rm -rf /var/cache/nginx/*
```

### 3. **Temporarily Limit Connections**
```bash
nano /etc/nginx/nginx.conf

# Add in http block:
limit_req_zone $binary_remote_addr zone=one:10m rate=10r/s;

# Add in server block:
limit_req zone=one burst=20;
```

### 4. **Reboot Server** (Last Resort)
```bash
reboot
```

---

## 📞 Check Current Server Specs

```bash
# CPU info
lscpu | grep -E 'Model name|CPU\(s\):'

# RAM info
free -h | grep Mem

# Disk info
df -h /

# OS info
cat /etc/os-release | grep PRETTY_NAME
```

---

## 💰 Upgrade Cost Estimates

| Specs | Monthly Cost | Capacity | When to Choose |
|-------|--------------|----------|----------------|
| 1GB RAM, 1 CPU | £5-8 | 500 visitors/day | Just starting |
| 2GB RAM, 1-2 CPU | £10-15 | 1,500 visitors/day | **Current (good!)** |
| 4GB RAM, 2 CPU | £15-25 | 5,000 visitors/day | Growing fast |
| 8GB RAM, 4 CPU | £30-50 | 15,000 visitors/day | Viral success |

---

## ✅ Action Items

1. **Right Now:**
   - Run `check-server-resources.sh` on your VPS
   - Share the output here so I can analyze it

2. **This Week:**
   - Set up weekly resource checks
   - Clean up old logs if disk > 60%

3. **This Month:**
   - Review traffic trends from admin panel
   - Decide if upgrade is needed

---

**Ready to check?** Just copy the script to your server and run it! 🚀













