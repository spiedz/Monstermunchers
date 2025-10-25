# FileMoon Uploader - Features Implemented

## 🎉 Complete Feature List

This document outlines all the advanced features that have been added to the FileMoon Uploader service.

---

## ✅ 1. Enhanced Status Display

**File:** `status.ps1`

### Features:
- Full embed URL display (no truncation)
- Progress bars for downloads and uploads
- Color-coded status indicators
- File size display
- Creation timestamps
- Error messages (if any)
- Summary statistics

### Usage:
```powershell
.\status.ps1
```

---

## ✅ 2. Automatic Cleanup

**Files:** `src/cleanupService.js`, integrated into `filemoonUploader.js`

### Features:
- Automatically deletes downloaded `.torrent` files
- Removes video files after successful upload (configurable)
- Cleans up orphaned files not tracked in database
- Removes old failed downloads (24+ hours old)
- Scheduled cleanup runs daily at 3 AM

### Configuration (`.env`):
```env
AUTO_DELETE_AFTER_UPLOAD=true  # Enable automatic cleanup
```

### Manual Trigger:
```bash
curl -X POST http://localhost:3001/api/cleanup \
  -H "X-API-Key: your_api_key"
```

---

## ✅ 3. Duplicate Detection

**File:** `src/database.js` (lines 107-117)

### Features:
- Prevents adding the same movie/episode multiple times
- Checks by torrent hash
- Checks by TMDB ID + type + season + episode

### Behavior:
- Returns `409 Conflict` error if duplicate detected
- Shows clear error message: "Video already exists in database"

---

## ✅ 4. Quality Preference Settings

**Files:** `src/config.js`, `src/jackettService.js`

### Features:
- Prefer specific resolution (default: 1080p)
- Set min/max quality limits
- Avoid CAM/TS releases
- Smart quality scoring (BluRay > WEB-DL > WEBRip > HDTV)

### Configuration (`.env`):
```env
PREFER_QUALITY=1080p
MIN_QUALITY=720p
MAX_QUALITY=2160p
AVOID_CAM=true
AVOID_TS=true
```

### Quality Detection:
- 2160p / 4K
- 1080p
- 720p
- 480p
- BluRay, WEB-DL, WEBRip, HDTV, CAM, TS

---

## ✅ 5. Size Limits

**Files:** `src/config.js`, `src/jackettService.js`

### Features:
- Set maximum file size to avoid huge downloads
- Set minimum file size to filter out fake/sample files
- Automatic filtering during torrent selection

### Configuration (`.env`):
```env
MAX_FILE_SIZE_GB=15    # Don't download files larger than 15GB
MIN_FILE_SIZE_GB=0.5   # Filter out files smaller than 500MB
```

---

## ✅ 6. Minimum Seeders Filter

**Files:** `src/config.js`, `src/jackettService.js`

### Features:
- Only select torrents with minimum number of seeders
- Avoids dead torrents
- Configurable threshold

### Configuration (`.env`):
```env
MIN_SEEDERS=5  # Require at least 5 seeders
```

### Behavior:
- If no torrents meet the requirement, the filter is relaxed
- Logs warnings when filters are relaxed

---

## ✅ 7. Automatic Retry Logic

**File:** `src/retryService.js`, integrated into `index.js`

### Features:
- Automatically retries failed downloads/uploads
- Configurable retry count per video (default: 3)
- Configurable retry delay (default: 30 minutes)
- Tracks retry attempts and timestamps
- Runs in background every 5 minutes

### Configuration (`.env`):
```env
MAX_DOWNLOAD_RETRIES=3
MAX_UPLOAD_RETRIES=2
RETRY_FAILED_AFTER_MINUTES=30
```

### Database Fields:
- `retry_count` - Current retry attempts
- `max_retries` - Maximum retries allowed
- `last_retry_at` - Timestamp of last retry

---

## ✅ 8. TV Show Episode Handling

**Files:** `src/tvShowHelper.js`, integrated into `api.js`

### Features:
- Auto-detects TV shows from title (S01E01 format)
- Extracts show name, season, episode numbers
- Formats episode names consistently
- Searches TV shows via Jackett with proper category (5000)
- Supports batch episode generation

### Examples:
```javascript
// Auto-detect from title
"Breaking Bad S01E01 1080p BluRay" 
  → Detected as TV show, season 1, episode 1

// Manual add
POST /api/videos
{
  "title": "Breaking Bad",
  "type": "tv",
  "season": 1,
  "episode": 1,
  ...
}
```

### Helper Functions:
- `parseEpisodeInfo(title)` - Extract S01E01 from title
- `formatEpisodeName(show, season, episode)` - Format: "Show - S01E01"
- `extractShowName(title)` - Clean show name from torrent title
- `isTVShow(title)` - Check if title contains episode info

