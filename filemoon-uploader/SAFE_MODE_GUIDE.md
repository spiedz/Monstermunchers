# 🐌 Safe Mode: 1 Movie at a Time

## ✅ Configuration Applied

```
MAX_CONCURRENT_DOWNLOADS = 1
Status: Active ✅
Disk Space: 24 GB free (38 GB total)
```

---

## 📊 What This Means

| Before (Fast Mode) | After (Safe Mode) |
|-------------------|-------------------|
| 4 movies downloading | 1 movie downloading |
| 16 GB disk usage | 4 GB disk usage |
| ❌ Frequent crashes | ✅ Stable |
| ⚡ Fast (4 movies/hour) | 🐌 Slow (1 movie/hour) |

---

## 🎯 How to Add Movies Safely

### Method 1: Single Movie (Queue Page)
```
1. Go to: http://91.98.78.170:3001/queue.html
2. Enter movie title (e.g., "The Matrix")
3. Optional: Add TMDB ID (e.g., 603)
4. Click "Add to Queue"
5. Wait ~10-20 minutes for completion
6. Repeat!
```

### Method 2: Small Batch (5-10 movies max)
```bash
# From your local PowerShell (Windows):
$movies = @(
    @{title="The Matrix"; tmdb_id=603},
    @{title="Inception"; tmdb_id=27205},
    @{title="The Dark Knight"; tmdb_id=155},
    @{title="Pulp Fiction"; tmdb_id=680},
    @{title="Forrest Gump"; tmdb_id=13}
)

$json = $movies | ConvertTo-Json
$headers = @{
    "X-API-Key" = "monstermunchers_secret_2025"
    "Content-Type" = "application/json"
}

Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/queue/bulk" `
                  -Method Post `
                  -Headers $headers `
                  -Body $json
```

### Method 3: From JSON File
```bash
# Create a small batch file (max 10 movies):
# C:\Users\marci\Desktop\MonsterMunchers\batch-01.json

