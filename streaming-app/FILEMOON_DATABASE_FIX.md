# 🔧 FileMoon Database Corruption Fix

## **⚠️ Problem:**

The public API is returning:
```json
{"error":"database disk image is malformed"}
```

This means the SQLite database is corrupted.

---

## **✅ Solution:**

### **On your VPS (SSH into 91.98.78.170):**

```bash
# 1. Stop all FileMoon services
pm2 stop all

# 2. Go to the filemoon-uploader directory
cd ~/filemoon-uploader

# 3. Backup the corrupted database
cp server/videos.db server/videos.db.backup

# 4. Try to repair the database
sqlite3 server/videos.db ".recover" | sqlite3 server/videos_recovered.db

# 5. If recovery works, replace the database
mv server/videos.db server/videos.db.corrupted
mv server/videos_recovered.db server/videos.db

# 6. OR if that doesn't work, rebuild from scratch
# (This will re-scan all videos from the torrents folder)
rm server/videos.db
node src/index.js  # This will recreate the database

# 7. Restart services
pm2 restart all
pm2 logs  # Check for errors
```

---

## **🔍 Alternative: Manual Database Repair**

If the above doesn't work:

```bash
# 1. Export data to SQL
sqlite3 server/videos.db .dump > backup.sql

# 2. Create new database from dump
sqlite3 server/videos_new.db < backup.sql

# 3. Replace database
mv server/videos.db server/videos.db.old
mv server/videos_new.db server/videos.db

# 4. Restart
pm2 restart all
```

---

## **🚀 Quick Test After Fix:**

```bash
# Test the public API
curl http://91.98.78.170:3001/public/movie/1234821

# Should return:
# {
#   "id": 257,
#   "tmdb_id": 1234821,
#   "title": "Jurassic World Rebirth",
#   "year": 2025,
#   "embed_url": "https://seekstreaming.com/v/sm9i",
#   ...
# }
```

---

## **📊 Check What Movies Are Available:**

```bash
# Get all completed movies
curl http://91.98.78.170:3001/api/videos | grep -A 10 "completed"

# Or in PowerShell:
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos" | Where-Object { $_.status -eq "completed" } | Select-Object id, title, tmdb_id, embed_url
```

---

## **💡 Prevent Future Corruption:**

Add to your cron jobs:

```bash
# Daily database backup (add to crontab -e)
0 3 * * * cp ~/filemoon-uploader/server/videos.db ~/filemoon-uploader/server/backups/videos_$(date +\%Y\%m\%d).db

# Keep last 7 days of backups
0 4 * * * find ~/filemoon-uploader/server/backups/ -name "videos_*.db" -mtime +7 -delete
```

---

## **🔧 After Database is Fixed:**

The MonsterMunchers source will automatically start showing up on your streaming site for all movies that have:
- `status = "completed"`
- `embed_url` not null
- Matching `tmdb_id`

No changes needed to the streaming site code!

---

## **📝 Current Status:**

- ❌ Database corrupted
- ⏳ Need to repair database on VPS
- ✅ Once fixed, MonsterMunchers source will appear automatically

---

**Next Step:** SSH into your VPS and run the fix commands above!


