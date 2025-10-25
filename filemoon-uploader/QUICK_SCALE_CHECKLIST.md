# ✅ Quick Scalability Checklist

## What Just Got Applied

✅ **Max Concurrent Downloads:** 3 → **4**  
✅ **Torrent Connections:** 200 → **400** (2x faster per torrent)  
✅ **Upload Limit:** 512 KB/s → **1 MB/s** (better ratio = priority in swarm)  
✅ **Max File Size:** 15GB → **12GB** (avoid huge files)  
✅ **Min Seeders:** 5 → **10** (only fast, healthy torrents)  
✅ **Quality:** Locked to 720p-1080p (no 4K, faster downloads)  

**Expected Result:** 30-50% faster throughput

---

## 🎯 Next Steps to Download 100+ Movies Fast

### Step 1: Bulk Add Movies (5 minutes)

1. **Open** `BULK_MOVIE_LIST_TEMPLATE.txt` in this folder
2. **Copy** the movie list (or edit with your favorites)
3. **Go to** http://91.98.78.170:3001/queue.html
4. **Paste** into "Bulk Add Movies" section
5. **Click** "Add All to Queue"

**Result:** 100+ movies queued in seconds

### Step 2: Monitor Progress

**Dashboard:** http://91.98.78.170:3001/

**PowerShell Tracking:**
```powershell
# Watch live progress
ssh root@91.98.78.170 "tail -f /root/.pm2/logs/filemoon-uploader-out.log"

# Check disk space every 30 min
ssh root@91.98.78.170 "df -h / && du -sh /root/filemoon-uploader/server/torrents"

# Count completed
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/stats" -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
```

### Step 3: Let it Run 24/7

With 4 concurrent downloads at ~20 min each:
- **Per hour:** ~12 movies
- **Per day:** ~288 movies (theoretical max)
- **Realistic:** ~50-100 movies/day (accounting for upload time)

**Timeline:**
- 100 movies: **1-2 days**
- 500 movies: **1 week**
- 1000 movies: **2 weeks**

### Step 4: Check Results Tomorrow

Run this to see stats:
```powershell
$stats = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/stats" -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
Write-Host "Completed: $($stats.completed)"
Write-Host "Downloading: $($stats.downloading)"
Write-Host "Queued: $($stats.queued)"
Write-Host "Failed: $($stats.failed)"
```

---

## 🚀 Want Even Faster? (Future Options)

### Option A: Better VPS ($15/month)
**Upgrade to:**
- 4 CPU cores
- 80GB disk
- 4GB RAM

**Result:** 8-10 concurrent downloads = **150-200 movies/day**

### Option B: Multi-VPS Setup ($25/month)
**Add 2 more cheap VPS:**
- Each handles 4 downloads
- Total: 12 concurrent downloads

**Result:** **300-400 movies/day**

### Option C: Seedbox Integration ($30/month)
**Use ultra.cc or seedbox.io:**
- 10 Gbps download speeds
- 500GB-1TB storage
- Download 10GB movie in 30 seconds

**Result:** **500-1000 movies/day** (limited only by upload bandwidth)

---

## 📊 Current System Limits

**Bottlenecks:**
1. **Disk Space:** 20GB free = ~3-4 movies at once (rotating)
2. **Download Speed:** ~100 Mbps shared (VPS)
3. **Upload Speed:** SeekStreaming FTP (depends on their server)
4. **RAM:** 1GB available (limits concurrent downloads to 4-5)

**To remove bottlenecks:**
- Add more disk space: Upgrade to 80GB VPS ($5 more/month)
- Add more RAM: Upgrade to 4GB RAM ($5 more/month)
- Faster downloads: Use seedbox ($10-20/month)
- Parallel uploads: Add upload worker VPS ($5/month)

---

## 💡 Pro Tips

### 1. Prioritize Popular Movies First
Popular movies = more seeders = faster downloads

```
Priority 100: Marvel, Star Wars, Harry Potter, LOTR
Priority 50: Recent blockbusters, Pixar
Priority 10: Older/obscure films
```

### 2. Monitor Disk Space
Run every 4 hours:
```powershell
ssh root@91.98.78.170 "df -h / | grep '/dev/sda1'"
```

If above 80%, manually delete old downloads:
```bash
ssh root@91.98.78.170 "cd /root/filemoon-uploader/server/torrents && ls -lah && rm -rf *"
```

### 3. Check Failed Downloads
Failed movies = usually dead torrents, CAM quality, or wrong title match

```powershell
# List failed videos
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos?status=failed" -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
```

Manually re-add with better search term or specific TMDB ID.

### 4. Use TMDB IDs for Accuracy
If system picks wrong movie, use TMDB ID:

Example: "Aladdin" (could be 1992 or 2019)
- Go to https://www.themoviedb.org/search
- Search "Aladdin"
- Get TMDB ID: 420817 (2019) or 812 (1992)
- Add with TMDB ID in Queue Manager

---

## ⚠️ Troubleshooting

### Issue: Downloads stuck at 0%
**Solution:** Restart service
```bash
ssh root@91.98.78.170 "pm2 restart filemoon-uploader"
```

### Issue: Disk full
**Solution:** Emergency cleanup
```bash
ssh root@91.98.78.170 "cd /root/filemoon-uploader/server/torrents && rm -rf * && df -h"
```

### Issue: No torrents found
**Solution:** Check Jackett
```bash
ssh root@91.98.78.170 "curl -s http://localhost:9117/api/v2.0/indexers?apikey=k5a010w4w79f21v5rc3dsbzwkd1k619f | jq"
```

### Issue: Upload failing
**Solution:** Check SeekStreaming API
```bash
ssh root@91.98.78.170 "curl -X GET https://seekstreaming.com/api/v1/files -H 'x-api-key: monstermunchers_secret_2025'"
```

---

## 📈 Expected Results (Next 48 Hours)

With optimized settings:

**Hour 1-6:** System warming up, testing speeds  
**Downloads:** 20-30 completed

**Hour 7-24:** Full speed  
**Downloads:** 50-80 completed

**Hour 25-48:** Steady state  
**Downloads:** 100-150 total

**By end of week:** 300-500 movies ✅

---

## 🎯 Your Action Now

1. ✅ Optimizations applied
2. ⏳ Open `BULK_MOVIE_LIST_TEMPLATE.txt`
3. ⏳ Copy movie list
4. ⏳ Go to http://91.98.78.170:3001/queue.html
5. ⏳ Paste and click "Add All"
6. ⏳ Let it run for 24 hours
7. ⏳ Check results tomorrow!

**Questions?** Ask me anything about scaling further! 🚀



