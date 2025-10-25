# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

MonsterMunchers is a streaming platform ecosystem consisting of three main applications:
1. **Streaming App** - React/TypeScript frontend for watching movies and TV series
2. **FileMoon Uploader** - Node.js backend service for automated torrent downloading and video hosting
3. **Discord Bot** - Community management bot for Discord server

## Architecture

### High-Level Data Flow

```
User Request → Streaming Frontend → PHP API → FileMoon Uploader API → SeekStreaming/FileMoon
                                                      ↓
                                        Jackett → Torrent Download → Upload to Host
```

### Key Integration Points

- **Public Video API**: `http://91.98.78.170:3001/api/public/video/:tmdb_id` - Returns embed URLs for the frontend
- **Queue Management**: Web UI at `/queue.html` and API endpoints for bulk operations
- **TMDB Integration**: All content is enriched with TMDB metadata using TMDB ID as primary identifier
- **Multi-Source Strategy**: Frontend attempts MonsterMunchers (self-hosted) → Vidking → VidZee → 111Movies in order

## Project Structure

```
MonsterMunchers/
├── streaming-app/          # React frontend (Create React App + TypeScript)
│   ├── src/
│   │   ├── components/     # Reusable React components
│   │   ├── pages/          # Route pages (MovieDetailPage, SeriesPage, etc.)
│   │   ├── services/       # API services (movieService, videoSourceService, etc.)
│   │   ├── utils/          # Helper functions (logger, imageUtils, etc.)
│   │   └── types/          # TypeScript type definitions
│   └── public/
│       ├── api/            # PHP proxy endpoints
│       └── blog/           # Markdown blog posts
├── filemoon-uploader/      # Node.js backend service (ES Modules)
│   ├── src/
│   │   ├── api.js          # Express REST API server (main API routes)
│   │   ├── index.js        # Main service entry point
│   │   ├── database.js     # SQLite database operations
│   │   ├── jackettService.js    # Torrent search via Jackett
│   │   ├── seedboxDownloader.js # Download via seedbox (SFTP)
│   │   ├── seekstreamingUploader.js  # Upload to SeekStreaming via TUS
│   │   ├── seasonPackService.js      # Extract episodes from season packs
│   │   ├── tmdbService.js            # TMDB API integration
│   │   └── [other services]
│   ├── server/             # Server directories
│   │   ├── database/       # SQLite database files
│   │   ├── torrents/       # Downloaded torrent files
│   │   └── uploads/        # Temporary upload staging
│   └── public/             # Static web UI files
│       ├── index.html      # Main dashboard
│       └── queue.html      # Queue management UI
└── discord-bot/            # Discord.js v14 bot
    ├── src/
    │   ├── commands/       # Slash commands
    │   ├── events/         # Event handlers
    │   ├── handlers/       # Button/interaction handlers
    │   └── database/       # SQLite database
    └── data/               # Persistent data (bot.db)
```

## Development Commands

### Streaming App (React Frontend)

```bash
cd streaming-app

# Development
npm start                    # Start dev server (http://localhost:3000)
npm test                     # Run tests

# Build
npm run build               # Production build
npm run prebuild            # Generate sitemap + blog index (runs before build)
npm run blog:index          # Generate blog index from markdown files
npm run blog:watch          # Watch blog directory for changes

# Deployment
npm run deploy              # PowerShell deployment script
npm run deploy:quick        # Quick deploy via batch file
npm run deploy:manual       # Manual SCP deploy to production
```

### FileMoon Uploader (Backend Service)

```bash
cd filemoon-uploader

# Development
npm start                   # Start service (production mode)
npm run dev                 # Start with nodemon (auto-reload)
npm run init-db             # Initialize SQLite database

# Configuration
cp .env.example .env        # Copy environment template
# Edit .env with API keys (FileMoon, SeekStreaming, Jackett, TMDB)
```

**Important Environment Variables:**
- `FILEMOON_API_KEY` - FileMoon hosting API key
- `SEEKSTREAMING_API_KEY` - SeekStreaming API key
- `JACKETT_API_KEY` - Jackett torrent indexer API key
- `TMDB_API_KEY` - The Movie Database API key
- `API_SECRET` - Secret for API authentication (`monstermunchers_secret_2025`)

### Discord Bot