---

## ✅ 9. Download Priority

**Files:** `src/database.js`, `src/api.js`

### Features:
- Set priority for videos (higher number = processed first)
- Queue sorted by: priority (desc) → creation date (asc)
- Change priority anytime via API

### API Usage:
```bash
# Set high priority
curl -X POST http://localhost:3001/api/videos/3/priority \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your_api_key" \
  -d '{"priority": 10}'

# Add video with priority
POST /api/videos
{
  "title": "Urgent Movie",
  "priority": 99,
  ...
}
```

### Default Priority:
- New videos: `0`
- Higher numbers processed first

---

## ✅ 10. Pause/Resume Functionality

**Files:** `src/database.js`, `src/torrentDownloader.js`, `src/api.js`

### Features:
- Pause active downloads
- Resume paused downloads
- Paused videos excluded from queue processing
- WebTorrent pause/resume integration

### API Usage:
```bash
# Pause video
curl -X POST http://localhost:3001/api/videos/3/pause \
  -H "X-API-Key: your_api_key"

# Resume video
curl -X POST http://localhost:3001/api/videos/3/resume \
  -H "X-API-Key: your_api_key"
```

### Database Field:
- `paused` (boolean) - Video pause state

---

## ✅ 11. Notification System

**File:** `src/notificationService.js`, integrated into `index.js` and `filemoonUploader.js`

### Features:
- Discord webhook notifications
- Email notifications (template ready, needs implementation)
- Notifications for:
  - Video queued
  - Download started
  - Download completed
  - Upload completed (with embed URL)
  - Errors

### Configuration (`.env`):
```env
# Discord
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...

# Email (template ready)
EMAIL_NOTIFICATIONS=false
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your@email.com
EMAIL_PASSWORD=your_password
EMAIL_TO=recipient@email.com
```

### Discord Embed Features:
- Color-coded by status
- Embed URL field
- File size field
- Timestamps

---

## ✅ 12. TMDB Integration

**File:** `src/tmdbService.js`, integrated into `api.js`

### Features:
- Search movies and TV shows on TMDB
- Fetch detailed metadata
- Enrich videos with:
  - TMDB ID
  - Overview/description
  - Poster URL
  - Backdrop URL
  - Release date
  - Rating
- Automatic enrichment on video add

### Configuration (`.env`):
```env
TMDB_API_KEY=your_tmdb_api_key_here
```

### Get API Key:
1. Sign up at https://www.themoviedb.org/
2. Go to Settings → API
3. Request API key (free)

### Features:
- Searches by title and year
- Handles TV shows with seasons/episodes
- Falls back gracefully if TMDB not configured

---

## ✅ 13. Scheduled Downloads

**File:** `src/schedulerService.js`, integrated into `index.js`

### Features:
- Downloads only during specified hours
- Perfect for off-peak scheduling
- Supports schedules that cross midnight
- Time-until-next-window calculation

### Configuration (`.env`):
```env
ENABLE_SCHEDULE=false         # Enable/disable scheduling
SCHEDULE_START_HOUR=2         # Start at 2 AM
SCHEDULE_END_HOUR=8           # End at 8 AM
```

### Examples:
```env
# Download 2 AM - 8 AM
SCHEDULE_START_HOUR=2
SCHEDULE_END_HOUR=8

# Download 10 PM - 6 AM (overnight)
SCHEDULE_START_HOUR=22
SCHEDULE_END_HOUR=6

# Disable (24/7 downloads)
ENABLE_SCHEDULE=false
```

### API Check:
```bash
GET /api/schedule
```

---

## ✅ 14. Bandwidth Controls

**Files:** `src/config.js`, `src/torrentDownloader.js`

### Features:
- Configure max connections per torrent
- Set upload speed limit (to prioritize downloads)
- Control download/upload balance

### Configuration (`.env`):
```env
TORRENT_MAX_CONNECTIONS=200      # More connections = faster
TORRENT_UPLOAD_LIMIT=524288      # 512 KB/s upload limit
```

### WebTorrent Optimizations:
- DHT enabled for more peers
- Tracker enabled
- Local service discovery (LSD)
- Download limit: unlimited (by default)

---

## 📊 Additional Improvements

### 1. Centralized Configuration
**File:** `src/config.js`

- All settings in one place
- Type-safe parsing
- Validation on startup
- Export organized by category

### 2. Enhanced API Endpoints

New endpoints added:
```
GET  /api/config                  - View all configuration
GET  /api/schedule                - Check schedule status
POST /api/videos/:id/pause        - Pause download
POST /api/videos/:id/resume       - Resume download
POST /api/videos/:id/priority     - Set priority
POST /api/cleanup                 - Trigger manual cleanup
```

