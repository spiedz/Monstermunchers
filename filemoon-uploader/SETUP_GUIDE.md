# 🚀 Quick Setup Guide

## Step-by-Step Setup

### 1. Get FileMoon API Key

1. Go to [FileMoon.sx](https://filemoon.sx/)
2. **Sign Up** for an account (if you don't have one)
3. Go to **Make Money** section
4. Navigate to **Account → API Documentation**
5. Copy your **API Key**

### 2. Install Service

```bash
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader
npm install
```

### 3. Configure

```bash
# Copy example config
copy .env.example .env

# Edit .env file and add:
# - Your FileMoon API key
# - A strong API secret
# - Adjust paths if needed
```

### 4. Initialize Database

```bash
npm run init-db
```

### 5. Test Configuration

Create a test video entry:

```bash
curl -X POST http://localhost:3001/api/videos ^
  -H "Content-Type: application/json" ^
  -H "X-API-Key: your_secret_key_here" ^
  -d "{\"title\":\"Test Movie\",\"type\":\"movie\",\"tmdb_id\":12345,\"torrent_magnet\":\"magnet:?xt=urn:btih:test\",\"torrent_hash\":\"test123\"}"
```

### 6. Start Service

```bash
# Production
npm start

# Development (auto-reload)
npm run dev
```

## Integration with Streaming App

### Option A: Auto-Process Queue

The service automatically processes videos in the queue. Just add videos via API and they'll be downloaded and uploaded automatically.

### Option B: Manual Trigger

Add videos to queue first, then manually trigger processing:

```bash
curl -X POST http://localhost:3001/api/videos/1/process ^
  -H "X-API-Key: your_secret_key_here"
```

### Frontend Integration

Add to your `streaming-app/src/services/filemoonService.ts`:

```typescript
const FILEMOON_API = 'http://localhost:3001/api';

export const checkFileMoonVideo = async (tmdbId: number, type: string) => {
  const response = await fetch(
    `${FILEMOON_API}/completed?tmdb_id=${tmdbId}&type=${type}`
  );
  const videos = await response.json();
  return videos[0] || null;
};
```

Then in your video player:

```typescript
useEffect(() => {
  checkFileMoonVideo(tmdbId, 'movie').then(video => {
    if (video) {
      // Add FileMoon as a source
      setSources(prev => [...prev, {
        name: 'FileMoon (Self-Hosted)',
        embedUrl: video.filemoon_embed_url,
        quality: '1080p'
      }]);
    }
  });
}, [tmdbId]);
```

## Workflow

1. **User requests a movie** on your streaming app
2. **Check if available** on FileMoon via API
3. **If not available**, add torrent to queue:
   ```javascript
   fetch('http://localhost:3001/api/videos', {
     method: 'POST',
     headers: {
       'Content-Type': 'application/json',
       'X-API-Key': 'your_secret'
     },
     body: JSON.stringify({
       title: movieTitle,
       tmdb_id: movieId,
       type: 'movie',
       torrent_magnet: magnetLink,
       torrent_hash: infoHash
     })
   });
   ```
4. **Service downloads** torrent automatically
5. **Service uploads** to FileMoon automatically
6. **Embed link** becomes available in database
7. **Next user** gets instant access to self-hosted source

## Tips

- **Storage**: Ensure you have enough disk space for downloads
- **Bandwidth**: FileMoon hosting means users stream from FileMoon, not your server
- **Quality**: Use high-quality torrents (1080p recommended)
- **Legal**: Only use for content you have rights to distribute
- **Monitoring**: Check logs regularly for failed uploads

## Common Issues

### Port Already in Use

Change the port in `.env`:
```env
PORT=3002
```

### Database Locked

Close any other processes accessing the database, or restart the service.

### Download Stuck

Check torrent has seeders. Cancel and retry:
```bash
curl -X POST http://localhost:3001/api/videos/1/cancel -H "X-API-Key: your_secret"
curl -X POST http://localhost:3001/api/videos/1/retry -H "X-API-Key: your_secret"
```

## Next Steps

1. ✅ Set up the service
2. ✅ Test with a small video
3. 📱 Create admin panel in streaming app
4. 🎬 Add popular content to queue
5. 🚀 Integrate with your video player

---

Need help? Check the main [README.md](./README.md) for full documentation.





