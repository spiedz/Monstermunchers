# 🔧 Troubleshooting Guide

## Common Issues and Solutions

---

## Issue 1: Torrent Disappears from ruTorrent but Shows Downloading

### 🔍 **What's Happening:**
The torrent is removed from ruTorrent immediately after download completes (by design for DMCA protection), but the VPS → SeekStreaming transfer takes time.

### ✅ **This is Normal!**
Our system:
1. Downloads torrent on seedbox ⬇️
2. **Immediately removes torrent** (stops seeding for safety) 🛑
3. Transfers file from seedbox to VPS 📥
4. Shows "downloading" during transfer
5. Then uploads to SeekStreaming 📤

### 📊 **Check Real Status:**
```bash
# On VPS
cd /root/filemoon-uploader
node check-status.js
```

This will show:
- Current progress percentage
- Whether file is transferring or uploading
- Recent activity logs

---

## Issue 2: Duplicate Videos (e.g., Spider-Man uploaded 3 times)

### 🔍 **Why This Happens:**
1. **Duplicate detection not working** - Multiple adds before first completed
2. **Retry mechanism** - Failed uploads getting re-added
3. **Manual re-adds** - Adding same movie multiple times
4. **Old database entries** - From before fresh reset

### ✅ **Fix It:**
```bash
# On VPS
cd /root/filemoon-uploader
node remove-duplicates.js
```

This will:
- Find all duplicate titles
- Keep the best copy (completed > uploading > downloading)
- Delete the rest
- Show what was removed

### 🛡️ **Prevention:**
Our system now has duplicate detection, but it only checks **TMDB ID**. If you add:
- ❌ "Spider-Man No Way Home" (no TMDB ID) → Added
- ❌ "Spider-Man: No Way Home" (no TMDB ID) → Added again (different title string)
- ✅ Title with TMDB ID 634649 → Duplicate detected and blocked

**Solution:** Always add movies with TMDB IDs from the bulk JSON!

---

## Issue 3: Videos Stuck in "Downloading" Status

### 🔍 **Possible Causes:**
1. Torrent not found on seedbox
2. Network issue between seedbox and VPS
3. File transfer interrupted
4. Seedbox out of space

### ✅ **Check Status:**
```bash
node check-status.js
```

Look for recent logs like:
- `SEEDBOX_START` - Started downloading on seedbox
- `SEEDBOX_COMPLETE` - Download finished on seedbox
- `SEEDBOX_TRANSFER` - Transferring from seedbox to VPS

### ✅ **Check Seedbox:**
1. Log into Ultra.cc control panel
2. Open ruTorrent
3. Check if torrent exists:
   - **Still there?** - Wait for it to finish
   - **Not there?** - System removed it after completion
4. Check seedbox disk space

### ✅ **Reset Stuck Video:**
If truly stuck (no progress for 30+ minutes):
```bash
# Reset to queued status
node reset-video.js <VIDEO_ID>
```

---

## Issue 4: Torrent Search Failing

### 🔍 **Symptoms:**
- "No torrents found" errors
- Videos failing immediately after being added

### ✅ **Check Jackett:**
```bash
# Test Jackett connection
curl -s "https://spiedz.moon.usbx.me/jackett/api/v2.0/indexers/all/results?apikey=9qfjrf26vvbv3mhjttoqutnqmp4x0vf7&Query=The+Matrix" | head -20
```

Should return JSON with results.

If not working:
1. Check Jackett is running on seedbox
2. Verify API key is correct in `.env`
3. Check indexers are configured in Jackett

---

## Issue 5: Upload to SeekStreaming Failing

### 🔍 **Symptoms:**
- Videos complete download but fail to upload
- "FTP connection failed" errors

### ✅ **Check API Token:**
```bash
# Verify token is set
grep SEEKSTREAMING_API_TOKEN /root/filemoon-uploader/.env
```

Should show: `SEEKSTREAMING_API_TOKEN=65a98599584477089deab199`

If missing, add it:
```bash
echo 'SEEKSTREAMING_API_TOKEN=65a98599584477089deab199' >> .env
pm2 restart filemoon-uploader
```

---

## Useful Commands

### Check Current Status:
```bash
node check-status.js
```

### Remove Duplicates:
```bash
node remove-duplicates.js
```

### Fix Video Titles on SeekStreaming:
```bash
node fix-video-titles.js
```

### View Live Logs:
```bash
pm2 logs filemoon-uploader --lines 50
```

### Restart Service:
```bash
pm2 restart filemoon-uploader
```

### Check Queue:
Open in browser: http://91.98.78.170:3001/queue

---

## Understanding the Pipeline

### Normal Flow:
```
1. QUEUED           ⏳ Waiting to start
   ↓
2. DOWNLOADING      📥 Torrent on seedbox → Transfer to VPS
   ↓
3. UPLOADING        📤 VPS → SeekStreaming
   ↓
4. COMPLETED        ✅ Available to watch
```

### Time Estimates:
- **Seedbox download:** 5-30 minutes (depends on seeders)
- **Seedbox → VPS transfer:** 5-15 minutes (depends on file size)
- **VPS → SeekStreaming:** 10-30 minutes (depends on file size)

**Total:** 20-75 minutes per movie

---

## When to Worry

### ✅ Normal (Don't Worry):
- Torrent disappears from ruTorrent after download
- "Downloading" status for 30-60 minutes
- Progress updates slowly
- Videos transcoding on SeekStreaming

### ⚠️ Needs Attention:
- Same video stuck in "downloading" for 2+ hours
- Multiple failed uploads
- No progress logs for 1+ hour
- Duplicates appearing

### 🚨 Critical Issues:
- Service crashed (check with `pm2 status`)
- Seedbox full (check Ultra.cc dashboard)
- API token invalid
- No new videos processing at all

---

## Getting Help

### Check These First:
1. `node check-status.js` - Overall status
2. `pm2 logs filemoon-uploader --lines 100` - Recent logs
3. `pm2 status` - Service running?
4. Ultra.cc dashboard - Seedbox issues?
5. http://91.98.78.170:3001/queue - Web interface

### Collect This Info:
- Video ID having issues
- Last 50 lines of logs
- Status from check-status.js
- What you were trying to do

---

**Last Updated:** October 11, 2025  
**System Status:** ✅ Operational


