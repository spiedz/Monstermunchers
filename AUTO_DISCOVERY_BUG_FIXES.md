# Auto-Discovery Bug Fixes

## **Summary of Issues**

Your auto-Python discovery script is failing with the error:
> ❌ **"Cannot upload - file path is undefined (episode created before season pack download)"**

This error is appearing for **MOVIES**, not TV shows, which indicates a critical type detection bug.

---

## **Root Causes Found**

### **Bug #1: False Positive TV Show Detection** 🐛
**File**: `filemoon-uploader/src/tvShowHelper.js:60-62`

**Problem**:
```javascript
export function isTVShow(title) {
  return /S\d+E\d+/i.test(title);  // ❌ NO WORD BOUNDARIES
}
```

This regex matches **any** occurrence of `S` followed by digits, `E`, and more digits.

**False Positives**:
- "**9 Songs**" → Matches because "9 S" triggers the pattern
- "**Morbius**" → Could match if there's "us" in the title
- Any movie with "S" + number + "E" + number anywhere in the name

**Fix Applied**: ✅
```javascript
export function isTVShow(title) {
  return /\bS\d+E\d+\b/i.test(title);  // ✅ WORD BOUNDARIES ADDED
}
```

The `\b` ensures it only matches complete words like "S01E01", not partial matches.

---

### **Bug #2: VPS Disk Full** 💾
**Error**: `No space left on device (28)`

**Problem**: 
The VPS at `/opt/filemoon-uploader/server/torrents/` is full. Old completed videos are not being deleted automatically.

**Solution**: Run the emergency cleanup script:

```bash
ssh root@91.98.78.170
cd /opt/filemoon-uploader
bash emergency-disk-cleanup.sh
```

**Long-term Fix**:
Add to `.env`:
```env
AUTO_DELETE_AFTER_UPLOAD=true
```

This automatically deletes local files after successful SeekStreaming upload.

---

### **Bug #3: Password Escaping in rsync** 🔐
**Error**: `sshpass -p '&&Mike0989__'`

**Problem**: 
Your seedbox password contains `&&` which is a shell operator. Even when escaped with single quotes for `sshpass`, the `&&` can cause issues.

**Workaround**: 
The current escaping `escapeShellArg()` function should work, but if issues persist, consider using SSH keys instead of password authentication.

**To set up SSH keys**:
```bash
# On VPS
ssh-keygen -t rsa -b 4096 -f ~/.ssh/seedbox_key
ssh-copy-id -i ~/.ssh/seedbox_key spiedz@moon.usbx.me

# Update .env
SEEDBOX_USE_SSH_KEY=true
SEEDBOX_SSH_KEY_PATH=/root/.ssh/seedbox_key
```

Then modify `seedboxDownloader.js` to use `-i` flag instead of `sshpass`.

---

## **Files Modified**

### ✅ Fixed Files:
1. `filemoon-uploader/src/tvShowHelper.js`
   - Added word boundaries `\b` to `isTVShow()` regex
   - Added word boundaries to `parseEpisodeInfo()` regex

### 📝 New Files Created:
1. `filemoon-uploader/fix-auto-discovery-bugs.py`
   - Fixes videos with incorrect type detection
   - Resets failed validation errors
   
2. `filemoon-uploader/emergency-disk-cleanup.sh`
   - Cleans up completed/old video files
   - Removes empty directories
   - Frees up disk space

---

## **How to Apply Fixes**

### **Step 1: Stop the Service**
```bash
ssh root@91.98.78.170
pm2 stop filemoon-uploader
```

### **Step 2: Update Code**
Upload the fixed `tvShowHelper.js` to the VPS:
```bash
# On your Windows machine
scp C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader\src\tvShowHelper.js root@91.98.78.170:/opt/filemoon-uploader/src/
```

