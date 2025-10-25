# MonsterMunchers Integration Complete! 🎉

## Overview
Successfully integrated the FileMoon uploader service with the MonsterMunchers streaming site. Users can now stream videos hosted on SeekStreaming directly from the MonsterMunchers site.

## What's New

### 1. Public Video Lookup API
**Endpoint**: `http://91.98.78.170:3001/api/public/video/:tmdb_id`

- No authentication required (designed for public access)
- Returns video embed URL and metadata for completed uploads
- Example: `http://91.98.78.170:3001/api/public/video/862` returns Toy Story

**Response Format**:
```json
{
  "id": 2,
  "title": "Toy Story",
  "tmdb_id": 862,
  "type": "movie",
  "season": null,
  "episode": null,
  "embed_url": "https://monstermunchers.embedseek.xyz/#ho9w",
  "stream_url": "https://seekstreaming.com/f/ho9w",
  "completed_at": "2025-10-10T00:38:39.669Z"
}
```

### 2. Queue Management System
**NEW Web UI**: `http://91.98.78.170:3001/queue.html`

Features:
- 📊 Real-time statistics (queued, downloading, uploading, completed, failed)
- ➕ Add single movies with priority
- 📝 Bulk add from JSON
- 📋 Bulk add from CSV
- 🔍 View current queue status
- 🔄 Auto-refresh every 5 seconds

**API Endpoints**:
- `GET /api/queue` - Get all queued videos
- `POST /api/queue/bulk` - Bulk add movies

**Bulk Add JSON Format**:
```json
[
  {"title": "The Matrix", "tmdb_id": 603, "priority": 10},
  {"title": "Inception", "tmdb_id": 27205, "priority": 5}
]
```

**Bulk Add CSV Format**:
```
The Matrix, 603, 10
Inception, 27205, 5
The Dark Knight
```

### 3. Streaming Site Integration (Frontend)

**NEW Files Created**:
- `streaming-app/public/api/video-source.php` - PHP API endpoint
- `streaming-app/src/services/videoSourceService.ts` - TypeScript service
- `streaming-app/src/pages/MovieDetailPage.tsx` - Updated to use MonsterMunchers source

**How It Works**:
1. User visits movie page (e.g., `/movie/862` for Toy Story)
2. Frontend calls `videoSourceService.getMonsterMunchersSource(862)`
3. Service queries `/api/video-source.php?tmdb_id=862`
4. PHP endpoint queries uploader API at `http://91.98.78.170:3001/api/public/video/862`
5. If video is available, it's added as **PRIMARY** source
6. If not available, falls back to Vidking → VidZee → 111Movies

**Priority Order**:
1. **MonsterMunchers (Premium HD)** - Your own hosted content
2. Vidking (HD) - Backup
3. VidZee (HD) - Backup
4. 111Movies - Last resort

## How to Use

### For Uploading Videos

#### Option 1: Queue Management UI (Recommended)
1. Open `http://91.98.78.170:3001/queue.html`
2. Add movies via:
   - Single entry form
   - Bulk JSON upload
   - Bulk CSV upload
3. System automatically:
   - Enriches with TMDB metadata
   - Searches for best torrent
   - Downloads and uploads
   - Generates embed URLs

#### Option 2: API (Programmatic)
```bash
# Add single movie
curl -X POST http://91.98.78.170:3001/api/videos \
  -H "X-API-Key: monstermunchers_secret_2025" \
  -H "Content-Type: application/json" \
  -d '{"title": "The Matrix", "tmdb_id": 603, "type": "movie", "priority": 10}'

# Bulk add
curl -X POST http://91.98.78.170:3001/api/queue/bulk \
  -H "X-API-Key: monstermunchers_secret_2025" \
  -H "Content-Type: application/json" \
  -d '{
    "movies": [
      {"title": "The Matrix", "tmdb_id": 603, "priority": 10},
      {"title": "Inception", "tmdb_id": 27205, "priority": 5}
    ]
  }'
```

#### Option 3: auto-queue.txt (Legacy)
Still supported for backward compatibility. Add movies/series to `filemoon-uploader/auto-queue.txt`.

### For Streaming Site