```bash
cd discord-bot

# Development
npm start                      # Start bot
npm run dev                    # Start with auto-reload
npm run deploy-commands        # Deploy slash commands to Discord
npm run db:migrate             # Run database migrations

# Docker
npm run docker:build           # Build Docker image
npm run docker:run             # Run in container
docker-compose up -d           # Run with docker-compose
```

## Remote Server Operations

The FileMoon uploader service runs on a remote VPS at `91.98.78.170`. Common operations:

```bash
# SSH to server
ssh root@91.98.78.170

# Check service status
pm2 status
pm2 logs filemoon-uploader

# Restart service
pm2 restart filemoon-uploader

# View real-time stats
curl -s 'http://localhost:3001/api/stats' -H 'X-API-Key: monstermunchers_secret_2025'

# Check queue
curl -s 'http://localhost:3001/api/videos?status=queued' -H 'X-API-Key: monstermunchers_secret_2025'
```

## Key Architecture Decisions

### Video Processing Pipeline

1. **Torrent Search**: Uses Jackett to search multiple torrent indexers
2. **Download**: Seedbox downloads torrent via SFTP (DMCA protection)
3. **Season Pack Handling**: Automatically extracts individual episodes from season packs
4. **Upload**: TUS protocol upload to SeekStreaming with optimized chunking
5. **Embed Generation**: SeekStreaming returns embed URL stored in database
6. **Frontend Integration**: Public API serves embed URLs by TMDB ID

### Database Schema (SQLite)

**Videos Table** - Main table tracking all content:
- Primary key: `id`
- TMDB identifier: `tmdb_id` (movies/series identification)
- Episode tracking: `season`, `episode` (for TV series)
- Status: `queued`, `downloading`, `uploading`, `completed`, `failed`
- File paths: `file_path` (local), `filemoon_embed_url`, `filemoon_stream_url`
- Timestamps: `created_at`, `started_at`, `completed_at`

### Upload Optimization

The TUS uploader (`tusUploader.js`) implements:
- Sequential chunk upload (prevents 413 errors)
- Memory-efficient streaming (no full file buffering)
- Automatic retry with exponential backoff
- Progress tracking per chunk
- File path validation to prevent undefined paths

### Episode Validation System

`episodeValidationService.js` prevents undefined file paths:
- Validates file path exists and is not "UNDEFINED"
- Pre-upload validation before starting upload
- Automatic refresh of stale video data from database
- Comprehensive error logging

## API Endpoints Reference

### FileMoon Uploader API

All authenticated endpoints require header: `X-API-Key: monstermunchers_secret_2025`

**Public (No Auth):**
- `GET /api/public/video/:tmdb_id` - Get video by TMDB ID

**Stats & Monitoring:**
- `GET /api/stats` - Service statistics
- `GET /api/videos` - List all videos (supports filtering by status, type, tmdb_id)
- `GET /api/videos/:id` - Get specific video with download progress
- `GET /api/queue` - View queue

**Queue Management:**
- `POST /api/videos` - Add single video to queue
- `POST /api/queue/bulk` - Bulk add movies (JSON array)

**Video Operations:**
- `POST /api/videos/:id/process` - Start download/upload
- `POST /api/videos/:id/retry` - Retry failed video
- `POST /api/videos/:id/cancel` - Cancel download
- `DELETE /api/videos/:id` - Delete video

### Web UIs

- `http://91.98.78.170:3001/` - Main dashboard (real-time stats)
- `http://91.98.78.170:3001/queue.html` - Queue management interface

## Content Discovery & Automation

### Auto-Queue Services

Multiple autonomous services can automatically queue content:

1. **TMDB Trending** (`tmdbAutoQueueService.js`) - Queues trending movies
2. **TMDB TV** (`tmdbTVAutoQueueService.js`) - Queues popular TV series
3. **IMDB Top 250** (`imdbTop250Service.js`) - Queues highly-rated films
4. **Auto-Queue File** - Legacy text file monitoring (`auto-queue.txt`)

Enable/disable in `.env`: `ENABLE_AUTO_QUEUE=true`

### Jackett Configuration

Jackett service searches across multiple indexers:
- Configured indexers in `jackettService.js`
- Quality filtering (1080p preferred, 720p fallback)
- Seeders threshold (minimum 5 seeders)
- File size limits to avoid 4K/oversized files

## Testing & Debugging

### Streaming App

```bash
# Run test suite
npm test

# Check specific component
npm test -- MovieDetailPage

# Build verification
npm run build && ls -lh build/
```

### FileMoon Uploader

