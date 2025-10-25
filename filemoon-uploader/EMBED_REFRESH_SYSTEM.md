# 🔄 Embed URL Refresh System

## Overview

The FileMoon Uploader now uses a **two-stage completion system** to keep the queue moving fast while ensuring accurate embed URLs.

## How It Works

### Stage 1: Immediate Completion (Upload Finishes)
1. Video downloads via torrent
2. Uploads to FileMoon via FTP
3. **Marked as "completed" immediately** with a temporary file code
4. Queue moves to next video

**⏱️ Time:** Instant after FTP upload

### Stage 2: Background Refresh (Automatic)
1. Background job runs **every 5 minutes**
2. Checks all recently completed videos (last 24 hours)
3. Queries FileMoon API for real file codes
4. **Automatically updates** database when file codes are ready

**⏱️ Time:** 5-30 minutes after upload (depends on FileMoon processing)

---

## Why This Approach?

### ❌ Old System (Blocking)
- Waited up to 10 minutes after upload
- Blocked queue processing
- Could only process ~6 videos/hour
- Videos stuck if FileMoon was slow

### ✅ New System (Non-Blocking)
- Completes immediately
- Queue keeps moving
- Can process **unlimited videos/hour**
- Background job fixes URLs automatically
- No manual intervention needed

---

## For Developers

### Monitoring

Check embed refresh service logs:
```bash
ssh root@YOUR_SERVER_IP
pm2 logs filemoon-uploader | grep "embed\|refresh"
```

### Manual Refresh

If you need to force a refresh for a specific video:
```bash
POST /api/videos/:id/refresh-embed
Headers: X-API-Key: your_api_key
```

### Configuration

Background service settings in `src/embedRefreshService.js`:
- **Check Interval**: 5 minutes (configurable)
- **Max Age**: 24 hours (only checks recent videos)
- **API Delay**: 2 seconds between API calls

---

## Web App Integration

Your web app can fetch videos immediately after completion. The embed URLs will be:
1. **Initially**: Temporary file codes (usually work, but not guaranteed)
2. **After 5-30 min**: Real file codes from FileMoon API (guaranteed to work)

**Recommendation**: Use the temporary URLs immediately, and implement a client-side fallback if a video doesn't play (rare case).

### API Endpoints

```javascript
// Get all completed videos
GET /api/completed

// Check single video
GET /api/check-available/:tmdb_id

// Both return embed URLs (temporary or real, depending on timing)
```

---

## Benefits

✅ **Fast Queue Processing** - No blocking  
✅ **Automatic Updates** - No manual refresh needed  
✅ **Scalable** - Can handle 100+ videos  
✅ **Reliable** - Background job retries automatically  
✅ **User-Friendly** - Videos available immediately  

---

## Technical Details

### Background Job
- File: `src/embedRefreshService.js`
- Started automatically with main service
- Uses `/api/file/list` and `/api/file/info` endpoints
- Searches by filename and file code
- Updates database silently

### Database
- `completed_at` timestamp tracks when video finished
- `filemoon_id` is temporary initially, then updated to real code
- `filemoon_embed_url` automatically reconstructed when code updates
- Logs include "EMBED_UPDATED" events

### Rate Limiting
- 2-second delay between API calls
- Only checks videos from last 24 hours
- Runs every 5 minutes (configurable)

---

## Troubleshooting

**Q: Videos show temporary embed URLs after 1 hour?**  
A: Check if FileMoon API key is valid. Check logs for API errors.

**Q: Background job not running?**  
A: Check `pm2 logs filemoon-uploader` for errors. Ensure service restarted after update.

**Q: Need to refresh all videos manually?**  
A: Use `.\bulk-refresh-embeds.ps1` script from local machine.

---

## Summary

This system gives you the **best of both worlds**:
- **Speed**: Videos complete instantly, queue never blocks
- **Accuracy**: Real embed URLs updated automatically within minutes

No configuration needed - it just works! 🚀