# Then run:
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader
.\bulk-add-movies.ps1 -JsonFile "..\batch-01.json"
```

---

## ⏱️ Expected Timeline

### Single Movie
```
00:00 - Movie added to queue
00:01 - Torrent search (30 sec)
00:02 - Download starts
00:15 - Download completes (avg 15 min)
00:16 - Upload starts
00:25 - Upload completes (avg 10 min)
00:25 - ✅ COMPLETED + auto-deleted
```

**Total: ~15-30 minutes per movie**

### Batch of 10 Movies
```
Movie 1: 0:00 - 0:25 ✅
Movie 2: 0:25 - 0:50 ✅
Movie 3: 0:50 - 1:15 ✅
...
Movie 10: 3:45 - 4:10 ✅
```

**Total: ~4-5 hours for 10 movies**

---

## 📏 Safe Batch Sizes

| Your Disk Free | Max Safe Batch | Why |
|----------------|----------------|-----|
| 24 GB | 10 movies | 10 × 4 GB = 40 GB (only 2-3 active at once) |
| 20 GB | 8 movies | Safe buffer |
| 15 GB | 5 movies | Conservative |
| 10 GB | 3 movies | Very safe |

**Rule**: Never add more movies than `(Disk Free ÷ 4 GB) - 2`

---

## 🎬 Recommended Workflow

### Daily Upload Routine

**Morning** (Add 5 movies):
```bash
# Batch 1: Action Movies
The Matrix, Inception, The Dark Knight, Interstellar, Pulp Fiction
```

**Afternoon** (Check progress, add 5 more):
```bash
# Batch 2: Comedies
Superbad, The Hangover, Anchorman, Step Brothers, Dumb and Dumber
```

**Evening** (Check progress, add 5 more):
```bash
# Batch 3: Dramas
Forrest Gump, The Shawshank Redemption, Good Will Hunting, The Godfather, Fight Club
```

**Result**: ~15 movies per day (safe and steady!)

---

## 🔍 Monitoring Commands

### Check Disk Space
```powershell
ssh root@91.98.78.170 "df -h /"
```

### Check Current Progress
```powershell
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/stats" `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
```

### Watch Live Progress
```powershell
# Run this in a PowerShell window:
while ($true) {
    $stats = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/stats" `
                               -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
    $time = Get-Date -Format "HH:mm:ss"
    Write-Host "[$time] Queue: $($stats.queued) | Downloading: $($stats.downloading) | Uploading: $($stats.uploading) | Completed: $($stats.completed)"
    Start-Sleep -Seconds 10
}
```

### Check Service Status
```powershell
ssh root@91.98.78.170 "pm2 status filemoon-uploader"
```

---

## ⚠️ Important Rules for Safe Mode

### ✅ DO:
- ✅ Add 5-10 movies at a time
- ✅ Wait for batch to complete before adding more
- ✅ Check disk space every few hours
- ✅ Monitor with dashboard: http://91.98.78.170:3001/

### ❌ DON'T:
- ❌ Add 50+ movies at once (will queue but process slowly)
- ❌ Add large movies (IMAX, 4K) without checking space first
- ❌ Let disk drop below 5 GB free

---

## 📋 Quick Reference: Batch Templates

### Batch Template (5 movies)
```json
[
  {"title": "The Matrix", "tmdb_id": 603, "priority": 10},
  {"title": "Inception", "tmdb_id": 27205, "priority": 9},
  {"title": "The Dark Knight", "tmdb_id": 155, "priority": 8},
  {"title": "Interstellar", "tmdb_id": 157336, "priority": 7},
  {"title": "Pulp Fiction", "tmdb_id": 680, "priority": 6}
]
```

### Batch Template (10 movies - Max Recommended)
```json
[
  {"title": "The Matrix", "tmdb_id": 603},
  {"title": "Inception", "tmdb_id": 27205},
  {"title": "The Dark Knight", "tmdb_id": 155},
  {"title": "Interstellar", "tmdb_id": 157336},
  {"title": "Pulp Fiction", "tmdb_id": 680},
  {"title": "Forrest Gump", "tmdb_id": 13},
  {"title": "The Shawshank Redemption", "tmdb_id": 278},
  {"title": "The Godfather", "tmdb_id": 238},
  {"title": "Fight Club", "tmdb_id": 550},
  {"title": "Goodfellas", "tmdb_id": 769}
]
```

---

## 💡 Pro Tips

1. **Add movies during the day** so you can monitor them
2. **Avoid IMAX/4K movies** (too large for 38 GB disk)
3. **Check completed count** before going to sleep
4. **Use priority field** (1-10) for important movies
5. **Keep a backup** of your movie list in case of issues

---

## 🔧 Troubleshooting

### If Disk Fills Up Again:
```bash
# Emergency cleanup:
ssh root@91.98.78.170 "pm2 stop filemoon-uploader && rm -rf /root/filemoon-uploader/server/torrents/* && pm2 start filemoon-uploader"
```

### If Service Crashes:
```bash
ssh root@91.98.78.170 "pm2 restart filemoon-uploader"
```

### If Movies Get Stuck:
```bash
# Check what's stuck:
ssh root@91.98.78.170 "pm2 logs filemoon-uploader --lines 50"
```

---

## 📈 When to Upgrade?

Consider upgrading to 100 GB disk when:
- ✅ You consistently want to upload 20+ movies/day
- ✅ You have $5/month budget increase
- ✅ You're tired of waiting for 1 movie at a time

**With 100 GB**: You could go back to `MAX_CONCURRENT_DOWNLOADS=4` (4x faster!)

---

## Summary

| Setting | Value |
|---------|-------|
| Max Concurrent | 1 movie |
| Speed | ~15-30 min/movie |
| Safe Batch Size | 5-10 movies |
| Daily Capacity | ~30-50 movies |
| Disk Safety | ✅ Very Safe |

**You're now running in SAFE MODE - no more disk space crashes!** 🎉



