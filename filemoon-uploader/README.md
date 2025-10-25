# 🎬 FileMoon Uploader Service

Automated torrent downloader and FileMoon video hosting service for **MonsterMunchers** streaming platform.

## Features

- 🧲 **Torrent Downloading** - Download torrents using WebTorrent
- 📤 **Auto Upload** - Automatically upload to FileMoon hosting
- 🔗 **Embed Links** - Get embeddable video links for your website
- 📊 **Progress Tracking** - Real-time download/upload progress
- 🗄️ **SQLite Database** - Track all videos and their status
- 🌐 **REST API** - Full API for integration with your frontend
- ⏰ **Auto Processing** - Automatic queue processing
- 🧹 **Auto Cleanup** - Delete local files after upload

## Prerequisites

- **Node.js** 18+ (for ES Modules support)
- **FileMoon Account** with API key ([Get it here](https://filemoon.sx/account/api))
- **Storage Space** for temporary torrent downloads

## Installation

### 1. Install Dependencies

```bash
cd filemoon-uploader
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and configure:

```bash
cp .env.example .env
```

Edit `.env` with your settings:

```env
# Get your API key from https://filemoon.sx/account/api
FILEMOON_API_KEY=your_actual_api_key_here

# Change the API secret for security
API_SECRET=change_this_to_a_strong_secret
```

### 3. Initialize Database

```bash
npm run init-db
```

### 4. Start the Service

```bash
npm start
```

For development with auto-reload:

```bash
npm run dev
```

## API Documentation

Base URL: `http://localhost:3001/api`

### Authentication

Include your API secret in the header:

```
X-API-Key: your_secret_key_here
```

### Endpoints

#### Get Statistics

```http
GET /api/stats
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
  "activeDownloads": 1
}
```

#### Get All Videos

```http
GET /api/videos?status=completed&limit=50&offset=0
```

**Query Parameters:**
- `status` - Filter by status (queued, downloading, uploading, completed, failed)
- `type` - Filter by type (movie, series)
- `tmdb_id` - Filter by TMDB ID
- `limit` - Results per page (default: 50)
- `offset` - Pagination offset (default: 0)

**Response:**
```json
[
  {
    "id": 1,
    "title": "Example Movie 2024",
    "tmdb_id": 12345,
    "type": "movie",
    "status": "completed",
    "filemoon_embed_url": "https://filemoon.sx/e/abc123",
    "filemoon_stream_url": "https://filemoon.sx/abc123",
    "created_at": "2025-01-01 00:00:00",
    "completed_at": "2025-01-01 01:30:00"
  }
]
```

#### Get Video by ID

```http
GET /api/videos/:id
```

**Response:**
```json
{
  "id": 1,
  "title": "Example Movie 2024",
  "status": "downloading",
  "download_progress": 0.65,
  "downloadStatus": {
    "name": "Example.Movie.2024.1080p.WEB-DL.mp4",
    "progress": 0.65,
    "downloadSpeed": 5242880,
    "numPeers": 15,
    "timeRemaining": 1200000
  }
}
```

#### Add Video to Queue

```http
POST /api/videos
Content-Type: application/json

{
  "title": "Example Movie 2024",
  "tmdb_id": 12345,
  "type": "movie",
  "torrent_magnet": "magnet:?xt=urn:btih:...",
  "torrent_hash": "abc123..."
}
```

For series episodes, include:
```json
{
  "season": 1,
  "episode": 1
}
```

#### Process Video (Download + Upload)

```http
POST /api/videos/:id/process
```

Starts downloading the torrent and automatically uploads to FileMoon when done.

#### Cancel Download

```http
POST /api/videos/:id/cancel
```

#### Retry Failed Video

```http
POST /api/videos/:id/retry
```

#### Delete Video

```http
DELETE /api/videos/:id
```

#### Get Completed Videos (Public Endpoint)

```http
GET /api/completed?tmdb_id=12345&type=movie
```

This endpoint doesn't require authentication and is meant for frontend integration.

## Integration with Streaming App

### 1. Check if Video is Available

```javascript
// In your video player component
const checkFileMoonAvailability = async (tmdbId, type, season, episode) => {
  const params = new URLSearchParams({
    tmdb_id: tmdbId,
    type: type
  });
  
  if (season) params.append('season', season);
  if (episode) params.append('episode', episode);
  
  const response = await fetch(
    `http://localhost:3001/api/completed?${params}`
  );
  const videos = await response.json();
  
  return videos.length > 0 ? videos[0] : null;
};
```

### 2. Add FileMoon Source to Player

```javascript
// In SimpleVideoPlayer.tsx or similar
const sources = [
  // ... existing sources ...
  {
    name: 'FileMoon (Self-Hosted)',
    embedUrl: video.filemoon_embed_url,
    supported: true,
    quality: '1080p'
  }
];
```

### 3. Admin Panel Integration

Create an admin page to:
- Add torrents to the queue
- Monitor download/upload progress
- View statistics
- Retry failed uploads

Example React component:

```jsx
const FileMoonAdmin = () => {
  const [stats, setStats] = useState(null);
  
  useEffect(() => {
    fetch('http://localhost:3001/api/stats', {
      headers: { 'X-API-Key': 'your_secret' }
    })
      .then(r => r.json())
      .then(setStats);
  }, []);
  
  return (
    <div>
      <h2>FileMoon Statistics</h2>
      <p>Queued: {stats?.queued}</p>
      <p>Downloading: {stats?.downloading}</p>
      <p>Completed: {stats?.completed}</p>
    </div>
  );
};
```

## FileMoon API Reference

This service uses the FileMoon API. Key endpoints:

- **Upload Server**: `GET /api/upload/server` - Get upload URL
- **Upload File**: `POST {upload_server}` - Upload video file
- **File Info**: `GET /api/file/info` - Get file details
- **Account Info**: `GET /api/account/info` - Get account stats
- **Delete File**: `GET /api/file/delete` - Remove file

Full documentation: [FileMoon API Docs](https://filemoon.sx/api)

## Database Schema

### Videos Table

```sql
CREATE TABLE videos (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  tmdb_id INTEGER,
  type TEXT CHECK(type IN ('movie', 'series')),
  season INTEGER,
  episode INTEGER,
  torrent_magnet TEXT NOT NULL,
  torrent_hash TEXT NOT NULL UNIQUE,
  status TEXT CHECK(status IN ('queued', 'downloading', 'uploading', 'completed', 'failed')),
  download_progress REAL DEFAULT 0,
  upload_progress REAL DEFAULT 0,
  file_path TEXT,
  file_size INTEGER,
  filemoon_id TEXT,
  filemoon_embed_url TEXT,
  filemoon_stream_url TEXT,
  error_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  started_at DATETIME,
  completed_at DATETIME
);
```

## Troubleshooting

### "FILEMOON_API_KEY not configured"

Make sure you've:
1. Created a `.env` file
2. Added your FileMoon API key
3. Restarted the service

### "Failed to get upload server"

Check that your FileMoon API key is valid and your account is active.

### Downloads are slow

- Check your internet connection
- Verify torrent has good seeders
- Adjust `MAX_CONCURRENT_DOWNLOADS` in `.env`

### Upload fails

- Verify file size is within FileMoon limits
- Check your FileMoon storage quota
- Ensure the video file format is supported

## Security Notes

⚠️ **Important Security Considerations:**

1. **Never commit `.env` file** - Contains sensitive API keys
2. **Use strong API_SECRET** - Protects your API endpoints
3. **CORS Configuration** - Limit to your frontend domains only
4. **Torrent Safety** - Only download content you have rights to
5. **API Key Protection** - Keep FileMoon API key private

## License

MIT

## Support

For issues with:
- **This service**: Open an issue in MonsterMunchers repo
- **FileMoon**: Contact [FileMoon Support](https://filemoon.sx)
- **Torrents**: Check torrent client logs

---

Built with ❤️ for MonsterMunchers 🎬





