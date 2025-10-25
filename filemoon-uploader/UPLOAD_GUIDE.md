# 📤 Complete Upload Guide

## Quick Upload - 3 Ways

### Method 1: PowerShell Helper Script (Easiest!)

```powershell
# Add a movie
.\add-video.ps1 -Title "Inception 2010" -MagnetLink "magnet:?xt=urn:btih:..." -TmdbId 27205

# Add a series episode
.\add-video.ps1 -Title "Breaking Bad S01E01" -MagnetLink "magnet:?xt=..." -Type series -TmdbId 1396 -Season 1 -Episode 1
```

### Method 2: cURL Command

```powershell
curl -X POST http://localhost:3001/api/videos `
  -H "Content-Type: application/json" `
  -H "X-API-Key: monstermunchers_secret_2025" `
  -d '{\"title\":\"Movie Name\",\"type\":\"movie\",\"tmdb_id\":12345,\"torrent_magnet\":\"magnet:?xt=urn:btih:HASH\",\"torrent_hash\":\"HASH\"}'
```

### Method 3: Postman / HTTP Client

**URL:** `http://localhost:3001/api/videos`  
**Method:** `POST`  
**Headers:**
- `Content-Type: application/json`
- `X-API-Key: monstermunchers_secret_2025`

**Body:**
```json
{
  "title": "Example Movie 2024",
  "tmdb_id": 12345,
  "type": "movie",
  "torrent_magnet": "magnet:?xt=urn:btih:ABCD1234567890...",
  "torrent_hash": "ABCD1234567890"
}
```

---

## 🎬 Complete Workflow Example

### 1. Find a Movie on TMDB
- Go to https://www.themoviedb.org/
- Search for "Inception"
- URL: `https://www.themoviedb.org/movie/27205`
- **TMDB ID = 27205**

### 2. Get Torrent Magnet Link
From your torrent site, copy the magnet link:
```
magnet:?xt=urn:btih:A1B2C3D4E5F6789012345678901234567890ABCD&dn=Inception.2010.1080p.BluRay.x264
```

### 3. Extract Info Hash
Info hash is the part after `urn:btih:`:
```
A1B2C3D4E5F6789012345678901234567890ABCD
```

### 4. Add to Queue
```powershell
.\add-video.ps1 `
  -Title "Inception 2010" `
  -MagnetLink "magnet:?xt=urn:btih:A1B2C3D4E5F6789012345678901234567890ABCD&dn=Inception.2010.1080p.BluRay.x264" `
  -TmdbId 27205
```

### 5. Monitor Progress
```powershell
# Get stats
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/stats

# Watch specific video
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/videos/1
```

### 6. Check Completion
```powershell
# Get completed videos
curl http://localhost:3001/api/completed?tmdb_id=27205
```

---

## 📺 Series Episodes

For TV series, include season and episode numbers:

```powershell
.\add-video.ps1 `
  -Title "Breaking Bad S01E01 - Pilot" `
  -MagnetLink "magnet:?xt=urn:btih:..." `
  -TmdbId 1396 `
  -Type series `
  -Season 1 `
  -Episode 1
```

---

## 🔍 Finding Torrents

### Good Sources
1. **1337x.to**
2. **The Pirate Bay**
3. **RARBG** (if available)
4. **YTS** (for movies)

### What to Look For
- ✅ **Good seeders** (50+ recommended)
- ✅ **1080p quality** (best for streaming)
- ✅ **BluRay or WEB-DL** sources
- ✅ **x264 or x265** codec
- ✅ **Reasonable file size** (2-5GB for movies)

### Avoid
- ❌ CAM/TS releases (poor quality)
- ❌ No seeders
- ❌ Suspicious files
- ❌ Extremely large files (>10GB) unless needed

---

## 📊 Monitoring

### Check Service Status
```powershell
# Overall stats
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/stats
```

**Response:**
```json
{
  "total": 10,
  "queued": 2,
  "downloading": 1,
  "uploading": 0,
  "completed": 6,
  "failed": 1,
  "activeDownloads": 1,
  "downloads": [...]
}
```

### Get All Videos
```powershell
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/videos
```

### Get Video Details
```powershell
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/videos/1
```

### Get Logs
```powershell
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/videos/1/logs
```

---

## 🎯 Best Practices

### 1. Start Small
- Test with a small file first (< 1GB)
- Verify the complete workflow works
- Then upload larger content

### 2. Monitor Seeders
- Choose torrents with good seeders
- Downloads will be faster
- Less likely to stall

### 3. Batch Uploads
- Add multiple videos at once
- Service processes 3 at a time (default)
- Adjust `MAX_CONCURRENT_DOWNLOADS` in `.env`

### 4. Check Quality
- Preview torrents before adding
- Read comments/reviews
- Verify codec and resolution

### 5. Wait for Sync
- After upload completes, wait 5 minutes
- FileMoon needs time to process
- Then the embed URL will work

---

## 🚨 Troubleshooting

### "Video already exists"
```powershell
# Delete the existing one first
curl -X DELETE -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/videos/1
```

### Download Stuck at 0%
- Check torrent has seeders
- Wait a few minutes for peers to connect
- Try a different torrent

### Upload Failed
```powershell
# Check logs
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/videos/1/logs

# Retry
curl -X POST -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/videos/1/retry
```

### Cancel Download
```powershell
curl -X POST -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/videos/1/cancel
```

---

## 🔗 Integration with Streaming App

Once videos are uploaded, they're automatically available in your streaming app!

The frontend can check:
```typescript
const response = await fetch(
  `http://localhost:3001/api/completed?tmdb_id=27205&type=movie`
);
const videos = await response.json();

if (videos[0]) {
  // Video is available!
  const embedUrl = videos[0].filemoon_embed_url;
}
```

---

## 📝 Example: Add 10 Movies

```powershell
# Create a batch file
$movies = @(
    @{ Title="Inception"; TmdbId=27205; Magnet="magnet:..." },
    @{ Title="The Matrix"; TmdbId=603; Magnet="magnet:..." },
    @{ Title="Interstellar"; TmdbId=157336; Magnet="magnet:..." }
    # ... add more
)

foreach ($movie in $movies) {
    .\add-video.ps1 -Title $movie.Title -TmdbId $movie.TmdbId -MagnetLink $movie.Magnet
    Start-Sleep -Seconds 2
}
```

---

**Ready to upload?** Start with `npm start` and then use `.\add-video.ps1` to add your first torrent! 🚀





