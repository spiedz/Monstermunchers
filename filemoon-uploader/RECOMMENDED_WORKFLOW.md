# 🎬 Recommended Workflow Guide

## 🎯 Best Way to Use Your System

After testing, here's the **recommended workflow** for adding content:

---

## 📺 **For TV Shows → Use Sonarr**

**Recommended:** Add shows directly in **Sonarr** (http://91.98.78.170:8989)

### **Why Sonarr is Better for TV:**
- ✅ **Filters season packs automatically**
- ✅ **Correct episode matching** (won't download wrong episodes)
- ✅ **Monitor for new episodes** (auto-download as they release)
- ✅ **Better quality selection**
- ✅ **Handles multi-episode torrents properly**
- ✅ **Calendar view** (see what's releasing when)

### **How to Add a Show in Sonarr:**

1. Open Sonarr: http://91.98.78.170:8989
2. Click **Series** → **Add New**
3. Search for your show (e.g., "Breaking Bad")
4. Click on it
5. Select **Monitor**: Choose which seasons/episodes to download
   - **All**: Downloads all episodes
   - **Future**: Only new episodes
   - **First Season**: Just Season 1
   - **Latest Season**: Just the newest season
6. Click **Add Series**
7. Go to the series page → Click **Search All** or search individual episodes
8. **Done!** Sonarr downloads and your system auto-uploads

### **Your System's Role:**
- Monitors Sonarr for completed downloads (every 30 seconds)
- Automatically adds completed episodes to upload queue
- Uploads to SeekStreaming/FileMoon
- **Fully automated** - no manual intervention needed!

---

## 🎬 **For Movies → Use Your Queue Page OR Radarr**

**Option 1: Your Queue Page** (http://91.98.78.170:3001/queue.html)
- Works great for movies
- Bulk add from JSON
- Manual control
- ✅ **Recommended for batch uploads**

**Option 2: Radarr** (http://91.98.78.170:7878)
- Better for ongoing library management
- Quality upgrades
- ✅ **Recommended for long-term collection**

### **When to Use Each:**

**Use Queue Page For:**
- Adding 10-100 movies at once (bulk JSON)
- One-off downloads
- Testing
- Quick additions

**Use Radarr For:**
- Building a permanent movie library
- Automatic quality upgrades
- Better organization
- Radarr features (lists, collections, etc.)

---

## ⚠️ **Known Limitations:**

### **TV Shows via Queue Page:**
The queue page TV show feature has issues:
- ❌ Often gets season packs (all episodes in one torrent)
- ❌ All episodes assigned same hash → only one downloads
- ❌ Sometimes downloads wrong episodes
- ❌ Requires manual episode counting

**Solution:** Use Sonarr instead (works perfectly!)

### **Movies via Queue Page:**
Works well! No major issues.
- ✅ Good torrent selection
- ✅ Bulk add support
- ✅ TMDB integration
- ✅ Retry logic

---

## 🔄 **Automated Workflow (Recommended):**

```
TV SHOWS:
You → Add in Sonarr → Sonarr searches → Downloads to seedbox → 
Monitor detects → Auto-adds to queue → Uploads → Done!

MOVIES:
You → Bulk add in queue page → Searches Jackett → Downloads to seedbox → 
Uploads → Done!
```

---

## 📋 **Quick Reference:**

| Content Type | Add Via | URL | Notes |
|-------------|---------|-----|-------|
| **TV Shows** | Sonarr | http://91.98.78.170:8989 | ✅ Recommended |
| **TV Episodes** | Queue Page | http://91.98.78.170:3001/queue.html | ⚠️ Season pack issues |
| **Movies (Bulk)** | Queue Page | http://91.98.78.170:3001/queue.html | ✅ Works great |
| **Movies (Library)** | Radarr | http://91.98.78.170:7878 | ✅ Recommended |

---

## 🎯 **Examples:**

### **Adding Breaking Bad (Recommended):**
1. Open Sonarr: http://91.98.78.170:8989
2. Add Series → Search "Breaking Bad"
3. Monitor: **All** (downloads all seasons)
4. Click **Add** → Click **Search All**
5. Wait for monitor to auto-upload (check dashboard)

### **Adding 100 Movies (Recommended):**
1. Open Queue Page: http://91.98.78.170:3001/queue.html
2. Use **Bulk Add Movies (JSON)**
3. Paste your JSON array
4. Click **Bulk Add from JSON**
5. Watch them process in dashboard

### **Adding Stranger Things (If Using Sonarr):**
1. Open Sonarr
2. Add Series → "Stranger Things"
3. Monitor: **All** or select specific seasons
4. Search → Downloads → Auto-uploads

---

## 🎉 **Summary:**

**For TV Shows:** Use **Sonarr** (industry-standard, works perfectly)  
**For Movies:** Use **Queue Page** for bulk, **Radarr** for library management  

**All paths lead to the same place:** Your automated upload system! ✨

The integration is working - **Sonarr/Radarr downloads are automatically detected and uploaded!**