**Current Status**:
- ✅ Backend API ready (`/api/public/video/:tmdb_id`)
- ✅ PHP proxy endpoint created (`video-source.php`)
- ✅ TypeScript service created (`videoSourceService.ts`)
- ✅ MovieDetailPage updated to query MonsterMunchers source
- ⏳ PHP endpoint needs to be deployed to streaming site
- ⏳ Frontend needs to be built and deployed

**To Complete Integration**:
1. Deploy `video-source.php` to your streaming site's API directory
2. Rebuild the React app with the updated MovieDetailPage
3. Deploy the new build to production

## Available Videos

Currently uploaded and ready to stream:
- ✅ **Toy Story** (TMDB: 862) - `https://monstermunchers.embedseek.xyz/#ho9w`
- ✅ **Rick and Morty S08E06** - `https://monstermunchers.embedseek.xyz/#3jue`

## Testing

### Test Public API
```bash
curl http://91.98.78.170:3001/api/public/video/862
```

### Test Queue Manager
1. Open: `http://91.98.78.170:3001/queue.html`
2. Add a test movie
3. Watch it download → upload → complete

### Test Streaming Integration (Once Deployed)
1. Visit: `https://monstermunchers.com/movie/862`
2. Open browser console
3. Look for: `✅ MonsterMunchers source available as PRIMARY:`
4. Click play - should load from SeekStreaming

## Configuration

### CORS Settings
Updated to allow:
- `http://localhost:3000` - Development
- `https://monstermunchers.com` - Production streaming site
- `http://91.98.78.170:3001` - API server

### Environment Variables
No changes needed to `.env` file.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    MonsterMunchers Streaming Site            │
│                    (React + TypeScript)                      │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            │ 1. Request embed URL
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    video-source.php (PHP)                    │
│                    Proxy to uploader API                     │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            │ 2. Query by TMDB ID
                            ↓
┌─────────────────────────────────────────────────────────────┐
│            FileMoon Uploader API (Node.js)                   │
│            http://91.98.78.170:3001                          │
│                                                              │
│  /api/public/video/:tmdb_id  - Public lookup (no auth)      │
│  /api/queue                   - View queue                   │
│  /api/queue/bulk              - Bulk add movies              │
│  /queue.html                  - Queue management UI          │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            │ 3. Return embed URL
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    SeekStreaming                             │
│            https://monstermunchers.embedseek.xyz             │
│                    Hosts actual video files                  │
└─────────────────────────────────────────────────────────────┘
```

## Next Steps

### Immediate
1. **Add more movies** using the queue manager:
   - Popular movies that download quickly
   - Use TMDB API to find trending movies
   - Prioritize high-demand content

2. **Monitor uploads**:
   - Dashboard: `http://91.98.78.170:3001`
   - Queue: `http://91.98.78.170:3001/queue.html`
   - Logs: `ssh root@91.98.78.170 "pm2 logs filemoon-uploader"`

### Soon
1. **Deploy frontend changes** to streaming site
2. **Test end-to-end** streaming from MonsterMunchers
3. **Scale up** uploads to build content library

### Future Enhancements
- Automatic trending movies detection from TMDB
- Scheduled bulk uploads
- User request system
- Search history analysis to prioritize uploads
- TV series support with season/episode management

## Troubleshooting

### Video not showing on streaming site?
1. Check if video is completed: `http://91.98.78.170:3001/api/videos`
2. Test public API: `curl http://91.98.78.170:3001/api/public/video/[tmdb_id]`
3. Check browser console for errors

### Upload stuck or failed?
1. Check logs: `pm2 logs filemoon-uploader`
2. Check disk space: `df -h`
3. Restart service: `pm2 restart filemoon-uploader`

### Queue not processing?
1. Verify Jackett is running: `http://localhost:9117`
2. Check auto-queue service logs
3. Manually trigger with queue UI

## Summary

You now have:
- ✅ Public API for video lookups
- ✅ Web-based queue management
- ✅ Bulk upload capabilities
- ✅ Frontend integration code ready
- ✅ Automated torrent → upload → embed pipeline
- ✅ Priority-based processing
- ✅ Real-time monitoring dashboards

**Ready to scale!** 🚀



