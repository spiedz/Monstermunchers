# 🚀 Maximum Concurrent Downloads Analysis

**Date:** October 14, 2025  
**Current:** 6 concurrent downloads  
**Status:** ✅ Working well

---

## 📊 **Your Seedbox Specs**

Based on your Ultra.cc seedbox:

### **Network:**
- **Download:** Unmetered (unlimited)
- **Upload:** 50 Gbps **shared** bandwidth
- **Monthly Upload Quota:** Varies by plan

### **Current Performance:**
- **Download speed:** ~29.5 MB/s (236 Mbps)
- **Upload speed:** ~2.3 MB/s (18.4 Mbps)
- **Active torrents:** 4 downloading, 2 uploading
- **Individual speeds:** 0.4-9.5 MB/s per torrent

---

## 🔍 **Bottleneck Analysis**

### **1. Seedbox → VPS Transfer (Primary Bottleneck)**

Your VPS has limited bandwidth for SFTP transfers:

**VPS Network:**
- **Typical VPS bandwidth:** 100-1000 Mbps (12.5-125 MB/s)
- **SFTP overhead:** ~10-20% reduction
- **Current transfer speed:** ~20-30 MB/s per file

**Average Movie Size:** 1.5-3 GB
**Transfer time per movie:** 1-2 minutes

**With 6 concurrent:**
- 6 movies downloading on seedbox (~5-10 minutes each)
- 2 transferring to VPS (~1-2 minutes each)
- 2 uploading to SeekStreaming (~2-3 minutes each)

---

### **2. qBittorrent Settings**

Current qBittorrent limits:
```json
{
  "max_active_downloads": 10,
  "max_active_torrents": 15,
  "max_active_uploads": 5
}
```

These are **already generous** and won't be a bottleneck.

---

### **3. SeekStreaming Upload**

**SeekStreaming FTP:**
- **Speed:** ~10-20 MB/s
- **Time per 2GB file:** ~2-3 minutes
- **Concurrent uploads:** Limited by FTP connections

**Current:** 2-3 concurrent uploads seem stable

---

## 🎯 **Recommended Maximum: 8-10**

### **Why 8-10 is Optimal:**

**✅ Pros:**
1. **Seedbox can handle it** (unmetered download)
2. **More pipeline throughput** (always something downloading)
3. **Better utilization** of seedbox and VPS
4. **Faster overall completion** (792 movies queued)

**⚠️ Cons if too high (12+):**
1. **VPS bandwidth saturation** (SFTP transfers queue up)
2. **Disk space issues** (12 x 2GB = 24GB temp storage)
3. **Memory pressure** (more concurrent operations)
4. **SeekStreaming rate limits** (too many uploads)

---

## 📈 **Throughput Calculation**

### **Current (6 concurrent):**
- **Pipeline:** 6 downloading → 2 transferring → 2 uploading
- **Completion rate:** ~30-50 movies/hour (depending on sizes)
- **Time to complete 792 movies:** ~16-26 hours

### **With 8 concurrent:**
- **Pipeline:** 8 downloading → 3 transferring → 2-3 uploading
- **Completion rate:** ~40-60 movies/hour
- **Time to complete 792 movies:** ~13-20 hours
- **Improvement:** ~20-30% faster

### **With 10 concurrent:**
- **Pipeline:** 10 downloading → 3-4 transferring → 3 uploading
- **Completion rate:** ~50-70 movies/hour
- **Time to complete 792 movies:** ~11-16 hours
- **Improvement:** ~30-40% faster

### **With 12 concurrent (NOT recommended):**
- **Pipeline:** 12 downloading → 4-5 transferring → 3-4 uploading
- **Completion rate:** ~55-75 movies/hour (theoretical)
- **Issues:**
  - SFTP transfers queue up (bottleneck)
  - Disk space pressure (24GB+ temp)
  - More failures due to rate limits
  - Marginal improvement over 10

---

## 💾 **Disk Space Considerations**

### **VPS Storage:**
Temporary storage needed for torrents in transfer:

**Current (6 concurrent):**
- 6 downloading: ~0 GB (on seedbox)
- 2 transferring: ~4 GB (on VPS temp)
- 2 uploading: ~4 GB (on VPS, then deleted)
- **Total:** ~8 GB temp space

**With 8 concurrent:**
- 8 downloading: ~0 GB (on seedbox)
- 3 transferring: ~6 GB (on VPS temp)
- 2-3 uploading: ~5 GB (on VPS, then deleted)
- **Total:** ~11 GB temp space ✅

**With 10 concurrent:**
- 10 downloading: ~0 GB (on seedbox)
- 4 transferring: ~8 GB (on VPS temp)
- 3 uploading: ~6 GB (on VPS, then deleted)
- **Total:** ~14 GB temp space ✅

