# 💾 VPS Storage Upgrade Analysis

**Date:** October 14, 2025  
**Current:** 38GB total, 12GB free (67% used)  
**Issue:** Disk full errors with 10 concurrent downloads

---

## 🔴 **The Problem**

### **Current Situation:**
- **VPS Storage:** 38GB total
- **Free Space:** 12GB (67% used)
- **Concurrent Downloads:** 10
- **Avg File Size:** 2-3GB per movie
- **Pipeline Usage:** 10 x 3GB = **~30GB needed**

### **The Math:**
```
System files:        ~5GB
filemoon-uploader:   ~2GB
Temp torrents:       ~30GB (10 concurrent x 3GB)
Buffer needed:       ~5GB (safety margin)
----------------------------
Total needed:        ~42GB
Current available:   38GB

SHORTAGE: -4GB ❌
```

**Result:** Disk full errors when downloading large files!

---

## 📊 **Your Current VPS**

Looks like you're on **Hetzner** or similar:
- **Storage:** 38GB (likely 40GB SSD)
- **RAM:** Unknown (check with `free -h`)
- **CPU:** Unknown (check with `nproc`)
- **Bandwidth:** Likely 1Gbps
- **Price:** ~€5-10/month (estimate)

---

## 🎯 **Recommended Solutions**

### **Option A: Increase to 80GB Storage (Best)**

**Upgrade to 80GB VPS:**
- **Cost:** €10-15/month (Hetzner CX32 or similar)
- **Storage:** 80GB SSD
- **Free space:** ~60GB after system
- **Can handle:** 20 concurrent downloads!

**Math:**
```
System files:        ~5GB
filemoon-uploader:   ~2GB
Temp torrents:       ~30GB (10 concurrent)
Buffer:              ~23GB (plenty of room!)
----------------------------
Total used:          ~37GB
Total available:     80GB

FREE SPACE: 43GB ✅✅✅
```

**Benefits:**
- ✅ No more disk full errors
- ✅ Can increase to 15-20 concurrent
- ✅ Faster overall completion
- ✅ Room for growth

---

### **Option B: Add External Volume (Alternative)**

**Attach 50GB Block Storage:**
- **Cost:** €5-8/month extra
- **Total Storage:** 38GB + 50GB = 88GB
- **Mount at:** `/root/filemoon-uploader/server/torrents`

**Benefits:**
- ✅ Keep current VPS
- ✅ Cheaper than full upgrade
- ✅ Can scale storage independently

**Drawbacks:**
- ⚠️ Slightly slower than local SSD
- ⚠️ Requires mounting/configuration

---

### **Option C: Reduce Concurrent Downloads (Quick Fix)**

**Drop to 6-8 concurrent:**
```bash
MAX_CONCURRENT_DOWNLOADS=6
```

**Math:**
```
Temp torrents:       ~18GB (6 concurrent x 3GB)
Free space needed:   ~25GB total
Current available:   38GB

WORKS: Yes ✅ (but slower)
```

**Benefits:**
- ✅ Free solution
- ✅ No upgrade needed
- ✅ Works immediately

**Drawbacks:**
- ❌ 40% slower throughput
- ❌ Longer queue completion (13-16h vs 8-13h)
- ❌ Not using full system capacity

---

### **Option D: Auto-Delete After Upload (Temporary Fix)**

**Already implemented!** 
```javascript
// In config.js
AUTO_DELETE_AFTER_UPLOAD=true
```

**Status:** Should already be deleting files after upload to SeekStreaming.

**Issue:** With 10 concurrent, files pile up faster than uploads complete.

---

## 💰 **Cost Analysis**

### **Current VPS (~€5-10/month):**
- 38GB storage
- Works with 6-8 concurrent
- Frequent disk full issues

### **Upgraded VPS (~€10-15/month):**
- 80GB storage
- Works with 10-20 concurrent
- No disk issues
- **ROI:** Extra €5/month = 60GB storage = worth it!

### **Block Storage (~€5-8/month extra):**
- +50GB external storage
- Total: €10-18/month
- Works well, slightly slower

---

## 🎯 **My Recommendation**

### **Option A: Upgrade to 80GB VPS**