### 3. Improved Database Schema

New fields added to videos:
- `retry_count` - Track retry attempts
- `max_retries` - Retry limit
- `priority` - Queue priority
- `paused` - Pause state
- `last_retry_at` - Last retry timestamp

### 4. Better Logging
- All services log with chalk color coding
- Consistent log format
- Database logs per video
- Action tracking

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure `.env`
Copy from `.env.example` and fill in your credentials.

### 3. Start Service
```bash
npm start
```

### 4. Add Movies
```powershell
.\search-and-add-remote.ps1
```

### 5. Monitor Status
```powershell
.\status.ps1
```

---

## 📦 PowerShell Scripts

### Local Management
- `search-and-add.ps1` - Search and add locally
- `manage.ps1` - Manage videos locally
- `status.ps1` - View status

### Remote Management (Server)
- `search-and-add-remote.ps1` - Search and add to server
- `manage-remote.ps1` - Manage videos on server
- `bulk-add-movies.ps1` - Bulk add from list

---

## 🔧 Configuration Best Practices

### For Fast Downloads:
```env
PREFER_QUALITY=1080p
MAX_FILE_SIZE_GB=10
MIN_SEEDERS=10
TORRENT_MAX_CONNECTIONS=300
```

### For Quality:
```env
PREFER_QUALITY=1080p
MIN_QUALITY=1080p
AVOID_CAM=true
AVOID_TS=true
MIN_SEEDERS=20
```

### For Limited Storage:
```env
MAX_FILE_SIZE_GB=5
AUTO_DELETE_AFTER_UPLOAD=true
PREFER_QUALITY=720p
```

### For Off-Peak:
```env
ENABLE_SCHEDULE=true
SCHEDULE_START_HOUR=22
SCHEDULE_END_HOUR=6
```

---

## 🎯 What's NOT Implemented

### 1. Multiple Upload Destinations
- **Status:** Pending
- **Reason:** Requires implementing separate uploader modules for Streamtape, Doodstream, etc.
- **Complexity:** High (each service has different API/FTP methods)

### 2. Web UI Improvements
- **Status:** Pending  
- **Reason:** Current UI is functional but basic
- **Would Include:**
  - Real-time progress updates
  - Drag-and-drop priority reordering
  - Better styling (Tailwind/Material UI)
  - Dashboard charts
  - Video previews
- **Complexity:** High (requires frontend framework like React/Vue)

---

## 📚 Documentation Files

- `README.md` - Main documentation
- `FEATURES_IMPLEMENTED.md` - This file
- `QUICK_DEPLOY.md` - Deployment guide
- `HETZNER_SETUP.md` - Server setup guide
- `INTEGRATION_GUIDE.md` - Frontend integration

---

## 💡 Tips & Tricks

### 1. Bulk Add Movies
Create `movie-list.txt`:
```
Inception|2010|27205
Interstellar|2014|157336
The Dark Knight|2008|155
```

Run:
```powershell
.\bulk-add-movies.ps1
```

### 2. High Priority Downloads
Add with priority:
```bash
POST /api/videos
{"priority": 99, "title": "Urgent Movie", ...}
```

### 3. Monitor Progress
Use enhanced status:
```powershell
while ($true) { cls; .\status.ps1; sleep 5 }
```

### 4. Discord Notifications
Create webhook in Discord:
Server Settings → Integrations → Webhooks → New Webhook

Add to `.env`:
```env
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
```

### 5. Scheduled Cleanup
Runs automatically at 3 AM daily, or trigger manually:
```bash
curl -X POST http://localhost:3001/api/cleanup
```

---

## 🐛 Troubleshooting

### Videos Stuck in Queue
- Check schedule: `GET /api/schedule`
- Check if paused: Look for `paused: true`
- Check retry count: May have exceeded max retries

### No Torrents Found
- Lower `MIN_SEEDERS` in `.env`
- Increase `MAX_FILE_SIZE_GB`
- Check Jackett indexers are configured

### Slow Downloads
- Increase `TORRENT_MAX_CONNECTIONS`
- Check `MIN_SEEDERS` (higher = better speed)
- Verify internet connection

### Files Not Deleting
- Check `AUTO_DELETE_AFTER_UPLOAD=true` in `.env`
- Check file permissions
- Manually trigger: `POST /api/cleanup`

---

## 📞 Support

For issues or questions:
1. Check logs: `npm start` output
2. Check database: `./server/database/videos.json`
3. Check video logs: `GET /api/videos/:id/logs`

---

**Implemented:** 14/16 features ✅  
**Status:** Production Ready 🚀




