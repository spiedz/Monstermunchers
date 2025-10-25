# 🚀 Restart Instructions After Upgrade

**Date:** October 14, 2025  
**Upgrade:** CX22 (40GB) → CPX31 (160GB)

---

## ✅ **Pre-Shutdown Status**

- ✅ **PM2 saved** (configuration preserved)
- ✅ **filemoon-uploader stopped** (gracefully)
- ✅ **Database safe** (SQLite file intact)
- ✅ **Ready for rescale**

---

## 🔧 **After Rescale - Step-by-Step**

### **1. Power On Server**
In Hetzner console, click **"On"** button

### **2. Wait for Boot**
Wait ~30-60 seconds for server to fully boot

### **3. Verify Upgrade**
```bash
ssh root@91.98.78.170 "df -h / && free -h && nproc"
```

**Expected output:**
```
Filesystem      Size  Used Avail Use% Mounted on
/dev/sda1       157G   24G  133G  16% /

              total        used        free
Mem:           7.8G        500M        7.3G

4
```

**Verify:**
- ✅ Storage: ~157GB total (was 38GB)
- ✅ RAM: ~7.8GB (was 4GB)
- ✅ CPU: 4 cores (was 2)

---

### **4. Start filemoon-uploader**
```bash
ssh root@91.98.78.170 "cd /root/filemoon-uploader && pm2 restart filemoon-uploader"
```

**Expected output:**
```
[PM2] [filemoon-uploader](0) ✓
```

---

### **5. Set Concurrent Downloads to 12**
Start with 12 concurrent (safe), increase to 15 after monitoring:

```bash
ssh root@91.98.78.170 "sed -i 's/MAX_CONCURRENT_DOWNLOADS=8/MAX_CONCURRENT_DOWNLOADS=12/' /root/filemoon-uploader/.env && cd /root/filemoon-uploader && pm2 restart filemoon-uploader --update-env"
```

**After 6-12 hours, if stable (disk < 60%, CPU < 70%), increase to 15:**
```bash
ssh root@91.98.78.170 "sed -i 's/MAX_CONCURRENT_DOWNLOADS=12/MAX_CONCURRENT_DOWNLOADS=15/' /root/filemoon-uploader/.env && cd /root/filemoon-uploader && pm2 restart filemoon-uploader --update-env"
```

---

### **6. Verify System is Running**
```bash
ssh root@91.98.78.170 "pm2 status && curl -s -H 'X-API-Key: monstermunchers_secret_2025' http://localhost:3001/api/stats"
```

**Expected output:**
```
┌────┬──────────────────────┬─────────────┬─────────┬─────────┬──────────┬────────┬──────┬───────────┐
│ id │ name                 │ mode        │ pid     │ status  │ ...
├────┼──────────────────────┼─────────────┼─────────┼─────────┼──────────┼────────┼──────┼───────────┤
│ 0  │ filemoon-uploader    │ fork        │ 12345   │ online  │ ...
└────┴──────────────────────┴─────────────┴─────────┴─────────┴──────────┴────────┴──────┴───────────┘

{"total":1131,"queued":758,"downloading":12,"uploading":2,"completed":356,"failed":0,...}
```

**Verify:**
- ✅ Status: **online**
- ✅ Downloading: **12** (up from 8!)
- ✅ No disk space errors

---

### **7. Monitor Logs**
```bash
pb
```

**Check for:**
- ✅ "Processing" messages
- ✅ "Using rsync" messages
- ✅ No "No space left" errors
- ✅ Healthy download/upload activity

---

### **8. Check Disk Space (Should be Comfortable)**
```bash
ssh root@91.98.78.170 "df -h / && du -sh /root/filemoon-uploader/server/torrents"
```

**Expected:**
```
Filesystem      Size  Used Avail Use% Mounted on
/dev/sda1       157G   70G   87G  45% /

45G	/root/filemoon-uploader/server/torrents
```

**With 15 concurrent:**
- Temp torrents: ~45GB
- Free space: ~87GB (plenty!)
- No issues! ✅

---

## 🎯 **Expected Performance After Upgrade**

### **Before (CX22, 8 concurrent):**
- Throughput: 50-70 movies/hour
- Disk: Frequently full
- Queue (758): 11-15 hours

### **After (CPX31, 15 concurrent):**
- Throughput: **100-150 movies/hour** 🚀
- Disk: Comfortable (45% used)
- Queue (758): **5-8 hours** ⚡

**Improvement: 2-3x faster!**

---

## 🐛 **Troubleshooting**

### **If PM2 doesn't start:**
```bash
ssh root@91.98.78.170 "cd /root/filemoon-uploader && pm2 start src/index.js --name filemoon-uploader"
```

### **If database errors:**
```bash
ssh root@91.98.78.170 "cd /root/filemoon-uploader && ls -lh data/videos.db"
```
Database should be intact (~5-10MB)

### **If downloads don't start:**
```bash
# Check config
ssh root@91.98.78.170 "grep MAX_CONCURRENT /root/filemoon-uploader/.env"

# Should show: MAX_CONCURRENT_DOWNLOADS=15
```

### **If qBittorrent issues:**
```bash
# Test qBittorrent connection
ssh root@91.98.78.170 "curl -s -X POST 'https://spiedz.moon.usbx.me/qbittorrent/api/v2/auth/login' --data 'username=spiedz&password=Mike0989__'"
```

---

## 📊 **Health Check Commands**

### **Quick Status:**
```bash
ssh root@91.98.78.170 "pm2 status && df -h / | grep sda1"
```

### **Detailed Stats:**
```bash
ssh root@91.98.78.170 "curl -s -H 'X-API-Key: monstermunchers_secret_2025' http://localhost:3001/api/stats | python3 -m json.tool"
```

### **Live Logs:**
```bash
ssh root@91.98.78.170 "pm2 logs filemoon-uploader"
```

---

## ✅ **Post-Upgrade Checklist**

- [ ] Server powered on
- [ ] Disk space verified (157GB)
- [ ] RAM verified (8GB)
- [ ] CPU verified (4 cores)
- [ ] PM2 running (online status)
- [ ] Concurrent set to 15
- [ ] Downloads active (15 concurrent)
- [ ] No disk space errors
- [ ] Logs healthy
- [ ] Queue processing

---

## 🎉 **Success Criteria**

After restart, you should see:
- ✅ **15 concurrent downloads** running
- ✅ **~45GB** temp space used (comfortable)
- ✅ **~87GB free** space remaining
- ✅ **100-150 movies/hour** throughput
- ✅ **No disk full errors**
- ✅ **Logs showing progress**

---

## 📞 **If You Need Help**

If anything doesn't work after restart:

1. **Check PM2 logs:**
   ```bash
   ssh root@91.98.78.170 "pm2 logs filemoon-uploader --err --lines 100"
   ```

2. **Check disk space:**
   ```bash
   ssh root@91.98.78.170 "df -h"
   ```

3. **Restart everything:**
   ```bash
   ssh root@91.98.78.170 "cd /root/filemoon-uploader && pm2 restart filemoon-uploader"
   ```

---

## 🚀 **Summary**

**Current state:**
- ✅ Everything safely stopped
- ✅ PM2 config saved
- ✅ Ready for rescale

**After rescale:**
1. Power on
2. SSH in and verify upgrade
3. Start PM2
4. Increase to 15 concurrent
5. Monitor logs
6. Enjoy 2-3x faster processing! 🎉

---

**Last Updated:** October 14, 2025 02:30 UTC  
**Ready for:** CX22 → CPX31 upgrade  
**Expected downtime:** ~5-10 minutes

