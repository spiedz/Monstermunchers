# 📁 Project Structure

```
filemoon-uploader/
│
├── src/                          # Source code
│   ├── index.js                  # Main entry point
│   ├── api.js                    # Express REST API server
│   ├── database.js               # SQLite database operations
│   ├── torrentDownloader.js      # WebTorrent download manager
│   └── filemoonUploader.js       # FileMoon API integration
│
├── server/                       # Runtime data
│   ├── database/                 # SQLite database files
│   │   ├── videos.db            # Main database
│   │   └── .gitkeep
│   ├── torrents/                 # Temporary torrent downloads
│   │   └── .gitkeep
│   └── uploads/                  # Processed videos before upload
│       └── .gitkeep
│
├── .env                          # Environment configuration (DO NOT COMMIT)
├── .env.example                  # Example environment file
├── .gitignore                    # Git ignore rules
├── package.json                  # Node.js dependencies
├── Dockerfile                    # Docker container definition
├── docker-compose.yml            # Docker Compose configuration
├── README.md                     # Main documentation
├── SETUP_GUIDE.md                # Quick setup instructions
└── PROJECT_STRUCTURE.md          # This file

```

## Module Responsibilities

### `index.js` - Main Service
- Initializes the service
- Starts API server
- Runs auto-processing queue
- Displays statistics
- Handles graceful shutdown

### `api.js` - REST API
- Express server on port 3001
- Authentication middleware
- CRUD operations for videos
- Status monitoring endpoints
- Integration endpoints for frontend

### `database.js` - Data Management
- SQLite database setup
- Video tracking (queued → downloading → uploading → completed)
- Logging system
- Statistics queries
- CRUD operations

### `torrentDownloader.js` - Torrent Handler
- WebTorrent client initialization
- Download torrents via magnet links
- Progress tracking
- Concurrent download management
- Cleanup after upload

### `filemoonUploader.js` - FileMoon Integration
- FileMoon API client
- Upload videos to FileMoon
- Retrieve embed/stream URLs
- Account management
- File operations (delete, info)

## Data Flow

```
1. ADD VIDEO
   ↓
   [API] → [Database: queued]

2. AUTO-PROCESS
   ↓
   [Queue Processor] → [Database: downloading]
   ↓
   [Torrent Downloader] → Downloads to server/torrents/
   ↓
   [Database: uploading]
   ↓
   [FileMoon Uploader] → Uploads to FileMoon
   ↓
   [FileMoon API] → Returns embed URL
   ↓
   [Database: completed] ← Stores embed URL

3. FRONTEND ACCESS
   ↓
   [Streaming App] → GET /api/completed?tmdb_id=123
   ↓
   [Returns embed URL]
   ↓
   [Video Player] → Plays from FileMoon
```

## Database Schema

### Videos Table
Primary table for tracking all videos

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| title | TEXT | Video title |
| tmdb_id | INTEGER | TMDB database ID |
| type | TEXT | 'movie' or 'series' |
| season | INTEGER | Season number (series only) |
| episode | INTEGER | Episode number (series only) |
| torrent_magnet | TEXT | Magnet link |
| torrent_hash | TEXT | Info hash (unique) |
| status | TEXT | queued, downloading, uploading, completed, failed |
| download_progress | REAL | 0.0 to 1.0 |
| upload_progress | REAL | 0.0 to 1.0 |
| file_path | TEXT | Local file path |
| file_size | INTEGER | Bytes |
| filemoon_id | TEXT | FileMoon file code |
| filemoon_embed_url | TEXT | Embed URL |
| filemoon_stream_url | TEXT | Direct stream URL |
| error_message | TEXT | Error details if failed |
| created_at | DATETIME | Queue time |
| started_at | DATETIME | Processing start |
| completed_at | DATETIME | Completion time |

### Upload Logs Table
Detailed logging for each video

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| video_id | INTEGER | Foreign key to videos |
| action | TEXT | Action type (QUEUED, DOWNLOADING, etc.) |
| message | TEXT | Log message |
| timestamp | DATETIME | Log time |