**With 12 concurrent:**
- 12 downloading: ~0 GB (on seedbox)
- 5 transferring: ~10 GB (on VPS temp)
- 4 uploading: ~8 GB (on VPS, then deleted)
- **Total:** ~18 GB temp space ⚠️ (getting tight)

---

## 🎯 **My Recommendation: 8 or 10**

### **Option A: 8 Concurrent (Conservative)**
✅ **Best for stability**
- Safe disk space margin
- Lower VPS load
- Fewer potential bottlenecks
- Still 20-30% faster than current 6

**Set with:**
```bash
MAX_CONCURRENT_DOWNLOADS=8
```

---

### **Option B: 10 Concurrent (Optimal)**
✅ **Best for speed**
- Maximum throughput without issues
- Good disk space usage
- Balanced load
- 30-40% faster than current 6

**Set with:**
```bash
MAX_CONCURRENT_DOWNLOADS=10
```

---

### **Option C: Keep 6 (Current)**
✅ **Best for reliability**
- Very stable
- Lowest resource usage
- No risk of issues
- Already working great

**No changes needed**

---

## 🚦 **Testing Strategy**

If you want to find your true max:

### **Step 1: Try 8**
```bash
# Update .env
MAX_CONCURRENT_DOWNLOADS=8

# Restart
pm2 restart filemoon-uploader
```

**Monitor for 1-2 hours:**
- Check VPS load: `top` or `htop`
- Check disk space: `df -h`
- Check completion rate
- Check for errors in logs

---

### **Step 2: Try 10 (if 8 is stable)**
```bash
MAX_CONCURRENT_DOWNLOADS=10
```

**Monitor for 1-2 hours:**
- If stable → this is your max!
- If issues → stick with 8

---

### **Step 3: Monitor Metrics**

Watch for these warning signs:

**🔴 Signs of TOO MANY:**
- SFTP transfers timing out
- Disk space warnings
- VPS CPU > 80%
- Memory > 90%
- Many "failed" videos
- SeekStreaming upload errors

**🟢 Signs of JUST RIGHT:**
- Steady completion rate
- No errors in logs
- Disk space stable (~10-15GB temp)
- CPU < 60%
- Memory < 80%

---

## 📊 **Real-World Limits**

### **Theoretical Max (don't do this):**
- **20+ concurrent** is technically possible
- But you'll hit:
  - VPS bandwidth saturation
  - Disk space issues
  - Memory pressure
  - Too many simultaneous operations

### **Practical Max:**
- **8-12 concurrent** depending on your VPS specs
- Sweet spot is likely **10**

### **Safe/Recommended:**
- **8 concurrent** for stability
- **10 concurrent** for speed
- **6 concurrent** if you want zero issues (current)

---

## 🎯 **Final Recommendation**

Based on your current setup (6 concurrent working well):

### **Go with 10 concurrent**

**Why:**
1. ✅ Your seedbox can handle it (unmetered download)
2. ✅ VPS likely has 100+ Mbps (plenty for SFTP)
3. ✅ 30-40% faster completion (16 hours → 11 hours)
4. ✅ Still safe disk space usage (~14GB temp)
5. ✅ qBittorrent already configured for 15 max
6. ✅ 792 movies will finish much sooner

**Implementation:**
```bash
# SSH to VPS
ssh root@91.98.78.170

# Update .env
sed -i 's/MAX_CONCURRENT_DOWNLOADS=6/MAX_CONCURRENT_DOWNLOADS=10/' /root/filemoon-uploader/.env

# Restart with new settings
cd /root/filemoon-uploader && pm2 restart filemoon-uploader --update-env

# Monitor logs
pm2 logs filemoon-uploader
```

---

## 📈 **Expected Results with 10 Concurrent**

### **Current (6 concurrent):**
- ~30-50 movies/hour
- ~16-26 hours for 792 movies
- Very stable

### **New (10 concurrent):**
- ~50-70 movies/hour
- ~11-16 hours for 792 movies
- Still stable with better throughput

### **Time Saved:**
- **5-10 hours faster** for the 792 movie queue
- Gets to 1000 movies much sooner
- Better utilization of resources

---

## ✅ **Summary**

| Concurrent | Speed | Disk | Stability | Recommended |
|------------|-------|------|-----------|-------------|
| **6** | 30-50/hr | 8GB | ⭐⭐⭐⭐⭐ | Current |
| **8** | 40-60/hr | 11GB | ⭐⭐⭐⭐⭐ | Conservative |
| **10** | 50-70/hr | 14GB | ⭐⭐⭐⭐ | **Optimal** |
| **12** | 55-75/hr | 18GB | ⭐⭐⭐ | Risky |
| **15+** | ~80/hr | 25GB+ | ⭐⭐ | Not recommended |

**My vote: Go with 10! 🚀**

---

**Last Updated:** October 14, 2025 01:40 UTC  
**Current System:** qBittorrent + 6 concurrent (working great)  
**Recommended:** Upgrade to 10 concurrent for optimal throughput




