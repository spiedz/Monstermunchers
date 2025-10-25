# SeekStreaming Integration Guide

## Overview
The FileMoon Uploader now supports **SeekStreaming** as the primary upload provider, with FileMoon as a fallback.

## Why SeekStreaming?
✅ **API-based uploads** - More reliable than FTP  
✅ **No connection limits** - No more "530 User connections limit reached"  
✅ **Better progress tracking** - Real-time upload progress  
✅ **Faster speeds** - Typically 2-5 MB/s  
✅ **Automatic token refresh** - Credentials are fetched automatically  

---

## Configuration

### Environment Variables
```env
# SeekStreaming Configuration
SEEKSTREAMING_API_KEY=65a98599584477089deab199

# Upload Provider Selection
UPLOAD_PROVIDER=seekstreaming       # Primary: 'seekstreaming' or 'filemoon'
FALLBACK_PROVIDER=filemoon          # Fallback if primary fails
```

### Current Settings
- **Primary Provider**: SeekStreaming
- **Fallback Provider**: FileMoon
- **API Key**: `65a98599584477089deab199`

---

## How It Works

### 1. **Fresh Credentials Every Upload**
The system automatically calls the SeekStreaming API to get:
- Fresh **Tus upload endpoint** (e.g., `https://shld.up-seekstreaming.com/upload/`)
- Fresh **access token** (valid for 2 hours)

```javascript
GET https://seekstreaming.com/api/v1/video/upload
Headers: api-token: 65a98599584477089deab199

Response:
{
  "tusUrl": "https://shld.up-seekstreaming.com/upload/",
  "accessToken": "RDBMc3BvM0dLS2JwS0JtUlYv..."
}
```

### 2. **Upload Process**
1. **Torrent downloads** to `server/torrents/`
2. **System fetches** fresh upload credentials from SeekStreaming
3. **File uploads** to SeekStreaming with progress tracking
4. **Video is processed** by SeekStreaming (converts to streaming format)
5. **Embed URL is generated** (e.g., `https://seekstreaming.com/e/abc123`)
6. **Database is updated** with video ID and embed URL
7. **Local files are deleted** (if `AUTO_DELETE_AFTER_UPLOAD=true`)

### 3. **Automatic Fallback**
If SeekStreaming upload fails, the system automatically tries FileMoon:
```
Primary: SeekStreaming ❌ Failed
Fallback: FileMoon ✅ Success
```

---

## API Endpoints Used

### 1. Get Upload Credentials
```http
GET /api/v1/video/upload
Headers: api-token: YOUR_API_KEY

Response:
{
  "tusUrl": "https://shld.up-seekstreaming.com/upload/",
  "accessToken": "TEMP_TOKEN_VALID_2H"
}
```

### 2. Get Video Info
```http
GET /api/v1/video/manage/{videoId}
Headers: api-token: YOUR_API_KEY

Response:
{
  "id": "abc123",
  "name": "My Video",
  "status": "Active",
  "size": 1234567890,
  ...
}
```

### 3. List All Videos
```http
GET /api/v1/video/manage
Headers: api-token: YOUR_API_KEY

Response:
{
  "data": [
    { "id": "abc123", "name": "Video 1", ... },
    { "id": "def456", "name": "Video 2", ... }
  ],
  "metadata": { "currentPage": 1, "total": 100, ... }
}
```

---

## Benefits vs FileMoon

| Feature | FileMoon (FTP) | SeekStreaming (API) |
|---------|---------------|---------------------|
| **Upload Method** | FTP (prone to connection issues) | API (more reliable) |
| **Connection Limits** | ❌ Limited (530 errors) | ✅ No limits |
| **Progress Tracking** | ⚠️ Basic | ✅ Real-time |
| **Upload Speed** | ~1-2 MB/s | ~2-5 MB/s |
| **Token Management** | Manual credentials | ✅ Auto-refresh |
| **Error Recovery** | Manual restart required | ✅ Automatic fallback |

---

## Monitoring

### Check System Status
```powershell
.\track.ps1
```

### Check Upload Logs
```powershell
ssh root@91.98.78.170 "pm2 logs filemoon-uploader --lines 50"
```

### Watch Live Uploads
```powershell
.\watch-uploads.ps1
```

---

## Troubleshooting

### Issue: "Access token expired"
**Solution**: This shouldn't happen! The system fetches fresh tokens for each upload. If you see this error:
1. Check your API key is correct: `SEEKSTREAMING_API_KEY=65a98599584477089deab199`
2. Restart the service: `ssh root@91.98.78.170 "pm2 restart filemoon-uploader --update-env"`

### Issue: "Upload failed"
**Solution**: Check logs for specific error:
```powershell
ssh root@91.98.78.170 "pm2 logs filemoon-uploader --err --lines 100"
```

Common errors:
- **401 Unauthorized**: API key is wrong
- **402 Insufficient balance**: Account needs funding
- **429 Rate limit exceeded**: Too many requests, wait a few minutes

### Issue: "Fallback to FileMoon every time"
**Solution**: SeekStreaming might be having issues. Check:
1. API key is valid
2. Account has sufficient balance
3. SeekStreaming status: [Check their status page]

---

## Switching Providers

### Use SeekStreaming as Primary (Current)
```env
UPLOAD_PROVIDER=seekstreaming
FALLBACK_PROVIDER=filemoon
```

### Use FileMoon as Primary
```env
UPLOAD_PROVIDER=filemoon
FALLBACK_PROVIDER=seekstreaming
```

### Use Only SeekStreaming (No Fallback)
```env
UPLOAD_PROVIDER=seekstreaming
FALLBACK_PROVIDER=
```

After changing, restart:
```bash
ssh root@91.98.78.170 "pm2 restart filemoon-uploader --update-env"
```

---

## Next Steps

1. **Monitor first few uploads** to ensure SeekStreaming is working correctly
2. **Check your balance** on SeekStreaming dashboard
3. **Disable FileMoon fallback** once confident (optional)

---

## Support

If you encounter issues:
1. Check logs: `pm2 logs filemoon-uploader --err --lines 100`
2. Check SeekStreaming API status
3. Verify API key is correct
4. Check account balance on SeekStreaming dashboard




