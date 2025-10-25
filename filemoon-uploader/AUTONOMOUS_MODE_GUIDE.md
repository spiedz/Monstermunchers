# 🤖 Autonomous Mode - Set It and Forget It!

## ✅ **STATUS: ACTIVATED** 

Your system is now **fully autonomous** and will automatically process **120 movies** from your master list!

---

## 📊 Current Status

```
✅ Autonomous Queue Manager: RUNNING
📋 Master List: 120 movies loaded
✅ 4 movies completed
⬇️ 1 downloading (Forrest Gump - 46%)
⏳ 3 in queue
🔄 Auto-add: Will trigger when queue < 5 movies
```

---

## 🎯 How It Works

### The Magic

```
1. Master List (120 movies) → master-movie-list.json
2. Autonomous Manager monitors queue every 5 minutes
3. When queue drops below 5 movies → Adds 10 more automatically
4. Repeat until all 120 movies are processed!
```

### The Flow

```
Master List (120 movies)
    ↓
Autonomous Queue Manager (checks every 5 min)
    ↓
Queue gets low? (< 5 movies)
    ↓
YES → Search Jackett for next 10 movies
    ↓
Add to queue with priority
    ↓
System downloads → Uploads → Completes
    ↓
Repeat until all 120 done! 🎉
```

---

## ⚙️ Configuration

### Current Settings

```bash
MASTER_MOVIE_LIST=./master-movie-list.json  # Your 120 movie list
AUTO_QUEUE_MIN=5                             # Add more when queue < 5
AUTO_QUEUE_BATCH_SIZE=10                     # Add 10 at a time
AUTO_QUEUE_CHECK_INTERVAL=300000             # Check every 5 minutes
```

### What Each Setting Does

| Setting | Value | What It Does |
|---------|-------|--------------|
| `MASTER_MOVIE_LIST` | Path to JSON file | Your master list of movies to process |
| `AUTO_QUEUE_MIN` | 5 | When queue drops below this, add more |
| `AUTO_QUEUE_BATCH_SIZE` | 10 | How many movies to add each time |
| `AUTO_QUEUE_CHECK_INTERVAL` | 300000ms (5 min) | How often to check |

---

## 📋 Your Master List

**Location**: `/root/filemoon-uploader/master-movie-list.json`

**Format**:
```json
[
  {"title": "The Shawshank Redemption", "tmdb_id": 278, "priority": 10},
  {"title": "The Godfather", "tmdb_id": 238, "priority": 10},
  {"title": "The Dark Knight", "tmdb_id": 155, "priority": 10},
  ...120 movies total...
]
```

**Priorities**:
- `10` = Highest (processed first)
- `9` = High
- `8` = Medium
- `7` = Normal

---

## 🔍 Monitoring

### Check Progress (PowerShell)

```powershell
# Quick stats
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/stats" `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

# Live monitoring
while ($true) {
    $stats = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/stats" `
                               -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
    $time = Get-Date -Format "HH:mm:ss"
    Write-Host "[$time] Completed: $($stats.completed)/120 | Queue: $($stats.queued) | Downloading: $($stats.downloading)" -ForegroundColor Green
    Start-Sleep -Seconds 60
}
```

### Check Processed Log

```bash
# SSH into server
ssh root@91.98.78.170

# View processed movies log
cat /root/filemoon-uploader/server/database/processed-movies.json
```

This log tracks:
- ✅ Movies successfully added
- ❌ Movies that failed (no torrents, etc.)
- 📅 Timestamp of each attempt

---

## ⏱️ Timeline Estimates

### With Current Settings

```
Queue Size: 5-15 movies (maintained automatically)
Download Speed: ~0.3 MB/s per movie
Processing Rate: ~15-20 movies/day

Timeline:
Day 1: ~15-20 movies ✅
Day 2: ~15-20 movies ✅
Day 3: ~15-20 movies ✅
Day 4: ~15-20 movies ✅
Day 5: ~15-20 movies ✅
Day 6: ~15-20 movies ✅
Day 7: Remaining movies ✅

