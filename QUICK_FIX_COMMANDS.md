# Quick Fix Commands - Auto-Discovery Bug

## **One-Line Fix (Copy & Paste)**

```bash
ssh root@91.98.78.170 'pm2 stop filemoon-uploader && cd /opt/filemoon-uploader && wget -O src/tvShowHelper.js https://pastebin.com/raw/YOUR_PASTEBIN_ID && python3 -c "
import sqlite3
conn = sqlite3.connect(\"server/database/videos.db\")
cursor = conn.cursor()
cursor.execute(\"UPDATE videos SET type='movie', status='queued', season=NULL, episode=NULL, error_message=NULL WHERE status='failed' AND error_message LIKE '%episode created before season pack%'\")
print(f\"Fixed {cursor.rowcount} videos\")
conn.commit()
conn.close()
" && find server/torrents -type f -mtime +1 -delete && pm2 restart filemoon-uploader && pm2 logs filemoon-uploader --lines 30'
```

---

## **Step-by-Step Commands**

### **Connect to VPS**
```bash
ssh root@91.98.78.170
```

### **Stop Service**
```bash
pm2 stop filemoon-uploader
```

### **Fix Database**
```bash
cd /opt/filemoon-uploader
python3 << 'EOF'
import sqlite3
conn = sqlite3.connect("server/database/videos.db")
cursor = conn.cursor()

# Fix incorrect type detection
cursor.execute("""
    UPDATE videos 
    SET type = 'movie', 
        status = 'queued', 
        season = NULL, 
        episode = NULL, 
        error_message = NULL,
        download_progress = 0,
        upload_progress = 0
    WHERE status = 'failed' 
      AND error_message LIKE '%episode created before season pack%'
""")

fixed = cursor.rowcount
print(f"✅ Fixed {fixed} videos")

conn.commit()
conn.close()
EOF
```

### **Clean Disk**
```bash
# Delete old completed downloads
find /opt/filemoon-uploader/server/torrents -type f -mtime +1 -delete
find /opt/filemoon-uploader/server/torrents -type d -empty -delete

# Check free space
df -h /opt
```

### **Update Code** (Manual)
Edit `src/tvShowHelper.js` and change:
```javascript
// Line 61 - OLD
return /S\d+E\d+/i.test(title);

// Line 61 - NEW
return /\bS\d+E\d+\b/i.test(title);
```

### **Restart Service**
```bash
pm2 restart filemoon-uploader
pm2 logs filemoon-uploader --lines 50
```

---

## **Verification Commands**

### **Check Fixed Videos**
```bash
sqlite3 /opt/filemoon-uploader/server/database/videos.db << 'EOF'
SELECT id, title, type, status 
FROM videos 
WHERE (title LIKE '%Songs%' OR title LIKE '%Carry-On%' OR title LIKE '%Beetlejuice%')
  AND id > 1700
LIMIT 20;
EOF
```

### **Check Queue Status**
```bash
sqlite3 /opt/filemoon-uploader/server/database/videos.db << 'EOF'
SELECT status, COUNT(*) as count 
FROM videos 
GROUP BY status;
EOF
```

### **Check Disk Usage**
```bash
du -sh /opt/filemoon-uploader/server/torrents/
df -h /opt
```

### **Watch Logs**
```bash
pm2 logs filemoon-uploader --lines 100 --raw | grep -E "(Songs|Carry-On|Beetlejuice|type.*movie|type.*tv)"
```

---

## **Test Single Movie**

```bash
curl -X POST http://91.98.78.170:3001/api/videos \
  -H "Content-Type: application/json" \
  -H "X-API-Key: monstermunchers_secret_2025" \
  -d '{
    "title": "9 Songs",
    "tmdb_id": 12116,
    "type": "movie",
    "priority": 10
  }'
```

**Expected Response**:
```json
{
  "id": 1850,
  "message": "Video added to queue",
  "video": {
    "id": 1850,
    "title": "9 Songs",
    "type": "movie",  // ✅ Should be 'movie', not 'tv'
    "status": "queued"
  }
}
```

---

## **Emergency: Delete All Failed**

⚠️ **CAUTION**: This deletes ALL failed videos. Use only if needed.

```bash
sqlite3 /opt/filemoon-uploader/server/database/videos.db << 'EOF'
DELETE FROM videos WHERE status = 'failed';
SELECT changes() as deleted;
EOF
```

---

## **Retry All Failed Videos**

```bash
curl -X POST http://91.98.78.170:3001/api/videos/retry-all-failed \
  -H "X-API-Key: monstermunchers_secret_2025"
```

---

## **Check Auto-Discovery Status**

```bash
cat /opt/filemoon-uploader/auto-discovery-config.json
```

**Disable if causing issues**:
```bash
echo '{"enabled": false}' > /opt/filemoon-uploader/auto-discovery-config.json
```

---

## **Monitor in Real-Time**

```bash
# Watch queue processing
watch -n 2 'curl -s http://91.98.78.170:3001/api/stats -H "X-API-Key: monstermunchers_secret_2025" | jq'

# Watch logs with grep
pm2 logs filemoon-uploader --raw | grep -E "(Added|Failed|type=|Songs)"
```

---

## **Disk Space Emergency**

If disk is **>95% full**:

```bash
# Delete ALL local downloads (they're on SeekStreaming already)
rm -rf /opt/filemoon-uploader/server/torrents/*
rm -rf /opt/filemoon-uploader/server/season-packs/*

# Restart
pm2 restart filemoon-uploader
```

---

## **Quick Status Check**

```bash
echo "=== Service Status ==="
pm2 status filemoon-uploader

echo -e "\n=== Queue Stats ==="
curl -s http://91.98.78.170:3001/api/stats -H "X-API-Key: monstermunchers_secret_2025" | jq '.queued, .downloading, .uploading, .completed, .failed'

echo -e "\n=== Disk Usage ==="
df -h /opt | grep -E "Filesystem|/opt"

echo -e "\n=== Recent Logs ==="
pm2 logs filemoon-uploader --lines 5 --nostream
```

---

**Save this file for quick reference!**
