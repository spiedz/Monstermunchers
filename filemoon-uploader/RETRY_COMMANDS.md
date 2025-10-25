# 🔄 Upload Retry Commands

## Two Ways to Retry Uploads

### 1. **Resume Upload (Recommended)** ⚡
**Use when:** Upload got interrupted, you want to continue from where it left off

**Endpoint:** `POST /api/videos/:id/retry-upload`

**What it does:**
- ✅ Resumes from last progress (e.g., continues from 23%)
- ✅ Saves time and bandwidth
- ✅ Keeps partial file on server

**Command:**
```powershell
# Resume Interstellar from 23%
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7/retry-upload" `
                  -Method Post `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
```

**Response:**
```json
{
  "message": "Upload retry triggered (will resume from last progress)",
  "video": {
    "id": 7,
    "title": "interstellar",
    "status": "uploading",
    "upload_progress": 0.23263  // Resumes from 23%
  }
}
```

---

### 2. **Fresh Upload (From 0%)** 🔄
**Use when:** Partial file is corrupted, or you want to force a clean re-upload

**Endpoint:** `POST /api/videos/:id/retry-upload-fresh`

**What it does:**
- 🗑️  Deletes partial file on server
- 🔄 Starts upload from 0%
- ✅ Ensures clean, non-corrupted upload

**Command:**
```powershell
# Force fresh upload of Interstellar from 0%
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7/retry-upload-fresh" `
                  -Method Post `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
```

**Response:**
```json
{
  "message": "Fresh upload triggered (will restart from 0%)",
  "video": {
    "id": 7,
    "title": "interstellar",
    "status": "uploading",
    "upload_progress": 0  // Reset to 0%
  },
  "note": "The system will delete any partial file on the server and upload fresh"
}
```

---

## 📊 Comparison

| Feature | Resume Upload | Fresh Upload |
|---------|---------------|--------------|
| **Speed** | ⚡ Fast (continues from %) | 🐌 Slower (restarts from 0%) |
| **Bandwidth** | 💾 Efficient (only missing bytes) | 📤 Full upload needed |
| **Use Case** | Interrupted upload | Corrupted partial file |
| **Progress** | Continues from 23% → 100% | Restarts 0% → 100% |
| **Partial File** | ✅ Keeps & uses it | 🗑️ Deletes it |

---

## 🎯 When to Use Which?

### Use **Resume Upload** if:
- ✅ Service restarted mid-upload
- ✅ Network interruption
- ✅ FTP timeout
- ✅ Progress shows > 0% but upload stuck

### Use **Fresh Upload** if:
- ⚠️ Upload says "corrupted file" error
- ⚠️ Partial upload won't resume properly
- ⚠️ File size mismatch errors
- ⚠️ You want to be 100% sure it's a clean upload

---

## 📋 Examples

### Example 1: Quick Resume for Stuck Upload
```powershell
# Interstellar stuck at 45% - resume it
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7/retry-upload" `
                  -Method Post `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

# Result: Continues from 45% → 100%
```

### Example 2: Force Fresh Upload Due to Corruption
```powershell
# Upload corrupted at 78% - start fresh
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7/retry-upload-fresh" `
                  -Method Post `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

# Result: Deletes partial, uploads 0% → 100%
```

### Example 3: Batch Resume All Stuck Uploads
```powershell
# Resume all videos currently uploading
$videos = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos?status=uploading" `
                            -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

foreach ($video in $videos) {
    Write-Host "Resuming: $($video.title) from $(($video.upload_progress * 100).ToString('0.00'))%"
    
    Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/$($video.id)/retry-upload" `
                      -Method Post `
                      -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
}
```

### Example 4: Force Fresh Upload for All Failed
```powershell
# Fresh upload for all failed videos
$videos = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos?status=failed" `
                            -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

foreach ($video in $videos | Where-Object { $_.file_path }) {
    Write-Host "Fresh upload: $($video.title)"
    
    Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/$($video.id)/retry-upload-fresh" `
                      -Method Post `
                      -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
}
```

---

## 🔍 Verify It's Working

### Watch Resume in Action
```powershell
# Trigger resume
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7/retry-upload" `
                  -Method Post `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

# Watch logs
ssh root@91.98.78.170 "tail -f /root/.pm2/logs/filemoon-uploader-out.log | grep -E 'Resume|Found partial|FTP'"
```

**Expected output (Resume):**
```
🔄 Found partial upload: 1122.5 MB of 4824.4 MB
⚡ Resuming from 23.26%
📤 Uploading Interstellar.2014.1080p.mkv (resuming from byte 1177241600)...
```

### Watch Fresh Upload in Action
```powershell
# Trigger fresh upload
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7/retry-upload-fresh" `
                  -Method Post `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

# Watch logs
ssh root@91.98.78.170 "tail -f /root/.pm2/logs/filemoon-uploader-out.log | grep -E 'Fresh|Deleting|partial|FTP'"
```

**Expected output (Fresh):**
```
🗑️  Fresh upload requested - deleting partial file on server...
✅ Partial file deleted, starting fresh upload from 0%
📤 Uploading Interstellar.2014.1080p.mkv...
📤 Upload progress: 5.00%...
```

---

## 💡 Pro Tips

### 1. Check Progress First
```powershell
# See current progress before deciding
$video = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7" `
                           -Headers @{"X-API-Key"="monstermunchers_secret_2025"}

$progress = ($video.upload_progress * 100).ToString('0.00')
Write-Host "Current: $progress%"

if ($video.upload_progress -gt 0.5) {
    Write-Host "Use RESUME - more than 50% done!"
} else {
    Write-Host "Could use FRESH - less than 50% anyway"
}
```

### 2. Create Shortcut Functions
```powershell
# Add to your PowerShell profile
function Resume-Upload {
    param([int]$VideoId)
    Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/$VideoId/retry-upload" `
                      -Method Post `
                      -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
}

function Fresh-Upload {
    param([int]$VideoId)
    Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/$VideoId/retry-upload-fresh" `
                      -Method Post `
                      -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
}

# Usage:
Resume-Upload 7      # Resume Interstellar
Fresh-Upload 7       # Fresh upload Interstellar
```

### 3. Smart Retry Decision
```powershell
function Smart-Retry {
    param([int]$VideoId)
    
    $video = Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/$VideoId" `
                               -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
    
    if ($video.error_message -match "corrupt|invalid|mismatch") {
        Write-Host "⚠️  Error suggests corruption - using FRESH upload"
        Fresh-Upload $VideoId
    } else {
        Write-Host "✅ Normal interruption - using RESUME"
        Resume-Upload $VideoId
    }
}
```

---

## 🆘 Troubleshooting

### Problem: Resume not working
**Symptoms:** Still starts from 0% even with retry-upload

**Solution:** Use fresh upload instead:
```powershell
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos/7/retry-upload-fresh" `
                  -Method Post `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
```

### Problem: Fresh upload keeps failing
**Symptoms:** Fresh upload fails repeatedly

**Possible causes:**
1. Disk space full on server
2. FTP credentials expired
3. Network issues

**Check:**
```bash
# Check disk space
ssh root@91.98.78.170 "df -h /"

# Check FTP credentials (should return success)
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/filemoon/test" `
                  -Headers @{"X-API-Key"="monstermunchers_secret_2025"}
```

---

## 📚 Summary

**Default behavior (automatic):**
- ✅ System automatically resumes from last progress

**Manual commands:**
- `retry-upload` → Resume from last % (recommended)
- `retry-upload-fresh` → Force restart from 0%

**Use resume 95% of the time, fresh only when needed!** ⚡



