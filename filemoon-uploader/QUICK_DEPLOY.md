# ⚡ Quick Deploy to Server

## Super Fast Deployment (5 Minutes)

### Step 1: Run Deploy Script

```powershell
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader

# Deploy to your existing server
.\deploy.ps1 -ServerIP 46.62.199.210 -ServerUser root
```

That's it! The script will automatically:
- ✅ Package your files
- ✅ Upload to server
- ✅ Install Node.js & PM2
- ✅ Install dependencies
- ✅ Start the service
- ✅ Configure auto-start on reboot

---

### Step 2: Open Firewall Port

SSH to your server:
```bash
ssh root@46.62.199.210
sudo ufw allow 3001/tcp
```

---

### Step 3: Test It

```powershell
# Test from your PC
curl http://46.62.199.210:3001/health
```

**Expected:**
```json
{"status":"ok","timestamp":"...","uptime":123}
```

---

## 🔄 Update the Service

When you make changes:

```powershell
# Just run deploy again!
.\deploy.ps1
```

---

## 📊 Monitor the Service

### From Your PC (via SSH)

```powershell
# View logs
ssh root@46.62.199.210 "pm2 logs filemoon-uploader --lines 50"

# Check status
ssh root@46.62.199.210 "pm2 status"

# Restart
ssh root@46.62.199.210 "pm2 restart filemoon-uploader"
```

---

## 🎬 Use It from Your PC

Update `search-and-add.ps1` to use server IP:

Change:
```powershell
-Uri "http://localhost:3001/api/jackett/auto-add"
```

To:
```powershell
-Uri "http://46.62.199.210:3001/api/jackett/auto-add"
```

Or better yet, add a parameter:

```powershell
param(
    [string]$ServerURL = "http://46.62.199.210:3001"
)
```

---

## 💡 Pro Tips

### 1. Install Jackett on Server Too

```bash
ssh root@46.62.199.210
cd /tmp
wget https://github.com/Jackett/Jackett/releases/latest/download/Jackett.Binaries.LinuxAMDx64.tar.gz
tar -xzf Jackett.Binaries.LinuxAMDx64.tar.gz
sudo mv Jackett /opt/
cd /opt/Jackett
sudo ./install_service_systemd.sh
sudo systemctl start jackett
sudo ufw allow 9117/tcp
```

Then access: `http://46.62.199.210:9117`

### 2. Schedule Downloads

Add cron job to process queue at night:

```bash
# Edit crontab
crontab -e

# Add this line (process queue at 2 AM daily)
0 2 * * * curl -X POST -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/videos/1/process
```

### 3. Monitor Disk Space

```bash
# Check space
df -h /opt/filemoon-uploader

# Clean old torrents
rm -rf /opt/filemoon-uploader/server/torrents/*
```

---

## 🚨 Troubleshooting

### "Connection refused"
```bash
# Check if service is running
pm2 status

# Check firewall
sudo ufw status

# Restart service
pm2 restart filemoon-uploader
```

### "Permission denied"
```bash
# Fix permissions
sudo chown -R $USER:$USER /opt/filemoon-uploader
```

### Service won't start
```bash
# Check logs
pm2 logs filemoon-uploader --err

# Restart
pm2 restart filemoon-uploader
```

---

## 📖 Full Documentation

- **Detailed guide**: `SERVER_DEPLOYMENT.md`
- **Manual setup**: See SERVER_DEPLOYMENT.md
- **Security**: See SERVER_DEPLOYMENT.md security section

---

**Ready to deploy?** Just run `.\deploy.ps1` and you're done! 🚀