## API Endpoints

### Public Endpoints (No Auth)
- `GET /health` - Health check
- `GET /api/completed` - Get completed videos

### Protected Endpoints (Requires X-API-Key)
- `GET /api/stats` - Get statistics
- `GET /api/videos` - List videos
- `GET /api/videos/:id` - Get video details
- `GET /api/videos/:id/logs` - Get video logs
- `POST /api/videos` - Add video to queue
- `POST /api/videos/:id/process` - Start processing
- `POST /api/videos/:id/cancel` - Cancel download
- `POST /api/videos/:id/retry` - Retry failed video
- `DELETE /api/videos/:id` - Delete video
- `GET /api/filemoon/account` - FileMoon account info
- `GET /api/filemoon/file/:code` - FileMoon file info

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3001 | API server port |
| NODE_ENV | development | Environment |
| FILEMOON_API_KEY | - | **Required**: FileMoon API key |
| TORRENT_DOWNLOAD_PATH | ./server/torrents | Download directory |
| DATABASE_PATH | ./server/database/videos.db | Database file |
| MAX_CONCURRENT_DOWNLOADS | 3 | Max simultaneous downloads |
| AUTO_DELETE_AFTER_UPLOAD | true | Delete files after upload |
| API_SECRET | - | API authentication secret |
| ALLOWED_ORIGINS | localhost:3000 | CORS allowed origins |

## Dependencies

### Production
- `express` - Web server
- `webtorrent` - Torrent client
- `axios` - HTTP client
- `form-data` - Multipart form uploads
- `better-sqlite3` - SQLite database
- `dotenv` - Environment configuration
- `cors` - CORS middleware
- `node-cron` - Task scheduling
- `chalk` - Terminal colors

### Development
- `nodemon` - Auto-reload during development

## Deployment Options

### Option 1: Direct Node.js
```bash
npm install
npm start
```

### Option 2: Docker
```bash
docker-compose up -d
```

### Option 3: PM2 (Production)
```bash
npm install -g pm2
pm2 start src/index.js --name filemoon-uploader
pm2 save
pm2 startup
```

## Security Considerations

1. **API Key Protection**: Never commit `.env` file
2. **Authentication**: All write endpoints require API key
3. **CORS**: Limit to your frontend domains only
4. **Rate Limiting**: Consider adding rate limiting for production
5. **Input Validation**: Validate all user inputs
6. **File Cleanup**: Auto-delete after upload to save space
7. **Database Backups**: Regularly backup `videos.db`

## Performance Tips

1. **Concurrent Downloads**: Adjust `MAX_CONCURRENT_DOWNLOADS` based on bandwidth
2. **Storage**: Monitor disk space in `server/torrents/`
3. **Database**: SQLite WAL mode enabled for better performance
4. **Memory**: WebTorrent can be memory-intensive with large files
5. **Upload Speed**: FileMoon upload speed depends on your connection

## Monitoring

### Check Service Status
```bash
curl http://localhost:3001/health
```

### View Statistics
```bash
curl -H "X-API-Key: your_secret" http://localhost:3001/api/stats
```

### Check Active Downloads
```bash
curl -H "X-API-Key: your_secret" http://localhost:3001/api/stats | jq .downloads
```

### View Logs
```bash
# If using PM2
pm2 logs filemoon-uploader

# If using Docker
docker logs filemoon-uploader -f
```

## Troubleshooting

### Service won't start
- Check `.env` configuration
- Verify FileMoon API key
- Ensure ports are available
- Check Node.js version (18+)

### Downloads fail
- Verify torrent has seeders
- Check disk space
- Review torrent client logs
- Try a different torrent

### Uploads fail
- Verify FileMoon API key
- Check FileMoon account status
- Verify file size within limits
- Check network connection

---

For more details, see [README.md](./README.md) and [SETUP_GUIDE.md](./SETUP_GUIDE.md)





