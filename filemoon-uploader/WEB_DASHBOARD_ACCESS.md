# 🌐 FileMoon Uploader Web Dashboard

## Access Information

### **Live Dashboard URL:**
```
http://91.98.78.170:3001/
```

### **API Endpoint:**
```
http://91.98.78.170:3001/api
```

---

## Features

✅ **Real-time Statistics**
- Total videos tracked
- Videos in queue
- Active downloads
- Active uploads
- Completed uploads
- Failed uploads

✅ **Active Downloads Monitor**
- Live progress bars
- Download speed
- File size
- ETA

✅ **Completed Videos List**
- Video titles
- Embed URLs (clickable)
- Status indicators

✅ **Auto-refresh**
- Updates every 1 second
- Cache-busting enabled
- Real-time data

---

## Quick Test

**From your browser:**
1. Open: `http://91.98.78.170:3001/`
2. You should see:
   - Rick and Morty S08E06 ✅ Completed
   - Toy Story 📥 Downloading

**From command line:**
```bash
curl http://91.98.78.170:3001/api/stats
```

---

## Troubleshooting

### If dashboard is not accessible:

**1. Check if service is running:**
```bash
ssh root@91.98.78.170 "pm2 status filemoon-uploader"
```

**2. Check logs:**
```bash
ssh root@91.98.78.170 "pm2 logs filemoon-uploader --lines 50"
```

**3. Restart service:**
```bash
ssh root@91.98.78.170 "pm2 restart filemoon-uploader"
```

**4. Check port is open:**
```bash
ssh root@91.98.78.170 "netstat -tlnp | grep 3001"
```

---

## API Endpoints

All endpoints require header: `X-API-Key: monstermunchers_secret_2025`

### **GET /health**
```bash
curl http://91.98.78.170:3001/health
```

### **GET /api/stats**
```bash
curl http://91.98.78.170:3001/api/stats \
  -H "X-API-Key: monstermunchers_secret_2025"
```

### **GET /api/videos**
```bash
curl http://91.98.78.170:3001/api/videos \
  -H "X-API-Key: monstermunchers_secret_2025"
```

### **GET /api/videos/:id**
```bash
curl http://91.98.78.170:3001/api/videos/1 \
  -H "X-API-Key: monstermunchers_secret_2025"
```

### **POST /api/videos**
```bash
curl -X POST http://91.98.78.170:3001/api/videos \
  -H "X-API-Key: monstermunchers_secret_2025" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Movie Name",
    "type": "movie",
    "torrent_magnet": "magnet:?xt=urn:btih:...",
    "torrent_hash": "HASH",
    "priority": 10
  }'
```

---

## Security Note

⚠️ **The dashboard is publicly accessible on port 3001**

If you want to restrict access:

1. **Use firewall rules** (recommended)
2. **Add basic auth** (requires code changes)
3. **Use nginx reverse proxy with auth** (recommended for production)

---

## Screenshots

The dashboard shows:
- 📊 Stats cards at the top
- 📥 Active downloads with progress bars
- ✅ Completed videos with embed URLs
- 🔄 Auto-refreshing data every second