Total: 6-7 days for all 120 movies
```

---

## 🎮 How to Add More Movies

### Option 1: Update Master List (On Server)

```bash
# SSH into server
ssh root@91.98.78.170

# Edit master list
nano /root/filemoon-uploader/master-movie-list.json

# Add more movies at the end:
  {"title": "Avatar", "tmdb_id": 19995, "priority": 9},
  {"title": "Titanic", "tmdb_id": 597, "priority": 9}
]

# Save (Ctrl+X, Y, Enter)
# System will automatically pick them up!
```

### Option 2: Replace Master List (From Windows)

```powershell
# Update your local file:
# C:\Users\marci\Desktop\MonsterMunchers\streaming-app\PRIORITY_MOVIES_TO_UPLOAD.json

# Upload to server:
scp C:\Users\marci\Desktop\MonsterMunchers\streaming-app\PRIORITY_MOVIES_TO_UPLOAD.json root@91.98.78.170:/root/filemoon-uploader/master-movie-list.json

# System will automatically use new list on next check (within 5 min)
```

### Option 3: Add Thousands of Movies

Create a massive list locally, then upload:

```powershell
# Create huge-movie-list.json with 10,000 movies
scp huge-movie-list.json root@91.98.78.170:/root/filemoon-uploader/master-movie-list.json

# That's it! System handles the rest.
```

---

## 📈 Scalability

### Current Setup (1 at a time)

- **Max Disk Usage**: ~4 GB at a time
- **Processing Rate**: ~15-20 movies/day
- **Safe for 38 GB disk**: ✅ YES

### If You Upgrade Disk (to 100 GB)

Edit `.env`:
```bash
MAX_CONCURRENT_DOWNLOADS=4  # Change from 1 to 4
AUTO_QUEUE_BATCH_SIZE=20    # Change from 10 to 20
```

Result:
- **Processing Rate**: ~60-80 movies/day (4x faster!)
- **120 movies done in**: 1.5-2 days instead of 7 days

---

## 🛠️ Troubleshooting

### Check if Autonomous Manager is Running

```bash
ssh root@91.98.78.170 "pm2 logs filemoon-uploader | grep 'Autonomous\|Auto-Queue Manager'"
```

### Manually Trigger a Batch (Force Add Now)

```bash
ssh root@91.98.78.170
cd /root/filemoon-uploader
node -e "import('./src/autoQueueManager.js').then(m => m.processBatch())"
```

### Reset Processed Log (Start Fresh)

```bash
ssh root@91.98.78.170
rm /root/filemoon-uploader/server/database/processed-movies.json
# System will reprocess all movies from master list
```

### View Logs

```bash
# View autonomous manager activity
ssh root@91.98.78.170 "pm2 logs filemoon-uploader --lines 200 | grep 'Auto-Queue Manager\|Processing batch'"
```

---

## 🎯 Smart Features

### 1. Duplicate Detection
- Already downloaded? ✅ Skips
- Already in queue? ✅ Skips
- Failed before? ✅ Won't retry endlessly

### 2. Priority-Based Processing
- Priority 10 movies processed first
- Then priority 9, then 8, etc.

### 3. Automatic Retry Logic
- Torrent not found? ✅ Logged, moves to next
- Download failed? ✅ Auto-retry (up to 3x)
- Upload failed? ✅ Auto-retry with resume

### 4. Progress Tracking
- `processed-movies.json` = Complete history
- Never adds same movie twice
- Can resume after server restart

---

## 💡 Pro Tips

### Tip 1: Queue Multiple Lists

Create separate lists:
```
master-list-classics.json (100 movies)
master-list-marvel.json (50 movies)
master-list-anime.json (200 movies)
```

Switch between them:
```bash
# Point to classics
echo 'MASTER_MOVIE_LIST=./master-list-classics.json' >> .env

