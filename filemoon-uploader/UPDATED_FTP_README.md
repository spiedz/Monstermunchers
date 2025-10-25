# 🎉 FileMoon Uploader - Updated for FTP

## ✅ Service Updated!

The service has been **updated to use FileMoon's FTP upload** instead of HTTP API.

## 🔧 What Changed

### Before (Incorrect)
- Used HTTP API (FileMoon doesn't have this)
- Required API key

### Now (Correct)
- ✅ Uses **FTP upload**
- ✅ Your credentials **already configured**
- ✅ Ready to use immediately!

## 🚀 Your Credentials (Already Set Up)

```
FTP Host: ftp.filemoon.sx
Username: spiedz
Password: o1t2fsv01k
```

These are **already in your `.env` file** - no setup needed!

## ⚡ Quick Start

### 1. Install Dependencies
```powershell
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader
npm install
```

### 2. Test FTP Connection
```powershell
npm run test-ftp
```

**Expected output:**
```
✅ Successfully connected to FileMoon FTP!
📁 Listing files on server...
   No files found (this is normal for a new account)
✅ FTP test completed successfully!
```

### 3. Start Service
```powershell
npm start
```

## 📤 How FTP Upload Works

1. **Download torrent** → `server/torrents/movie.mp4`
2. **Upload via FTP** → `ftp.filemoon.sx`
3. **FileMoon processes** → ~5 minutes
4. **File available** → Get embed URL
5. **Stream on your site** → Video plays!

## ⏰ Important: Sync Delay

After FTP upload completes, **wait ~5 minutes** before the file is:
- ✅ Synced to your FileMoon account
- ✅ Available for streaming
- ✅ Accessible via embed URL

The service marks videos as "completed" immediately after FTP upload, but they need **5 minutes to be fully active**.

## 🧪 Testing the Service

### 1. Test FTP Connection
```powershell
npm run test-ftp
```

### 2. Add a Test Video
```powershell
curl -X POST http://localhost:3001/api/videos `
  -H "Content-Type: application/json" `
  -H "X-API-Key: monstermunchers_secret_2025" `
  -d '{
    \"title\": \"Test Movie 2024\",
    \"type\": \"movie\",
    \"tmdb_id\": 12345,
    \"torrent_magnet\": \"magnet:?xt=urn:btih:YOUR_MAGNET_HERE\",
    \"torrent_hash\": \"hash_here\"
  }'
```

### 3. Check Status
```powershell
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/stats
```

### 4. Process Video
The service will **automatically** download and upload videos in the queue!

## 📊 API Endpoints

All endpoints require: `X-API-Key: monstermunchers_secret_2025`

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/videos` | POST | Add video to queue |
| `/api/videos` | GET | List all videos |
| `/api/videos/:id/process` | POST | Start processing |
| `/api/stats` | GET | Get statistics |
| `/api/filemoon/test` | GET | Test FTP connection |
| `/api/filemoon/files` | GET | List FTP files |
| `/api/completed` | GET | Get completed videos (public) |

## 🔗 Integration with Streaming App

Add this check to your video player:

```typescript
// In SimpleVideoPlayer.tsx or similar
useEffect(() => {
  // Check if video is available on FileMoon
  fetch(`http://localhost:3001/api/completed?tmdb_id=${tmdbId}&type=movie`)
    .then(r => r.json())
    .then(videos => {
      if (videos[0]) {
        // Add FileMoon as a source
        setSources(prev => [...prev, {
          name: 'FileMoon (Self-Hosted) ⚡',
          embedUrl: videos[0].filemoon_embed_url,
          quality: '1080p',
          priority: 1 // Make it first choice
        }]);
      }
    });
}, [tmdbId]);
```

## 📁 Files & Structure

```
filemoon-uploader/
├── src/
│   ├── filemoonUploader.js    ← Updated for FTP!
│   ├── api.js                 ← Updated endpoints
│   ├── index.js               ← Main service
│   ├── database.js            ← SQLite database
│   └── torrentDownloader.js   ← Torrent handler
├── test-ftp.js                ← New! Test FTP connection
├── .env                       ← Your credentials (already set)
└── FTP_SETUP.md               ← New! FTP documentation
```

## ✨ Key Changes Made

1. ✅ Replaced HTTP upload with **FTP upload**
2. ✅ Added `basic-ftp` library
3. ✅ Configured your actual FTP credentials
4. ✅ Updated all documentation
5. ✅ Added FTP connection test
6. ✅ Removed fake API endpoints
7. ✅ Added real FTP file operations

## 🎯 Next Steps

1. ✅ **Test FTP**: `npm run test-ftp`
2. ✅ **Start service**: `npm start`
3. 📝 **Add videos** via API
4. ⏰ **Wait 5 minutes** after upload for sync
5. 🎬 **Integrate** with your streaming app
6. 🚀 **Enjoy** self-hosted videos!

## 📖 Documentation

- **Quick Start**: `QUICK_START.md`
- **FTP Setup**: `FTP_SETUP.md`
- **Full Guide**: `README.md`
- **Structure**: `PROJECT_STRUCTURE.md`

## 🔒 Security

Your credentials are in `.env`:
- ✅ Already in `.gitignore`
- ✅ Won't be committed to git
- ⚠️ Keep this file secure
- ⚠️ Don't share publicly

## 💡 Tips

- **100GB limit** per file on FileMoon
- **Auto-delete** local files after upload (saves space)
- **5 minute sync** - be patient!
- **Manual FTP** also works (FileZilla, WinSCP, etc.)
- **Check quota** on FileMoon dashboard

## ❓ Troubleshooting

### Can't connect to FTP
```powershell
# Test with curl
curl ftp://spiedz:o1t2fsv01k@ftp.filemoon.sx/
```

### Upload seems stuck
- Large files take time
- Check internet connection
- Monitor with: `curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/stats`

### File not in FileMoon account
- Wait the full 5 minutes
- Refresh FileMoon dashboard
- Check `npm run test-ftp` to see uploaded files

## 🎉 You're Ready!

The service is **fully configured** and ready to use. Just install dependencies and start it up!

```powershell
npm install
npm run test-ftp  # Test connection
npm start         # Start service
```

---

**Questions?** Check `FTP_SETUP.md` for detailed FTP documentation.





