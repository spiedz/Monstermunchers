# Quick Start Guide: Getting Movies Ready for MonsterMunchers 🎬

## Overview
This guide explains how to get movies/series downloaded, uploaded, and ready to stream on your MonsterMunchers site.

---

## The Process (Automatic)

```
You Add Movie → System Finds Torrent → Downloads → Uploads to SeekStreaming → Ready to Stream
     (5 sec)        (automatic)        (minutes)      (minutes)              (instant)
```

---

## Method 1: Queue Management UI (Easiest) ⭐

### Step 1: Open Queue Manager
```
http://91.98.78.170:3001/queue.html
```

### Step 2: Add Movies

**Option A: Single Movie**
1. Enter movie title (e.g., "The Matrix")
2. (Optional) Enter TMDB ID for accuracy
3. Set priority (0-100, higher = first)
4. Click "Add to Queue"

**Option B: Bulk from CSV**
1. Click "Bulk Add Movies (CSV)"
2. Enter format: `Title, TMDB_ID, Priority`
```
The Matrix, 603, 10
Inception, 27205, 8
The Dark Knight, 155, 9
```
3. Click "Bulk Add from CSV"

**Option C: Bulk from JSON**
1. Click "Bulk Add Movies (JSON)"
2. Enter JSON array:
```json
[
  {"title": "The Matrix", "tmdb_id": 603, "priority": 10},
  {"title": "Inception", "tmdb_id": 27205, "priority": 8},
  {"title": "The Dark Knight", "tmdb_id": 155, "priority": 9}
]
```
3. Click "Bulk Add from JSON"

### Step 3: Monitor Progress
- Dashboard: `http://91.98.78.170:3001/`
- Queue: `http://91.98.78.170:3001/queue.html`
- Auto-refreshes every 1-5 seconds

---

## Method 2: API (Programmatic)

### Add Single Movie
```powershell
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos" `
  -Method Post `
  -Headers @{"X-API-Key"="monstermunchers_secret_2025"} `
  -ContentType "application/json" `
  -Body '{"title": "The Matrix", "tmdb_id": 603, "type": "movie", "priority": 10}'
```

### Bulk Add Movies
```powershell
$movies = @(
  @{title="The Matrix"; tmdb_id=603; priority=10}
  @{title="Inception"; tmdb_id=27205; priority=8}
  @{title="The Dark Knight"; tmdb_id=155; priority=9}
)

Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/queue/bulk" `
  -Method Post `
  -Headers @{"X-API-Key"="monstermunchers_secret_2025"} `
  -ContentType "application/json" `
  -Body (@{movies=$movies} | ConvertTo-Json -Depth 10)
```

---

## Method 3: auto-queue.txt (Legacy)

Edit `filemoon-uploader/auto-queue.txt`:
```
# Format: Title | Year (optional)
The Matrix | 1999
Inception | 2010
The Dark Knight | 2008
```

Service checks every 60 seconds and auto-adds new entries.

---

## How Streaming Site Finds Videos

### Architecture
```
User visits /movie/603 (The Matrix)
     ↓
Frontend calls videoSourceService.getMonsterMunchersSource(603)
     ↓
Queries: /api/video-source.php?tmdb_id=603
     ↓
PHP queries: http://91.98.78.170:3001/api/public/video/603
     ↓
Returns: {"embed_url": "https://monstermunchers.embedseek.xyz/#abc123"}
     ↓
Video player loads SeekStreaming embed
```

### Current Status
- ✅ **Backend Ready**: Public API working (`/api/public/video/:tmdb_id`)
- ✅ **PHP Endpoint Created**: `video-source.php`
- ✅ **Frontend Code Updated**: `MovieDetailPage.tsx` + `videoSourceService.ts`
- ⏳ **Deployment Needed**: PHP file + React build

### To Complete Integration
1. Copy `video-source.php` to streaming site API directory
2. Rebuild React app: `npm run build`
3. Deploy to production
4. Test with: `https://monstermunchers.com/movie/862` (Toy Story)

---

## Finding TMDB IDs

