# Deployment Checklist

## 🚀 Before You Deploy

### 1. Configure `.env` File
Create a `.env` file with your credentials:

```env
# === REQUIRED ===
FILEMOON_FTP_USER=your_ftp_username
FILEMOON_FTP_PASSWORD=your_ftp_password
FILEMOON_API_KEY=your_api_key
JACKETT_URL=http://localhost:9117
JACKETT_API_KEY=your_jackett_api_key

# === RECOMMENDED ===
AUTO_DELETE_AFTER_UPLOAD=true
PREFER_QUALITY=1080p
MAX_FILE_SIZE_GB=15
MIN_SEEDERS=5

# === OPTIONAL ===
DISCORD_WEBHOOK_URL=your_discord_webhook
TMDB_API_KEY=your_tmdb_api_key
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Test Locally
```bash
npm start
```

Test endpoints:
- Health: `http://localhost:3001/health`
- Stats: `http://localhost:3001/api/stats`

---

## 📦 Deploy to Server

### Option 1: Quick Deploy (PowerShell)
```powershell
.\deploy.ps1 -ServerIP 91.98.78.170 -ServerUser root
```

### Option 2: Manual Deploy

1. **Upload Files**
```bash
scp -r ./* root@91.98.78.170:~/filemoon-uploader/
```

2. **SSH to Server**
```bash
ssh root@91.98.78.170
```

3. **Install & Start**
```bash
cd ~/filemoon-uploader
npm install
pm2 start src/index.js --name filemoon-uploader
pm2 save
```

---

## ✅ Post-Deployment Checks

### 1. Service Running?
```bash
pm2 status
```

### 2. Check Logs
```bash
pm2 logs filemoon-uploader
```

### 3. Test API
```bash
curl http://localhost:3001/health
```

### 4. Test from Local Machine
```powershell
.\status.ps1
```

---

## 🔧 Configuration Tips

### For Production
```env
NODE_ENV=production
AUTO_DELETE_AFTER_UPLOAD=true
ENABLE_SCHEDULE=true
SCHEDULE_START_HOUR=2
SCHEDULE_END_HOUR=8
```

### For Testing
```env
NODE_ENV=development
AUTO_DELETE_AFTER_UPLOAD=false
MAX_FILE_SIZE_GB=5
```

---

## 📊 Monitoring

### PowerShell Scripts
```powershell
# View status
.\status.ps1

# Search and add
.\search-and-add-remote.ps1

# Manage videos
.\manage-remote.ps1
```

### API Endpoints
```bash
GET  /api/stats       # Statistics
GET  /api/videos      # All videos
GET  /api/config      # Current config
GET  /api/schedule    # Schedule status
POST /api/cleanup     # Trigger cleanup
```

---

## 🐛 Common Issues

### Service Won't Start
- Check `.env` file exists
- Verify all required vars are set
- Check port 3001 is available

### No Torrents Found
- Verify Jackett is running
- Check Jackett indexers configured
- Lower `MIN_SEEDERS` setting

### Files Not Deleting
- Verify `AUTO_DELETE_AFTER_UPLOAD=true`
- Check file permissions
- Trigger manual cleanup: `POST /api/cleanup`

### Downloads Not Starting
- Check schedule: `GET /api/schedule`
- Verify not paused: `GET /api/videos/:id`
- Check retry count not exceeded

---

## 🔄 Updates & Maintenance

### Update Code
```bash
# Stop service
pm2 stop filemoon-uploader

# Update files (upload new code)

# Restart
pm2 restart filemoon-uploader
```

### Backup Database
```bash
cp ~/filemoon-uploader/server/database/videos.json ~/backup/
```

### Clean Old Files
```bash
curl -X POST http://localhost:3001/api/cleanup \
  -H "X-API-Key: monstermunchers_secret_2025"
```

---

## 📱 Notifications Setup

### Discord Webhook
1. Go to Discord Server Settings
2. Integrations → Webhooks
3. Create New Webhook
4. Copy URL
5. Add to `.env`:
   ```env
   DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
   ```

### TMDB Integration
1. Sign up at https://www.themoviedb.org/
2. Settings → API → Request API Key
3. Copy API key
4. Add to `.env`:
   ```env
   TMDB_API_KEY=your_key_here
   ```

---

## 🎯 Next Steps

After deployment:
1. ✅ Add your first movie via `.\search-and-add-remote.ps1`
2. ✅ Monitor via `.\status.ps1`
3. ✅ Set up Discord notifications
4. ✅ Configure TMDB for metadata
5. ✅ Adjust quality/size preferences

---

## 📚 Additional Resources

- **Full Features List:** `FEATURES_IMPLEMENTED.md`
- **Quick Reference:** `README.md`
- **Server Setup:** `HETZNER_SETUP.md`
- **Integration:** `INTEGRATION_GUIDE.md`

---

**Happy Uploading! 🎬🚀**




