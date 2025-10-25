# 🌐 Hetzner Server Setup Guide

## Recommended Server for Testing: CX22 (€3.95/mo)

---

## 📝 Step-by-Step Server Creation

### 1. Go to Hetzner Cloud Console
https://console.hetzner.cloud/

### 2. Create Server

**Location:**
- Choose closest to you:
  - Nuremberg, Germany (nbg1)
  - Helsinki, Finland (hel1)
  - Falkenstein, Germany (fsn1)

**Image:**
- **Ubuntu 22.04** (recommended)

**Type:**
- **CX22** - 2 vCPU, 4GB RAM, 40GB SSD - **€3.95/mo** ⭐

**Networking:**
- IPv4 ✅
- IPv6 ✅ (optional)

**SSH Keys:**
- Add your SSH key (recommended)
- Or use password (will be emailed)

**Firewalls:**
- Skip for now (configure later)

**Backups:**
- **No** (save 20%, you can add later)

**Name:**
- `filemoon-uploader` or `torrent-server`

### 3. Click "CREATE & BUY NOW"

Wait 1-2 minutes for server to be created.

---

## 🔧 Initial Server Setup

### 1. Get Server IP

From Hetzner console, copy your server IP:
```
123.45.67.89
```

### 2. Test SSH Connection

```powershell
# From Windows
ssh root@123.45.67.89
```

Enter password if you didn't add SSH key.

### 3. Update Server

```bash
# Update system
apt update && apt upgrade -y

# Install basic tools
apt install -y curl wget git ufw
```

### 4. Configure Firewall

```bash
# Allow SSH
ufw allow 22/tcp

# Allow FileMoon API
ufw allow 3001/tcp

# Optional: Allow Jackett (if installing)
ufw allow 9117/tcp

# Enable firewall
ufw enable
```

---

## 🚀 Deploy FileMoon Uploader

From your **Windows PC**:

```powershell
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader

# Deploy to your new server (replace IP!)
.\deploy.ps1 -ServerIP 123.45.67.89 -ServerUser root
```

Enter password when prompted.

**The script will automatically:**
- ✅ Install Node.js
- ✅ Install PM2
- ✅ Upload your code
- ✅ Install dependencies
- ✅ Start the service
- ✅ Configure auto-start on reboot

Takes ~5 minutes.

---

## ✅ Verify Deployment

### 1. Test API

```powershell
curl http://123.45.67.89:3001/health
```

**Expected:**
```json
{"status":"ok","timestamp":"...","uptime":123}
```

### 2. Check Service Status

```bash
ssh root@123.45.67.89
pm2 status
```

**Expected:**
```
┌─────────────────┬────┬─────────┬──────┬───────┐
│ Name            │ id │ status  │ cpu  │ mem   │
├─────────────────┼────┼─────────┼──────┼───────┤
│ filemoon-upload │ 0  │ online  │ 0%   │ 50 MB │
└─────────────────┴────┴─────────┴──────┴───────┘
```

### 3. Test Upload

```powershell
# From your PC
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader

# Update search-and-add.ps1 to use server IP
# Then:
.\search-and-add.ps1 -Title "Inception" -Year "2010" -TmdbId 27205
```

---

## 🔄 Easy Migration to Better Server Later

### When You Want to Upgrade

**Create new CX32 server**, then:

```bash
# 1. Backup from OLD server
ssh root@OLD_IP
cd /opt/filemoon-uploader
tar -czf backup.tar.gz server/database/
scp backup.tar.gz root@NEW_IP:/tmp/

# 2. Deploy to NEW server
.\deploy.ps1 -ServerIP NEW_IP

# 3. Restore database
ssh root@NEW_IP
cd /opt/filemoon-uploader
tar -xzf /tmp/backup.tar.gz
pm2 restart filemoon-uploader

# 4. Update your scripts to use NEW_IP
# 5. Delete OLD server in Hetzner console
```

Takes ~10 minutes!

---

## 💡 Optional: Install Jackett on Server

For fully automated operation:

```bash
ssh root@123.45.67.89

# Install Jackett
cd /tmp
wget https://github.com/Jackett/Jackett/releases/latest/download/Jackett.Binaries.LinuxAMDx64.tar.gz
tar -xzf Jackett.Binaries.LinuxAMDx64.tar.gz
sudo mv Jackett /opt/
cd /opt/Jackett
sudo ./install_service_systemd.sh

# Start Jackett
sudo systemctl start jackett
sudo systemctl enable jackett

# Configure indexers
# Access via: http://123.45.67.89:9117
```

---

## 📊 Server Configuration Tips

### For CX22 (40GB)

```env
# Conservative - processes 1-2 movies at a time
MAX_CONCURRENT_DOWNLOADS=1
MAX_UPLOAD_SIZE_GB=8
AUTO_DELETE_AFTER_UPLOAD=true
```

### Monitor Disk Space

```bash
# SSH to server
ssh root@123.45.67.89

# Check disk usage
df -h /opt/filemoon-uploader

# Clean old torrents if needed
rm -rf /opt/filemoon-uploader/server/torrents/*
```

---

## 🎯 Testing Plan

### Week 1: CX22 (€3.95/mo)
- Upload 10-20 movies
- Monitor performance
- Check disk usage
- Test streaming integration

### Week 2-3: Evaluate
- Is 40GB enough? → Stay on CX22
- Need more space? → Upgrade to CX32
- Need more power? → Upgrade to CX32

### Decision Point
- **CX22 working great?** → Keep it! Save €3.61/mo
- **Need more?** → Upgrade to CX32 (easy migration)

---

## 💰 Cost Summary

**Testing Period (Month 1):**
- CX22: €3.95

**If Upgrade Needed:**
- CX32: €7.56/mo
- Savings from testing first: Knew what you needed!

**Total annual cost (worst case):**
- €90 - €110/year
- Still very student-friendly! [[memory:8483325]]

---

## ✅ Ready to Deploy?

Once you create your CX22 server:

```powershell
# Get the IP from Hetzner console
# Then run:
.\deploy.ps1 -ServerIP YOUR_NEW_SERVER_IP
```

**Want me to walk you through the deployment once your server is ready?** 🚀




