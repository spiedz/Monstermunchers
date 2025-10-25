# 🔄 Upload Resume & Retry Fail-Safes

## What Was Implemented

You're absolutely right - **Interstellar broke during upload when we restarted**. I've now implemented **comprehensive FTP resume + retry fail-safes** to prevent this from happening again.

---

## 🛡️ New Fail-Safes

### 1. **FTP Resume Capability** ✅

The system now **automatically resumes interrupted uploads** from where they left off.

**How it works:**
1. When an upload starts, it checks if the file already exists on SeekStreaming's FTP server
2. If it finds a partial upload, it calculates how much has been uploaded
3. It resumes from that exact byte position instead of starting over
4. Progress is preserved across service restarts

**Example:**
```
Interstellar upload at 23% → Service restart → Resumes from 23%, not 0%
```

**Technical Implementation:**
```javascript
// Check if file exists on FTP server
remoteFileSize = await client.size(fileName);

if (remoteFileSize > 0 && remoteFileSize < fileSize) {
  console.log(`🔄 Found partial upload: ${remoteFileSize} of ${fileSize} bytes`);
  console.log(`⚡ Resuming from ${(remoteFileSize / fileSize * 100).toFixed(2)}%`);
  
  // Resume upload using FTP APPEND command
  await client.appendFrom(filePath, fileName, { startAt: remoteFileSize });
}
```

---

### 2. **Smart Retry Logic** ✅

Failed uploads now intelligently retry **without losing progress**.

**Old behavior:**
- Upload fails → Resets to 0% → Starts over from scratch ❌

**New behavior:**
- Upload fails → Preserves progress % → Resumes from that point ✅

**Technical Implementation:**
```javascript
if (video.file_path && video.download_progress === 1) {
  // Failed during upload - resume upload (keep upload_progress for FTP resume)
  updateVideoStatus(video.id, 'uploading', {
    error_message: null
    // Keep upload_progress - FTP resume will use this!
  });
} else {
  // Failed during download - restart from scratch
  updateVideoStatus(video.id, 'queued', {
    error_message: null,
    download_progress: 0,
    upload_progress: 0
  });
}
```

---

### 3. **Manual Retry Endpoint** ✅

If a video gets stuck, you can manually trigger a retry **without losing progress**.

**API Endpoint:**
```
POST http://91.98.78.170:3001/api/videos/:id/retry-upload
Header: X-API-Key: monstermunchers_secret_2025
```

**PowerShell Example:**
```powershell
# Retry stuck upload for video ID 7 (Interstellar)
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7/retry-upload" `
                  -Method Post `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
```

**Response:**
```json
{
  "message": "Upload retry triggered",
  "video": {
    "id": 7,
    "title": "interstellar",
    "status": "uploading",
    "upload_progress": 0.23263,  // Preserves progress!
    ...
  }
}
```

---

### 4. **Automatic Retry Service** ✅

The system **automatically retries** failed videos every 5 minutes.

**Configuration:**
```bash
# .env file
RETRY_MAX_ATTEMPTS=3                  # Try up to 3 times
RETRY_AFTER_MINUTES=5                 # Wait 5 minutes between retries
```

**How it works:**
- Every 5 minutes, checks for failed videos
- If a video failed < 3 times, it retries
- For upload failures, it resumes from last known progress
- For download failures, it starts fresh

**Status Messages:**
```
🔄 Retrying failed video: Interstellar (Attempt 2/3)
   ℹ️  Failed during upload at 45.23% - will resume
✅ Video Interstellar added back to queue
```

---

### 5. **Upload Progress Persistence** ✅

Upload progress is **saved to database** continuously.

**Before:**
- Progress only in memory → Lost on restart ❌

**After:**
- Progress saved every 5% → Persists across restarts ✅

**Database tracking:**
```json
{
  "id": 7,
  "title": "Interstellar",
  "status": "uploading",
  "download_progress": 1.0,
  "upload_progress": 0.2326,  // Saved in DB
  "file_path": "server/torrents/Interstellar.2014.1080p.mkv",
  "retry_count": 0,
  "max_retries": 3
}
```

