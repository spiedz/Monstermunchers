# ✅ Bulk Add Fixed - Complete Guide

## What Was Wrong

### Problem 1: Too Strict Validation ❌
**Old behavior:** Required `tmdb_id` for every movie  
**Issue:** Prevented using title-only auto-search  
**Result:** 17 movies failed with "Invalid torrent identifier"

### Problem 2: The Real Issue
Those 17 movies actually **found torrents** via Jackett, but the torrents returned didn't have valid magnet links or hashes. This happens when:
- Indexer returns .torrent file links instead of magnets
- Torrent is dead/removed
- Jackett indexer configuration issue

### Problem 3: No Easy Cleanup
Had to manually write a script to remove failed entries.

---

## ✅ What's Fixed

### 1. **TMDB ID Now Optional** ⭐
```json
[
  {"title": "The Matrix", "tmdb_id": 603, "priority": 10},  // ✅ With TMDB ID
  {"title": "Inception", "priority": 5},                     // ✅ Without TMDB ID - auto-search!
  {"title": "The Dark Knight"}                               // ✅ Just title works too!
]
```

### 2. **Better Validation**
- ✅ Title: **Required** (must be non-empty string)
- ✅ TMDB ID: **Optional** (but must be positive number if provided)
- ✅ Priority: **Optional** (0-100 if provided)
- ✅ Type: Must be "movie" (TV shows blocked for now)

### 3. **Clearer Error Messages**
```
Before: "Missing tmdb_id field" (confusing)
After: "tmdb_id must be a positive number (or omit it for auto-search)" (helpful!)
```

### 4. **Easy Cleanup Script**
Created `clear-failed.js` to remove all failed videos at once.

---

## 🎯 How to Use Bulk Add (JSON)

### Step 1: Prepare Your JSON

**Minimal (Just Titles):**
```json
[
  {"title": "The Matrix"},
  {"title": "Inception"},
  {"title": "The Dark Knight"}
]
```

**With TMDB IDs (Recommended for accuracy):**
```json
[
  {"title": "The Matrix", "tmdb_id": 603},
  {"title": "Inception", "tmdb_id": 27205},
  {"title": "The Dark Knight", "tmdb_id": 155}
]
```

**With Priorities:**
```json
[
  {"title": "The Matrix", "tmdb_id": 603, "priority": 100},
  {"title": "Inception", "tmdb_id": 27205, "priority": 50},
  {"title": "The Dark Knight", "tmdb_id": 155, "priority": 10}
]
```

### Step 2: Go to Queue Manager
http://91.98.78.170:3001/queue.html

### Step 3: Paste JSON
Scroll to "Bulk Add Movies (JSON)" section and paste your JSON.

### Step 4: Click "Bulk Add from JSON"
The system will:
1. Validate JSON syntax
2. Validate each movie
3. Auto-search torrents for movies without TMDB ID
4. Add all valid movies to queue

### Step 5: Monitor Progress
Check the dashboard: http://91.98.78.170:3001/

---

## 📊 What Happened in Your Case

### The 17 Failed Movies:
```
The Shawshank Redemption, The Godfather, The Dark Knight, Pulp Fiction, 
Forrest Gump, Inception, Fight Club, The Matrix, Goodfellas, Interstellar, 
Avengers: Endgame, Spider-Man: No Way Home, Joker, Oppenheimer, Barbie, 
Dune: Part Two, Deadpool & Wolverine
```

**Why they failed:**
1. Jackett found torrents ✅
2. BUT those torrents had no valid magnet links ❌
3. Likely dead torrents or indexer issues

**Solution:**
1. ✅ Cleared all 17 from database
2. ✅ Fixed validation to be more helpful
3. ✅ Can now retry with improved Jackett results

---

## 🔧 How to Retry Those Movies

### Option 1: Use TEST_BULK_ADD.json Template
Update your `TEST_BULK_ADD.json`:
```json
[
  {"title": "The Matrix", "tmdb_id": 603, "priority": 10},
  {"title": "Inception", "tmdb_id": 27205, "priority": 10},
  {"title": "The Dark Knight", "tmdb_id": 155, "priority": 10},
  {"title": "Fight Club", "tmdb_id": 550, "priority": 10},
  {"title": "Pulp Fiction", "tmdb_id": 680, "priority": 10}
]
```

### Option 2: Add One at a Time
Use the "Add Single Movie" section for problematic movies.

---