**Quick diagnostics:**
```bash
# Test API connectivity
curl http://localhost:3001/api/stats -H 'X-API-Key: monstermunchers_secret_2025'

# Check database
sqlite3 server/database/videos.db "SELECT id, title, status FROM videos LIMIT 10;"

# Monitor logs
pm2 logs filemoon-uploader --lines 100
```

**Python diagnostic scripts:**
```bash
# Check upload status
python check-upload-status.py

# Fix stuck uploads
python fix-stuck-uploads.py

# Monitor specific series
python check-last-of-us-activity.py
```

### Discord Bot

```bash
# Test command deployment
npm run deploy-commands

# Check database
sqlite3 data/bot.db "SELECT * FROM config;"

# View logs
docker-compose logs -f bot
```

## Common Tasks

### Adding a New Movie/Series

**Via Web UI:**
1. Open `http://91.98.78.170:3001/queue.html`
2. Enter title and TMDB ID
3. Set priority (0-100, higher processes first)
4. Click "Add to Queue"

**Via API:**
```bash
curl -X POST http://91.98.78.170:3001/api/videos \
  -H 'X-API-Key: monstermunchers_secret_2025' \
  -H 'Content-Type: application/json' \
  -d '{"title": "The Matrix", "tmdb_id": 603, "type": "movie", "priority": 10}'
```

### Bulk Content Upload

**CSV Format:**
```csv
Title, TMDB_ID, Priority
The Matrix, 603, 10
Inception, 27205, 8
```

**JSON Format:**
```json
[
  {"title": "The Matrix", "tmdb_id": 603, "priority": 10},
  {"title": "Inception", "tmdb_id": 27205, "priority": 8}
]
```

### Deploying Frontend Changes

```bash
cd streaming-app
npm run build

# Deploy to production server (46.62.199.210)
scp -r build/* root@46.62.199.210:/var/www/monster-munchers/

# Or use automated script
npm run deploy
```

### Handling Failed Uploads

1. Check logs: `pm2 logs filemoon-uploader`
2. Identify video ID from error
3. Retry: `curl -X POST http://91.98.78.170:3001/api/videos/{id}/retry -H 'X-API-Key: monstermunchers_secret_2025'`
4. If persistent, delete and re-add

## Troubleshooting

### "File path undefined" Errors

The system has comprehensive validation to prevent this:
- Check `episodeValidationService.js` logs
- Verify season pack extraction completed
- Check `file_path` column in database is not NULL or "UNDEFINED"

### Uploads Stuck at 0%

- Verify SeekStreaming API key is valid
- Check disk space on server: `df -h`
- Restart service: `pm2 restart filemoon-uploader`
- Check TUS upload logs for 413 errors

### Frontend Not Finding Videos

1. Verify video status is "completed": `GET /api/videos?status=completed`
2. Test public API: `curl http://91.98.78.170:3001/api/public/video/862`
3. Check PHP proxy is deployed: `streaming-app/public/api/video-source.php`
4. Verify CORS settings allow streaming site domain

### Discord Bot Not Responding

1. Check bot is online in Discord
2. Redeploy commands: `npm run deploy-commands`
3. Verify intents enabled: Server Members, Message Content
4. Check bot role has required permissions
5. View logs: `docker-compose logs -f bot`

## Important Notes

- **TMDB ID is Primary Identifier**: Always use TMDB IDs for movies/series, not titles
- **Season Packs**: System automatically detects and extracts individual episodes
- **Sequential Processing**: Only one video processes at a time to prevent resource exhaustion
- **DMCA Protection**: WebTorrent disabled, all downloads via seedbox
- **API Authentication**: All write operations require `X-API-Key` header
- **ES Modules**: FileMoon uploader uses `"type": "module"` in package.json
- **SQLite Database**: All video tracking and configuration stored in SQLite
- **TUS Protocol**: SeekStreaming uploads use TUS resumable upload protocol

## Documentation Files

Refer to these for detailed feature documentation:
- `QUICK_START_GUIDE.md` - Getting started with adding content
- `INTEGRATION_COMPLETE.md` - Frontend/backend integration details
- `filemoon-uploader/README.md` - FileMoon uploader service documentation
- `discord-bot/README.md` - Discord bot setup and commands
- `UPLOAD_STUCK_PREVENTION.md` - Upload troubleshooting
- `EPISODE_FILE_PATH_PREVENTION_SYSTEM.md` - File path validation system