---

### 6. **Connection Loss Recovery** ✅

If FTP connection drops mid-upload, the system **automatically reconnects and resumes**.

**Scenarios covered:**
- Service restart → Resume from last progress ✅
- FTP timeout → Reconnect and resume ✅
- Network interruption → Retry and resume ✅
- Duplicate upload attempt → Skip if already complete ✅

---

## 🔍 How to Monitor Resume Activity

### Check if a Video Will Resume

```powershell
# Get video details
$video = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7" `
                           -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

Write-Host "Status: $($video.status)"
Write-Host "Upload Progress: $(($video.upload_progress * 100).ToString('0.00'))%"
Write-Host "File Path: $($video.file_path)"
```

If `status = "uploading"` and `upload_progress > 0`, it will resume!

### Watch Resume in Real-Time

```powershell
# Watch logs for resume activity
ssh root@91.98.78.170 "tail -f /root/.pm2/logs/filemoon-uploader-out.log | grep -E '(Resume|Found partial|FTP|uploading)'"
```

**You'll see:**
```
🔄 Found partial upload: 1122.5 MB of 4824.4 MB
⚡ Resuming from 23.26%
📤 Uploading Interstellar.2014.1080p.mkv (resuming from byte 1177241600)...
📤 Upload progress: 25.00% (1206.1 MB / 4824.4 MB)
📤 Upload progress: 30.00% (1447.3 MB / 4824.4 MB)
...
```

### Check System-Wide Stats

```powershell
$stats = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/stats" `
                           -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

Write-Host "Uploading: $($stats.uploading)"
Write-Host "Failed: $($stats.failed)"
```

---

## 🧪 Testing the Resume Feature

### Scenario 1: Service Restart During Upload

1. **Start an upload:**
   ```
   Video uploading at 30%
   ```

2. **Restart service:**
   ```bash
   ssh root@91.98.78.170 "pm2 restart filemoon-uploader"
   ```

3. **Check logs:**
   ```bash
   ssh root@91.98.78.170 "tail -30 /root/.pm2/logs/filemoon-uploader-out.log | grep 'Resume'"
   ```

4. **Expected result:**
   ```
   🔄 Found partial upload: resuming from 30%
   ✅ Upload continued from 30% instead of restarting
   ```

### Scenario 2: Manual Retry of Stuck Upload

1. **Upload gets stuck:**
   ```
   Status: uploading
   Progress: 15%
   (No movement for 10 minutes)
   ```

2. **Trigger manual retry:**
   ```powershell
   Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7/retry-upload" `
                     -Method Post `
                     -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
   ```

3. **Expected result:**
   ```
   Upload retries from 15%, not 0%
   ```

### Scenario 3: Automatic Retry After Failure

1. **Upload fails:**
   ```
   Error: FTP connection timeout
   Status: failed
   Upload Progress: 40% (preserved)
   ```

2. **Wait 5 minutes** (automatic retry service runs)

3. **Check status:**
   ```powershell
   Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7" `
                     -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
   ```

4. **Expected result:**
   ```
   Status: uploading
   Upload Progress: 40% (preserved)
   Retry Count: 1/3
   ```

---

## 📋 Current Status

### Interstellar Upload

**Before fix:**
- Status: `uploading`
- Progress: `23.26%`
- Problem: ❌ Would restart from 0% on retry

**After fix:**
- Status: `uploading`
- Progress: `23.26%` (preserved)
- Solution: ✅ Will resume from 23.26% automatically

### System Status

```
Total Videos: 5
✅ Completed: 2 (Toy Story, Rick & Morty S08E06)
⬇️  Downloading: 2 (Ratatouille, Godfather Part II)
📤 Uploading: 1 (Interstellar - will resume from 23%)
❌ Failed: 0
```

---

## ⚙️ Configuration Options

Add these to your `.env` file to customize retry behavior:

```bash
# Retry Settings
RETRY_MAX_ATTEMPTS=3                  # Max retry attempts per video
RETRY_AFTER_MINUTES=5                 # Wait time between retries