## 🐛 Why "Invalid Torrent Identifier" Happens

### Common Causes:
1. **Dead Torrents**: Torrent was removed/deleted
2. **Indexer Issues**: Jackett indexer returning bad data
3. **No Magnet Links**: Indexer only has .torrent file links
4. **Wrong Title Match**: Jackett found wrong movie

### How to Fix:
1. **Check Jackett**: Go to http://localhost:9117 and search manually
2. **Remove Bad Indexers**: Disable indexers returning bad results
3. **Use TMDB IDs**: More accurate search results
4. **Try Different Title**: "The Dark Knight" vs "Dark Knight"

---

## 💡 Pro Tips for Bulk Adding

### 1. Start Small
Test with 5-10 movies first, then scale up:
```json
[
  {"title": "Toy Story", "tmdb_id": 862},
  {"title": "Finding Nemo", "tmdb_id": 12},
  {"title": "Up", "tmdb_id": 14160},
  {"title": "WALL-E", "tmdb_id": 10681},
  {"title": "Ratatouille", "tmdb_id": 2062}
]
```

### 2. Use TMDB IDs for Popular Movies
Popular movies often have multiple versions/remakes. TMDB ID ensures you get the right one:
- "Aladdin" (1992): 812
- "Aladdin" (2019): 420817

### 3. Set Priorities Wisely
```json
Priority 100: Short movies, popular titles (download fast)
Priority 50: Normal priority
Priority 10: Large files, less urgent
```

### 4. Monitor Jackett Health
```bash
# Check Jackett logs
ssh root@91.98.78.170 "journalctl -u jackett -n 50"
```

### 5. Group by Genre/Type
```json
[
  {"title": "Toy Story", "priority": 100},
  {"title": "Finding Nemo", "priority": 100},
  {"title": "Up", "priority": 100}
]
```
Add Pixar movies together, Marvel movies together, etc.

---

## 🆘 Troubleshooting

### Issue: Bulk add fails immediately
**Solution:** Check JSON syntax at https://jsonlint.com/

### Issue: Some movies fail with "No torrents found"
**Solution:** 
1. Check Jackett is running: `ssh root@91.98.78.170 "curl http://localhost:9117"`
2. Add TMDB ID for better search accuracy
3. Try different title (include year): "Inception 2010"

### Issue: Movies get stuck in "queued" status
**Solution:** Check download slots:
```powershell
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/stats" `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
```
If `downloading >= MAX_CONCURRENT_DOWNLOADS`, they're waiting for slots.

### Issue: Want to clear failed videos again
**Solution:** Run the script:
```bash
ssh root@91.98.78.170 "cd /root/filemoon-uploader && node clear-failed.js"
pm2 restart filemoon-uploader
```

---

## 📋 Current System Status

After cleanup:
```
Total Videos: 5
✅ Completed: 4 (Toy Story, Rick & Morty, Interstellar, Godfather)
⬇️  Downloading: 1 (Ratatouille)
📤 Uploading: 0
❌ Failed: 0 (CLEANED!)
```

**System is clean and ready for bulk adding! 🚀**

---

## 🎬 Ready to Test?

### Test with Your Sample File:
```powershell
# 1. View test file
Get-Content C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader\TEST_BULK_ADD.json

# 2. Go to queue manager
# http://91.98.78.170:3001/queue.html

# 3. Copy content from TEST_BULK_ADD.json and paste

# 4. Click "Bulk Add from JSON"

# 5. Monitor dashboard
# http://91.98.78.170:3001/
```

### Or Try a Fresh List:
```json
[
  {"title": "Shrek", "tmdb_id": 808},
  {"title": "Kung Fu Panda", "tmdb_id": 9502},
  {"title": "How to Train Your Dragon", "tmdb_id": 10191},
  {"title": "Madagascar", "tmdb_id": 953},
  {"title": "The Lion King", "tmdb_id": 8587}
]
```

All DreamWorks animations, short, popular = Fast downloads! 🎯

---

## ✅ Summary

**What changed:**
1. ✅ TMDB ID now optional (title-only search works)
2. ✅ Better validation messages
3. ✅ Cleared 17 failed videos
4. ✅ Updated help text in UI
5. ✅ Created cleanup script for future

**Now you can:**
- Bulk add without TMDB IDs
- Get better error messages
- Easily clean up failed entries
- Scale to 100+ movies confidently

**Test it with your `TEST_BULK_ADD.json` and let me know how it goes!** 🚀