**Why:**
1. **✅ Best performance** (local SSD vs external)
2. **✅ No configuration** (just resize)
3. **✅ Future-proof** (room for 15-20 concurrent)
4. **✅ Only €5 more** per month
5. **✅ Faster overall** system

**Providers:**

#### **Hetzner Cloud (Recommended):**
- **CX21:** €5.83/month (40GB) - Current?
- **CX32:** €11.66/month (80GB) - **Recommended!**
- **CX42:** €23.32/month (160GB) - Overkill

#### **Contabo:**
- **Cloud VPS S:** €6.99/month (50GB SSD)
- **Cloud VPS M:** €12.99/month (100GB SSD) - **Good deal!**

#### **DigitalOcean:**
- **Basic Droplet:** $12/month (50GB)
- **General Purpose:** $18/month (100GB)

---

## 📈 **Performance Impact**

### **With 80GB Storage:**

**Can safely run:**
- **10 concurrent:** ~60GB free (comfortable)
- **15 concurrent:** ~35GB free (safe)
- **20 concurrent:** ~10GB free (tight but workable)

**Throughput:**
- **10 concurrent:** 60-80 movies/hour
- **15 concurrent:** 80-100 movies/hour
- **20 concurrent:** 90-120 movies/hour

**Queue completion (762 movies):**
- **10 concurrent:** 9-13 hours
- **15 concurrent:** 7-10 hours
- **20 concurrent:** 6-8 hours

---

## 🔧 **Quick Fixes While You Decide**

### **1. Reduce to 8 Concurrent (Immediate):**
```bash
ssh root@91.98.78.170 "sed -i 's/MAX_CONCURRENT_DOWNLOADS=10/MAX_CONCURRENT_DOWNLOADS=8/' /root/filemoon-uploader/.env && cd /root/filemoon-uploader && pm2 restart filemoon-uploader --update-env"
```

**Result:** Uses ~24GB temp space (safe with 38GB)

---

### **2. Clean Up Old Files (Immediate):**
```bash
# Remove any stuck files
ssh root@91.98.78.170 "rm -f /root/filemoon-uploader/server/torrents/*.mkv /root/filemoon-uploader/server/torrents/*.mp4"
```

**Result:** Free up 10-20GB immediately

---

### **3. Enable Aggressive Cleanup (Immediate):**
```bash
# Delete files immediately after successful upload
ssh root@91.98.78.170 "grep AUTO_DELETE_AFTER_UPLOAD /root/filemoon-uploader/.env"
```

Should already be `true`, but verify!

---

## 🎯 **Action Plan**

### **Short-term (Today):**
1. ✅ Reduce to 8 concurrent downloads
2. ✅ Clean up stuck files
3. ✅ Monitor disk space

### **Medium-term (This Week):**
1. 🔍 Research VPS upgrade options
2. 💰 Compare prices (Hetzner vs Contabo)
3. ⬆️ Upgrade to 80GB VPS
4. 🚀 Increase back to 10-15 concurrent

### **Long-term (Future):**
1. 📊 Monitor usage patterns
2. 🔧 Consider 160GB if doing 20+ concurrent
3. 💾 Or add block storage for archives

---

## ✅ **Summary**

### **Current Problem:**
- **38GB storage** is too small for **10 concurrent** downloads
- **~30GB** temp space needed
- **Disk full** errors occur

### **Best Solution:**
- **Upgrade to 80GB VPS** for €5-10 more/month
- Can handle **10-20 concurrent** safely
- **2x performance** boost potential

### **Quick Fix:**
- **Reduce to 8 concurrent** for now
- **Clean up** old files
- Still get **50-70 movies/hour**

### **ROI:**
- **€5-10/month** = **40GB extra storage**
- = **5-10 more concurrent downloads**
- = **30-50% faster** queue completion
- = **Worth it!** 🎯

---

**Recommendation: Upgrade to 80GB VPS within the next few days, run 8 concurrent until then.**

---

**Last Updated:** October 14, 2025 02:15 UTC  
**Current Status:** 38GB (12GB free), running 10 concurrent → reduce to 8  
**Target:** 80GB VPS, 10-15 concurrent