# Upload Settings
UPLOAD_TIMEOUT_MINUTES=60             # FTP upload timeout
UPLOAD_CHUNK_SIZE_MB=10               # Track progress every X MB

# Auto-delete after successful upload
AUTO_DELETE_AFTER_UPLOAD=true         # Clean up disk space
```

---

## 🎯 Benefits

1. **Save Time**: No more re-uploading from 0%
2. **Save Bandwidth**: Only upload missing bytes
3. **Reliability**: Survive service restarts and network issues
4. **Automatic**: No manual intervention needed
5. **Transparency**: Full progress tracking in logs and database

---

## 💡 Pro Tips

### 1. Monitor Upload Progress

Create a PowerShell script to watch Interstellar:
```powershell
# watch-interstellar.ps1
while ($true) {
    $video = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7" `
                               -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
    
    $progress = ($video.upload_progress * 100).ToString('0.00')
    $status = $video.status
    
    Write-Host "[$([DateTime]::Now.ToString('HH:mm:ss'))] Interstellar: $status - $progress%" -ForegroundColor Cyan
    
    if ($video.status -eq "completed") {
        Write-Host "✅ COMPLETE!" -ForegroundColor Green
        break
    }
    
    Start-Sleep -Seconds 10
}
```

### 2. Force Resume for All Stuck Uploads

```powershell
# Get all uploading videos
$videos = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos?status=uploading" `
                            -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

foreach ($video in $videos) {
    Write-Host "Retrying: $($video.title)"
    Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/$($video.id)/retry-upload" `
                      -Method Post `
                      -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
}
```

### 3. Check for Videos That Need Retry

```powershell
# Find videos that failed during upload (have file but failed status)
$videos = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos" `
                            -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

$needsRetry = $videos | Where-Object { 
    $_.status -eq "failed" -and 
    $_.file_path -ne $null -and 
    $_.retry_count -lt $_.max_retries 
}

Write-Host "Videos that can be retried: $($needsRetry.Count)"
$needsRetry | Format-Table id, title, upload_progress, retry_count
```

---

## ❓ FAQ

### Q: Will my progress be lost if I restart the service?
**A:** No! Upload progress is saved to the database every 5%. When the service restarts, it resumes from the last saved progress.

### Q: What if the upload fails 3 times?
**A:** After 3 failed attempts, the video is marked as "failed" permanently. You can manually reset it or increase `RETRY_MAX_ATTEMPTS` in `.env`.

### Q: How do I check if resume is working?
**A:** Watch the logs: `ssh root@91.98.78.170 "tail -f /root/.pm2/logs/filemoon-uploader-out.log"`. You'll see messages like "🔄 Found partial upload" and "⚡ Resuming from X%".

### Q: Can I manually resume a stuck upload?
**A:** Yes! Use the `/api/videos/:id/retry-upload` endpoint (see examples above).

### Q: Will this work for downloads too?
**A:** Downloads already had resume capability (WebTorrent handles this automatically). This update focuses on **upload resume**, which was missing.

---

## ✅ Summary

**Problem:**  
Interstellar's upload broke at 23% when we restarted the service, and it would have restarted from 0%.

**Solution:**  
Implemented comprehensive FTP resume + retry fail-safes:
1. ✅ FTP resume from exact byte position
2. ✅ Upload progress persistence in database
3. ✅ Smart retry logic that preserves progress
4. ✅ Manual retry endpoint for stuck uploads
5. ✅ Automatic retry service every 5 minutes
6. ✅ Connection loss recovery

**Result:**  
Uploads can now survive service restarts, network interruptions, and FTP timeouts without losing progress. Interstellar will resume from 23%, not 0%!

---

**Next:** Watch the dashboard to see Interstellar automatically resume and complete! 🚀