### Method 1: TMDB Website
1. Go to: https://www.themoviedb.org/
2. Search for movie
3. Look at URL: `https://www.themoviedb.org/movie/603-the-matrix`
4. TMDB ID = `603`

### Method 2: API Search
```powershell
$apiKey = "87c9faf23ab25ddb9721b7f23f0c2579"
$query = "The Matrix"
Invoke-RestMethod "https://api.themoviedb.org/3/search/movie?api_key=$apiKey&query=$query" | 
  Select-Object -ExpandProperty results | 
  Select-Object title, id, release_date | 
  Format-Table
```

### Method 3: Let System Auto-Detect
Just enter the title without TMDB ID - the system will:
1. Search TMDB for the title
2. Find best match
3. Enrich with metadata
4. Continue processing

---

## Recommended Movies to Start With

### Popular & Fast Downloads
```csv
Title, TMDB_ID, Priority
Toy Story, 862, 10
The Shawshank Redemption, 278, 10
The Matrix, 603, 9
The Dark Knight, 155, 9
Inception, 27205, 8
Forrest Gump, 13, 8
Pulp Fiction, 680, 7
Fight Club, 550, 7
The Godfather, 238, 6
```

### Why These?
- ✅ Popular (many seeders)
- ✅ Reasonable file size (1-3 GB)
- ✅ High quality available
- ✅ Users will search for them

---

## Monitoring & Troubleshooting

### Check What's Uploaded
```powershell
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos?status=completed" `
  -Headers @{"X-API-Key"="monstermunchers_secret_2025"} |
  Select-Object title, tmdb_id, filemoon_embed_url | 
  Format-Table
```

### Check Queue Status
```powershell
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/stats" `
  -Headers @{"X-API-Key"="monstermunchers_secret_2025"} |
  Format-List
```

### Check Logs
```powershell
ssh root@91.98.78.170 "pm2 logs filemoon-uploader --lines 50"
```

### Restart Service
```powershell
ssh root@91.98.78.170 "pm2 restart filemoon-uploader"
```

---

## Scaling Up

### Phase 1: Popular Movies (Week 1)
- Add top 100 popular movies from TMDB
- Use queue manager bulk CSV
- Let run overnight

### Phase 2: Trending Content (Week 2)
- Monitor TMDB trending API
- Add new releases
- Add requested content

### Phase 3: Complete Library (Month 1)
- Top 250 IMDb movies
- Popular TV series
- Genre-specific collections

### Phase 4: Automation (Month 2+)
- Scheduled TMDB trending sync
- User request system
- Search analytics integration

---

## Best Practices

### ✅ DO
- Use TMDB IDs for accuracy
- Set priorities (high demand = high priority)
- Monitor disk space regularly
- Check dashboard for failed uploads
- Start with popular content

### ❌ DON'T
- Add thousands at once (start with 10-50)
- Upload 4K files (huge and slow)
- Add obscure content first
- Forget to monitor progress
- Ignore failed downloads

---

## Common Issues

### "No torrents found"
- Movie is too new/obscure
- Try different title format
- Check Jackett indexers

### "Upload stuck at 0%"
- Check SeekStreaming status
- Restart: `pm2 restart filemoon-uploader`
- Check logs for errors

### "Video not showing on site"
- Verify completed: `/api/videos?status=completed`
- Test public API: `/api/public/video/:tmdb_id`
- Check frontend deployment

---

## Quick Commands

```powershell
# Add movie
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos" -Method Post -Headers @{"X-API-Key"="monstermunchers_secret_2025"} -ContentType "application/json" -Body '{"title":"The Matrix","tmdb_id":603,"type":"movie"}'

# Check stats
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/stats" -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

# View completed
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos?status=completed" -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

# Test public API
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/public/video/862"

# Open dashboards
start "http://91.98.78.170:3001/"
start "http://91.98.78.170:3001/queue.html"
```

---

## Summary

**You have everything you need!**

1. **Add movies**: Queue Manager UI (`/queue.html`)
2. **Monitor**: Dashboard (`/`)
3. **Check completed**: API (`/api/videos?status=completed`)
4. **Streaming site queries**: Public API (`/api/public/video/:tmdb_id`)

**Start with 10-20 popular movies, then scale up!** 🚀