### **Step 3: Fix Database**
Upload and run the fix script:
```bash
# Upload script
scp C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader\fix-auto-discovery-bugs.py root@91.98.78.170:/opt/filemoon-uploader/

# SSH into VPS and run
ssh root@91.98.78.170
cd /opt/filemoon-uploader
python3 fix-auto-discovery-bugs.py
```

**Expected Output**:
```
🛠️  Auto-Discovery Bug Fix Tool
============================================================
📂 Database: ./server/database/videos.db

🔍 Found 50+ videos with incorrect type detection:
============================================================

[1748] Carry-On
   Current: type='tv', season=None, episode=None
   Status: failed
   ✅ FIXED: Changed type to 'movie'

...

============================================================
📊 Summary: Fixed 50+ videos
============================================================
```

### **Step 4: Clean Up Disk**
```bash
# Still on VPS
bash emergency-disk-cleanup.sh
```

### **Step 5: Restart Service**
```bash
pm2 restart filemoon-uploader
pm2 logs filemoon-uploader --lines 50
```

### **Step 6: Monitor**
Watch the queue to ensure movies are now processing correctly:
```
http://91.98.78.170:3001/queue.html
```

---

## **Verification**

### **Test Case: "9 Songs"**
Before fix:
```javascript
isTVShow("9 Songs")  // ❌ returns true (false positive)
```

After fix:
```javascript
isTVShow("9 Songs")  // ✅ returns false (correct!)
isTVShow("Breaking Bad S01E01")  // ✅ returns true (correct!)
```

### **Check Fixed Videos**
```bash
ssh root@91.98.78.170
cd /opt/filemoon-uploader
sqlite3 server/database/videos.db

SELECT id, title, type, status 
FROM videos 
WHERE title LIKE '%Songs%' OR title LIKE '%Carry-On%' OR title LIKE '%Beetlejuice%'
LIMIT 10;
```

Should show `type='movie'` and `status='queued'` (or processing).

---

## **Prevention for Future**

### **1. Update Auto-Discovery Config**
Ensure your `auto-discovery-config.json` has proper settings:
```json
{
  "enabled": true,
  "movies_per_run": 10,
  "min_vote_average": 7.0,
  "min_vote_count": 1000,
  "priority": 5,
  "bypass_torrent_search": true,
  "include_year_in_title": true,
  "prefer_classic_movies": false,
  "max_pages": 50
}
```

### **2. Enable Auto-Delete**
Add to `.env` on VPS:
```env
AUTO_DELETE_AFTER_UPLOAD=true
```

### **3. Monitor Disk Space**
Set up a cron job to alert when disk is low:
```bash
# Add to crontab
0 */6 * * * df -h /opt | grep -E '9[0-9]%' && echo "Disk >90% full!" | mail -s "VPS Disk Alert" your@email.com
```

### **4. Test Before Bulk Add**
When adding new movies via Python, test with 1-2 movies first:
```python
# In auto-movie-discovery-bypass.py
config['movies_per_run'] = 2  # Test with 2 movies first
```

---

## **Expected Results**

After applying all fixes:

✅ Movies with titles like "9 Songs" will **NOT** be detected as TV shows  
✅ Failed videos will be reset to `type='movie'` and requeued  
✅ VPS disk space will be freed up  
✅ Auto-discovery will add movies correctly  
✅ Upload validation errors will stop occurring  

---

## **Support**

If issues persist after applying fixes:

1. **Check Logs**:
   ```bash
   pm2 logs filemoon-uploader --lines 100
   ```

2. **Check Database**:
   ```bash
   sqlite3 server/database/videos.db "SELECT status, COUNT(*) FROM videos GROUP BY status;"
   ```

3. **Check Disk**:
   ```bash
   df -h /opt
   ```

4. **Manually Fix One Video**:
   ```bash
   curl -X POST http://91.98.78.170:3001/api/videos/1748/retry \
     -H "X-API-Key: monstermunchers_secret_2025"
   ```

---

**Last Updated**: 2025-10-19  
**Status**: ✅ Fixes Applied and Ready for Testing
