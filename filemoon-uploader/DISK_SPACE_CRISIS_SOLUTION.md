# 🚨 Disk Space Crisis - What Happened & How to Fix

## 📊 What Happened

After running for 10 hours with 100 movies in the queue:
- ✅ A few movies successfully uploaded
- ❌ Disk filled to 100% (38 GB)
- ❌ Database corrupted (couldn't save due to no space)
- ❌ All progress lost (database had to be reset)

---

## 🔍 Root Cause Analysis

### The Death Spiral

```
1. Bulk added ~100 movies
2. System downloaded 4 movies simultaneously (4 × 4 GB = 16 GB)
3. Disk filled to 100%
4. Uploads FAILED (can't write database)
5. Auto-delete DIDN'T RUN (only runs after successful upload)
6. Files stayed on disk → Disk remained full
7. Database writes failed → Database corrupted
8. PM2 crashed/restarted 77 times
9. Everything lost
```

### Critical Design Flaw

**Auto-delete only triggers AFTER successful upload.**  
If upload fails → Files never delete → Disk stays full → System broken forever.

---

## 📏 Disk Space Math

| Component | Space Used |
|-----------|------------|
| 4 movies downloading (avg 4 GB each) | 16 GB |
| System (Ubuntu, Docker, Nginx) | 10 GB |
| Database + Logs | 2 GB |
| **MINIMUM REQUIRED** | **28 GB** |
| **YOUR TOTAL DISK** | **38 GB** |
| **SAFE BUFFER** | **Only 10 GB!** ❌ |

**Risk**: One large movie (Interstellar IMAX = 15 GB) breaks everything!

---

## ✅ SOLUTIONS

### Option 1: Upgrade VPS Disk Space (RECOMMENDED)

**Current**: 38 GB  
**Recommended**: 100-200 GB  
**Cost**: Usually $3-5/month extra  
**Benefit**: Can safely process 100+ movies

**Steps**:
1. Contact your VPS provider (Hetzner/DigitalOcean/etc.)
2. Request disk upgrade to 100 GB or 200 GB
3. Restart the service
4. **You're done!** No config changes needed.

---

### Option 2: Reduce Concurrent Downloads (TEMPORARY FIX)

**Current**: `MAX_CONCURRENT_DOWNLOADS=4` (16 GB used)  
**New**: `MAX_CONCURRENT_DOWNLOADS=1` (4 GB used)

**Trade-off**: Much slower, but safer for small disks.

#### How to Apply:

```bash
# SSH into server
ssh root@91.98.78.170

# Edit .env file
nano /root/filemoon-uploader/.env

# Change this line:
MAX_CONCURRENT_DOWNLOADS=4
# To:
MAX_CONCURRENT_DOWNLOADS=1

# Save (Ctrl+X, Y, Enter)

# Restart service
pm2 restart filemoon-uploader
```

#### Speed Impact:

| Setting | Speed | Safety (38 GB disk) |
|---------|-------|---------------------|
| `MAX_CONCURRENT_DOWNLOADS=4` | ⚡ Fast | ❌ Breaks often |
| `MAX_CONCURRENT_DOWNLOADS=2` | 🐢 Medium | ⚠️ Sometimes breaks |
| `MAX_CONCURRENT_DOWNLOADS=1` | 🐌 Slow | ✅ Usually safe |

---

### Option 3: Implement Disk Space Monitoring (ADVANCED)

Add automatic cleanup when disk reaches 80% full:

```bash
# Add to /root/filemoon-uploader/.env
LOW_DISK_THRESHOLD_GB=10
```

This would require code changes to implement.

---

## 🎯 My Recommendation

### For Your Budget

Since you're a student with limited budget:

1. **Short-term** (Today):
   - Change `MAX_CONCURRENT_DOWNLOADS=1`
   - This lets you continue with current disk

2. **Long-term** (Next week):
   - Save up $5/month
   - Upgrade disk to 100 GB
   - Change back to `MAX_CONCURRENT_DOWNLOADS=4`
   - Process movies 4x faster

### Why 38 GB Isn't Enough

```
100 movies × 3.5 GB average = 350 GB total content
With 38 GB disk → Can only hold ~10 movies at once
With auto-delete → Still need buffer space for processing
```

**38 GB is only enough for ~8-10 movies total in the entire system at once.**

---

## 📝 Current System State (After Cleanup)

| Metric | Value |
|--------|-------|
| Disk Space Free | 24 GB ✅ |
| Total Videos | 0 (started fresh) |
| Service Status | Running ✅ |
| Database | Clean ✅ |
| Logs | Reset ✅ |

---

## 🔄 What to Do Now

### Immediate Steps:

1. **Decide on solution**:
   - Upgrade disk? → Do it now before adding more movies
   - Keep 38 GB? → Change to `MAX_CONCURRENT_DOWNLOADS=1`

2. **Re-add your movies**:
   - Start with **10-20 movies** (not 100!)
   - Let them complete
   - Then add 10-20 more
   - Repeat

3. **Monitor disk space**:
   ```bash
   # Check every few hours:
   ssh root@91.98.78.170 "df -h /"
   ```

### Prevent Future Issues:

**Rule of thumb**: With 38 GB disk, **never queue more than 10 movies at once**.

```
10 movies × 4 GB each = 40 GB needed
Your disk = 38 GB
❌ This will ALWAYS fail!
```

**Safe approach**:
- Queue 5 movies
- Wait for completion
- Queue 5 more
- Repeat

---

## 💡 Pro Tips

1. **Check file sizes before bulk adding**:
   - Average movie: 2-4 GB ✅
   - Large movie: 5-10 GB ⚠️
   - IMAX/4K movie: 10-20 GB ❌

2. **Avoid these during bulk adds**:
   - Lord of the Rings Extended (12+ GB each)
   - Interstellar IMAX (15 GB)
   - Any 4K movies (20+ GB)

3. **Monitor with this command**:
   ```bash
   # See disk space + active downloads:
   ssh root@91.98.78.170 "df -h / && du -sh /root/filemoon-uploader/server/torrents"
   ```

---

## ❓ FAQ

**Q: Can I recover the lost movies?**  
A: No, the database was fully corrupted. You'll need to re-add them.

**Q: Why didn't auto-delete work?**  
A: Auto-delete only runs AFTER successful upload. When uploads failed (disk full), nothing got deleted.

**Q: How much disk space do I really need?**  
A: For 100+ movie library: **100 GB minimum**, **200 GB recommended**.

**Q: Can I just delete files manually when disk fills?**  
A: Yes, but it's risky. The system might crash before you notice.

**Q: What if I can't afford disk upgrade?**  
A: Use `MAX_CONCURRENT_DOWNLOADS=1` and queue max 5 movies at a time.

---

## 🎬 Example: Safe Workflow for 38 GB Disk

```bash
# Week 1: Add 5 movies
curl -X POST http://91.98.78.170:3001/api/queue/bulk \
  -H "X-API-Key: monstermunchers_secret_2025" \
  -H "Content-Type: application/json" \
  -d '[
    {"title": "The Matrix", "tmdb_id": 603},
    {"title": "Inception", "tmdb_id": 27205},
    {"title": "The Dark Knight", "tmdb_id": 155},
    {"title": "Pulp Fiction", "tmdb_id": 680},
    {"title": "Forrest Gump", "tmdb_id": 13}
  ]'

# Wait 6-12 hours for completion

# Week 2: Add 5 more
# Repeat...
```

**This way, you'll never fill the disk!**

---

## Summary

| Issue | Solution |
|-------|----------|
| Disk too small (38 GB) | Upgrade to 100 GB ($5/month) |
| Can't afford upgrade | `MAX_CONCURRENT_DOWNLOADS=1` |
| Queue too large (100 movies) | Queue max 5-10 at a time |
| Want faster processing | Upgrade disk + use `MAX_CONCURRENT_DOWNLOADS=4` |

**Bottom line**: 38 GB is not enough for bulk movie processing. Either upgrade disk or process in small batches.



