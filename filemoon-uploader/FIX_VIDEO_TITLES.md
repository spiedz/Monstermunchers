# 🎬 Fix Video Titles on SeekStreaming

## Problem

Videos uploaded to SeekStreaming are using the **torrent filenames** instead of clean movie titles:
- ❌ `Spider-Man.No.Way.Home.2021.1080p.BluRay.x264.AAC5.1-[YTS.MX].mp4`
- ✅ `Spider-Man: No Way Home`

---

## ✅ Solution Implemented

### 1. **Fixed Future Uploads**

Updated `seekstreamingUploader.js` to automatically rename videos on SeekStreaming after upload using the PATCH API:

```javascript
// * Rename video on SeekStreaming to use clean title
await axios.patch(`${API_BASE_URL}/video/manage/${videoCode}`, {
  name: title
}, {
  headers: {
    'api-token': API_KEY,
    'Content-Type': 'application/json'
  }
});
```

**Result:** All new uploads will have clean titles automatically! ✅

---

### 2. **Fix Existing Videos**

Created `fix-video-titles.js` script to rename existing videos:

**What it does:**
- Fetches all completed videos from your database
- Gets their clean titles (e.g., "Spider-Man: No Way Home")
- Renames them on SeekStreaming using the API
- Shows progress and summary

---

## 🚀 How to Fix

### Step 1: Upload the fixed files

```bash
# From Windows PowerShell
cd C:\Users\marci\Desktop\MonsterMunchers

# Upload fixed uploader
scp filemoon-uploader/src/seekstreamingUploader.js root@91.98.78.170:/root/filemoon-uploader/src/

# Upload fix script
scp filemoon-uploader/fix-video-titles.js root@91.98.78.170:/root/filemoon-uploader/
```

### Step 2: Restart the service

```bash
# On VPS
ssh root@91.98.78.170
cd /root/filemoon-uploader
pm2 restart filemoon-uploader
```

### Step 3: Fix existing videos

```bash
# Still on VPS
node fix-video-titles.js
```

---

## 📝 Example Output

```
🔍 Fetching completed videos from database...

✅ Found 3 completed videos

📹 Processing: Avengers: Endgame
   Video ID: abc123
   ✅ Renamed to: Avengers: Endgame

📹 Processing: Spider-Man: No Way Home
   Video ID: def456
   ✅ Renamed to: Spider-Man: No Way Home

==================================================
✅ Successfully renamed: 3 videos
==================================================

🎉 Done!
```

---

## ⚙️ Technical Details

### API Endpoint Used:
```
PATCH https://seekstreaming.com/api/v1/video/manage/{videoCode}
Body: { "name": "Clean Title" }
Headers: { "api-token": "YOUR_TOKEN" }
```

### Changes Made:

**File: `src/seekstreamingUploader.js`**
- Added rename API call after successful upload
- Uses clean `title` parameter instead of filename
- Non-blocking (won't fail upload if rename fails)

**File: `fix-video-titles.js`** (New)
- Standalone script to fix existing videos
- Reads from local database
- Batch renames with progress reporting

---

## 🎯 Result

**Before:**
```
❌ Avengers.Endgame.2019.1080p.BluRay.DDP5.1.x265.10bit-GalaxyRG265.mkv
❌ Spider-Man.No.Way.Home.2021.1080p.BluRay.x264.AAC5.1-[YTS.MX].mp4
```

**After:**
```
✅ Avengers: Endgame
✅ Spider-Man: No Way Home
✅ The Matrix
```

---

## ⚠️ Important Notes

1. **Future uploads** will automatically use clean titles (no action needed)
2. **Existing videos** need to run `fix-video-titles.js` once
3. The fix script is **safe** and **non-destructive**
4. Rate limiting: 1-second delay between each rename
5. Failed renames are logged but don't stop the script

---

## 📚 Related Files

- `src/seekstreamingUploader.js` - Updated uploader with auto-rename
- `fix-video-titles.js` - Script to fix existing videos
- `src/database.js` - Source of clean titles

---

**Created:** October 11, 2025  
**Status:** ✅ Ready to deploy  
**Impact:** Clean, professional video titles on SeekStreaming


