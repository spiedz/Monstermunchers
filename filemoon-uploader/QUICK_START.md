# ⚡ Quick Start - FileMoon Uploader

## What This Does

Automatically downloads torrents and uploads them to [FileMoon.sx](https://filemoon.sx/) for self-hosted streaming on your MonsterMunchers website.

## 3-Minute Setup

### 1️⃣ FileMoon FTP Credentials
Your FTP credentials are **already configured** in the `.env` file!

```
FTP Host: ftp.filemoon.sx
Username: spiedz
Password: o1t2fsv01k
```

(Get yours from https://filemoon.sx/account → FTP Upload section)

### 2️⃣ Install & Configure
```powershell
# Navigate to folder
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader

# Install dependencies
npm install

# Create config file
copy .env.example .env
```

Your `.env` is already configured with FileMoon FTP credentials:
```env
FILEMOON_FTP_HOST=ftp.filemoon.sx
FILEMOON_FTP_USER=spiedz
FILEMOON_FTP_PASSWORD=o1t2fsv01k
API_SECRET=monstermunchers_secret_2025
```

### 3️⃣ Start Service
```powershell
npm start
```

You should see:
```
✅ Configuration validated
🚀 FileMoon Uploader API running on port 3001
📊 Health check: http://localhost:3001/health
```

## Test It

### Add a video to queue
```powershell
curl -X POST http://localhost:3001/api/videos -H "Content-Type: application/json" -H "X-API-Key: your_api_secret" -d "{\"title\":\"Test Movie\",\"type\":\"movie\",\"tmdb_id\":12345,\"torrent_magnet\":\"magnet:?xt=urn:btih:YOUR_MAGNET_LINK\",\"torrent_hash\":\"info_hash_here\"}"
```

### Check status
```powershell
curl -H "X-API-Key: your_api_secret" http://localhost:3001/api/stats
```

## What Happens Next?

1. ⏳ **Service downloads** the torrent automatically
2. 📤 **Uploads via FTP** to FileMoon when download completes  
3. ⏰ **FileMoon syncs** the file (~5 minutes)
4. 🔗 **Embed URL** becomes available
5. ✅ **Stores URL** in database
6. 🎬 **Your website** can now stream the video!

**Note**: Use API key `monstermunchers_secret_2025` for authentication.

## Integrate with Streaming App

Add this to your video player to check for self-hosted videos:

```typescript
// Check if video is available on FileMoon
const checkSelfHosted = async (tmdbId: number, type: string) => {
  const res = await fetch(
    `http://localhost:3001/api/completed?tmdb_id=${tmdbId}&type=${type}`
  );
  const videos = await res.json();
  
  if (videos[0]) {
    // Add to player sources
    return {
      name: 'FileMoon (Self-Hosted)',
      embedUrl: videos[0].filemoon_embed_url,
      quality: '1080p',
      priority: 1 // Make it first option
    };
  }
};
```

## Next Steps

- ✅ Test with a small video first
- 📱 Create admin panel to manage uploads
- 🎬 Add popular content to queue
- 🚀 Integrate with your streaming app

## Need Help?

- **Full docs**: [README.md](./README.md)
- **Setup guide**: [SETUP_GUIDE.md](./SETUP_GUIDE.md)
- **Structure**: [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md)
- **FileMoon docs**: https://filemoon.sx/api

---

**⚠️ Legal Note**: Only upload content you have rights to distribute.

