# 🚀 Jackett Indexer Optimization Guide

## ⚠️ **Problem Identified**

Your Jackett search is **SLOW** because:

### Movie Search Performance:
- ✅ Found **457 results**
- ❌ **238 FAILED** (52% failure rate!)
- ⏱️ **18.31 seconds** (Should be < 10s)
- 🐌 **Average per indexer:** ~0.5-1s

### Common Errors:
- **502 Bad Gateway** - Indexer is down/dead
- **404 Not Found** - Torrent links dead
- **Timeout** - Indexer too slow (>10s)
- **Unsupported protocol** - Can't fetch magnet links

---

## 💡 **Recommendations**

### 1. **Keep Only Fast & Reliable Indexers**

**Recommended (Fast & Reliable):**
- ✅ **EZTV** (TV shows, very fast)
- ✅ **1337x** (movies + TV, reliable)
- ✅ **The Pirate Bay** (large selection, stable)
- ✅ **RARBG clones** (TheRARBG, etc.)
- ✅ **TorrentGalaxy** (good quality, fast)
- ✅ **YTS** (movies only, very fast)
- ✅ **ETTV** (TV shows)

**Avoid (Dead/Slow):**
- ❌ Indexers with consistent 502 errors
- ❌ Indexers timing out (>10s)
- ❌ Private trackers requiring login
- ❌ Regional/language-specific indexers you don't need

### 2. **Optimal Number of Indexers**

**Target:** 5-10 indexers maximum
- More indexers ≠ better results
- **Quality over quantity**
- Fewer, faster indexers = better user experience

### 3. **How to Disable Slow Indexers**

1. Go to Jackett: https://spiedz.moon.usbx.me/jackett
2. Click on each indexer
3. Click **"Delete"** or **"Disable"** for:
   - Indexers showing errors in recent searches
   - Indexers you don't recognize
   - Duplicate indexers (keep only the best one)
4. Test search speed again

---

## 📊 **Expected Performance After Optimization**

### Before (Now):
- **~20 seconds** per search
- **238/457 failures** (52%)
- Too many dead indexers

### After (Optimized):
- **<10 seconds** per search
- **<10% failures**
- Only fast, reliable indexers

---

## ⚡ **Quick Test Command**

After disabling indexers, test the speed:

```bash
cd /root/filemoon-uploader
node test-jackett-speed.js
```

Should show:
```
✅ Found X results in 8.5s
   ✅ Good speed
```

---

## 🎯 **Current Impact on Your System**

**Every time a video is queued:**
1. Jackett search takes **18+ seconds**
2. Filters out bad results
3. Selects best torrent
4. Adds to seedbox

**With optimization:**
1. Jackett search takes **<10 seconds** ✨
2. **Faster queue processing**
3. **Videos start downloading sooner**

---

## 📝 **Recommended Action**

1. ✅ Go to Jackett web UI
2. ✅ Keep only 5-7 best indexers
3. ✅ Test search speed
4. ✅ Enjoy 2x faster searches!

**This will significantly speed up your entire download pipeline! 🚀**