# When done, switch to Marvel
sed -i 's/master-list-classics/master-list-marvel/' .env
pm2 restart filemoon-uploader --update-env
```

### Tip 2: Use TMDB Discovery

Generate lists automatically from TMDB:
- Popular movies
- Top rated
- Genre-specific
- Year-specific

### Tip 3: Schedule Different Lists

```bash
# Monday-Wednesday: Action movies
# Thursday-Friday: Comedies
# Weekend: Family movies
```

### Tip 4: Monitor from Your Phone

```powershell
# Create a simple status API
# Then use any HTTP monitor app to check:
# http://91.98.78.170:3001/api/stats
```

---

## 📊 Example Master Lists

### Top 250 IMDB Movies

```json
[
  {"title": "The Shawshank Redemption", "tmdb_id": 278, "priority": 10},
  {"title": "The Godfather", "tmdb_id": 238, "priority": 10},
  ...248 more movies...
]
```

### Marvel Cinematic Universe (Complete)

```json
[
  {"title": "Iron Man", "tmdb_id": 1726, "priority": 10},
  {"title": "The Incredible Hulk", "tmdb_id": 1724, "priority": 9},
  {"title": "Iron Man 2", "tmdb_id": 10138, "priority": 9},
  ...30+ movies...
]
```

### Kids & Family (1000+ movies)

```json
[
  {"title": "Toy Story", "tmdb_id": 862, "priority": 10},
  {"title": "Finding Nemo", "tmdb_id": 12, "priority": 10},
  {"title": "The Lion King", "tmdb_id": 8587, "priority": 10},
  ...1000+ movies...
]
```

---

## 🚀 Next Steps

### This Week
1. ✅ Let it run! Check progress daily
2. ✅ Monitor disk space occasionally
3. ✅ Enjoy automated processing

### Next Month
1. Consider upgrading disk to 100 GB ($5/month)
2. Increase to 4 concurrent downloads
3. Process 4x faster!

### Future
1. Add more master lists (10,000+ movies)
2. Set up monitoring/alerts
3. Integrate with your streaming site API

---

## ❓ FAQ

**Q: Can I add movies while it's running?**  
A: Yes! Just edit `master-movie-list.json` and add more. System picks them up automatically within 5 minutes.

**Q: What if a movie fails to find torrents?**  
A: It's logged in `processed-movies.json` as failed and skipped. System moves to next movie.

**Q: Can I pause/resume?**  
A: Yes! `pm2 stop filemoon-uploader` to pause, `pm2 start filemoon-uploader` to resume.

**Q: How do I know when all 120 are done?**  
A: Check: `Invoke-RestMethod http://91.98.78.170:3001/api/stats` → `completed: 120`

**Q: Can I process 10,000 movies?**  
A: Yes! Just create a huge master list. With current settings (1 at a time), it would take ~1.5-2 years. With 4 concurrent (after disk upgrade), ~4-6 months.

**Q: Does it survive server restarts?**  
A: Yes! PM2 auto-restarts the service, and it resumes exactly where it left off using `processed-movies.json`.

**Q: What if I want to re-process a movie?**  
A: Remove its entry from `processed-movies.json` or delete the entire database entry, and it will be reprocessed.

---

## 📝 Summary

| Feature | Status |
|---------|--------|
| Autonomous Processing | ✅ ACTIVE |
| Master List | ✅ 120 movies loaded |
| Auto-Add Batches | ✅ Every 5 min |
| Duplicate Detection | ✅ Smart skipping |
| Progress Tracking | ✅ Logged |
| Auto-Restart | ✅ PM2 managed |
| Manual Override | ✅ Supported |

**You can now add 10,000+ movies to your master list and let it run for months. Completely autonomous!** 🎉

---

**Next Check-In**: Tomorrow morning - see how many completed overnight! 🌙



