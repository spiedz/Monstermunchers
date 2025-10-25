# 🚀 Server Deployment Guide

## Deploying FileMoon Uploader to Your Hetzner Server

### Prerequisites

- Linux server (Ubuntu 20.04+ recommended)
- SSH access to your server
- At least 20GB free disk space
- Root or sudo access

---

## 🎯 Deployment Options

### Option 1: Same Server as Streaming App (Recommended)

**Benefits:**
- ✅ No additional cost
- ✅ Easy to manage
- ✅ Share resources

**Deploy to:** `46.62.199.210` (your existing server)

### Option 2: Separate Server

**Benefits:**
- ✅ Isolated resources
- ✅ Better for heavy torrenting
- ✅ Won't affect streaming app

**Recommended VPS:**
- **Hetzner CX11** - €3.79/month, 2GB RAM, 20GB SSD
- **Hetzner CX21** - €5.39/month, 4GB RAM, 40GB SSD (better for large files)

---

## 📦 Quick Deployment (Automated)

### 1. Upload Files to Server

**From your Windows PC:**

```powershell
# Create deployment package
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader
tar -czf filemoon-uploader.tar.gz src/ package.json .env.example deploy-to-server.sh

# Upload to server (use your actual server IP)
scp filemoon-uploader.tar.gz root@YOUR_SERVER_IP:/tmp/
```

### 2. SSH to Server and Deploy

```bash
# SSH to server
ssh root@YOUR_SERVER_IP

# Extract and run deployment script
cd /tmp
tar -xzf filemoon-uploader.tar.gz
chmod +x deploy-to-server.sh
./deploy-to-server.sh
```

The script will automatically:
- ✅ Install Node.js
- ✅ Install PM2
- ✅ Set up the service
- ✅ Start it in the background
- ✅ Configure auto-start on reboot

---

## 🔧 Manual Deployment

### 1. Install Node.js

```bash
# Update system
sudo apt update
sudo apt upgrade -y

# Install Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Verify
node -v
npm -v
```

### 2. Install PM2 (Process Manager)

```bash
sudo npm install -g pm2
```

### 3. Create App Directory

```bash
# Create directory
sudo mkdir -p /opt/filemoon-uploader
sudo chown $USER:$USER /opt/filemoon-uploader

# Create subdirectories
cd /opt/filemoon-uploader
mkdir -p server/torrents server/uploads server/database
```

### 4. Upload Your Code

**From Windows:**
```powershell
# Create archive
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader
tar -czf deploy.tar.gz src/ package.json

# Upload
scp deploy.tar.gz root@YOUR_SERVER_IP:/opt/filemoon-uploader/

# SSH and extract
ssh root@YOUR_SERVER_IP
cd /opt/filemoon-uploader
tar -xzf deploy.tar.gz
```

### 5. Configure Environment

```bash
cd /opt/filemoon-uploader

# Create .env file
nano .env
```

**Add this content:**
```env
PORT=3001
NODE_ENV=production

# FileMoon FTP Credentials
FILEMOON_FTP_HOST=ftp.filemoon.sx
FILEMOON_FTP_USER=spiedz
FILEMOON_FTP_PASSWORD=o1t2fsv01k

# Storage
TORRENT_DOWNLOAD_PATH=/opt/filemoon-uploader/server/torrents
DATABASE_PATH=/opt/filemoon-uploader/server/database/videos.json

# Settings
MAX_CONCURRENT_DOWNLOADS=3
AUTO_DELETE_AFTER_UPLOAD=true

# API
API_SECRET=monstermunchers_secret_2025
ALLOWED_ORIGINS=http://46.62.199.210,http://localhost:3000

# Jackett (if installed on server)
JACKETT_URL=http://localhost:9117
JACKETT_API_KEY=your_api_key_here
```

### 6. Install Dependencies

```bash
npm install --production
```

### 7. Start with PM2

```bash
# Start the service
pm2 start src/index.js --name filemoon-uploader

# Save PM2 configuration
pm2 save

# Setup auto-start on reboot
pm2 startup
# Follow the command it shows
```

### 8. Configure Firewall

```bash
# Allow port 3001
sudo ufw allow 3001/tcp

# Check status
sudo ufw status
```

---

## 📊 Managing the Service

### View Logs
```bash
pm2 logs filemoon-uploader

# Follow logs
pm2 logs filemoon-uploader --lines 100
```

### Check Status
```bash
pm2 status
pm2 info filemoon-uploader
```

### Restart Service
```bash
pm2 restart filemoon-uploader
```

### Stop Service
```bash
pm2 stop filemoon-uploader
```

### Monitor Resources
```bash
pm2 monit
```

---

## 🔌 Installing Jackett on Server (Optional)

If you want automated torrent search on the server:

```bash
# Download Jackett
cd /tmp
wget https://github.com/Jackett/Jackett/releases/latest/download/Jackett.Binaries.LinuxAMDx64.tar.gz
tar -xzf Jackett.Binaries.LinuxAMDx64.tar.gz

# Move to /opt
sudo mv Jackett /opt/

# Install as service
cd /opt/Jackett
sudo ./install_service_systemd.sh

# Start Jackett
sudo systemctl start jackett

# Enable on boot
sudo systemctl enable jackett

# Access via SSH tunnel or open port 9117
sudo ufw allow 9117/tcp
```

Access Jackett: `http://YOUR_SERVER_IP:9117`

---

## 🌐 Accessing from Your Windows PC

### Option 1: Direct Access (if firewall allows)

```powershell
# Add video from your PC
.\search-and-add.ps1 -Title "Movie Name" -Year "2024" -TmdbId 12345
```

Just update the script to use your server IP instead of localhost.

### Option 2: SSH Tunnel (More Secure)

```powershell
# Create SSH tunnel
ssh -L 3001:localhost:3001 root@YOUR_SERVER_IP

# Now use localhost:3001 as normal
.\search-and-add.ps1 -Title "Movie Name"
```

---

## 🔒 Security Recommendations

### 1. Restrict API Access

In `.env` on server:
```env
ALLOWED_ORIGINS=http://46.62.199.210
```

### 2. Use Strong API Secret

```env
API_SECRET=generate_a_very_strong_random_password_here
```

### 3. Firewall Rules

```bash
# Only allow from your IP
sudo ufw allow from YOUR_HOME_IP to any port 3001

# Or use SSH tunnel (most secure)
sudo ufw deny 3001/tcp
```

### 4. HTTPS (Optional)

Use nginx reverse proxy with SSL:

```nginx
server {
    listen 443 ssl;
    server_name filemoon.yourdomain.com;
    
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    location / {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

---

## 💾 Storage Considerations

### Disk Space Required

- **Small movies**: 2-3GB each
- **Large movies**: 5-10GB each
- **4K movies**: 20-50GB each
- **Database**: <10MB

**Recommended:**
- Hetzner CX21 (40GB) - Good for 5-10 movies at once
- Hetzner CX31 (80GB) - Better for 10-20 movies

### Auto-Cleanup

The service automatically deletes files after upload if configured:

```env
AUTO_DELETE_AFTER_UPLOAD=true
```

---

## 📊 Monitoring

### Check Service Status

```bash
# SSH to server
ssh root@YOUR_SERVER_IP

# Check PM2 status
pm2 status

# View logs
pm2 logs filemoon-uploader --lines 50

# Monitor resources
pm2 monit
```

### API Health Check

```bash
curl http://localhost:3001/health
```

---

## 🔄 Updating the Service

### From Your Windows PC

```powershell
# 1. Make changes locally
# 2. Create new deployment package
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader
tar -czf update.tar.gz src/ package.json

# 3. Upload to server
scp update.tar.gz root@YOUR_SERVER_IP:/opt/filemoon-uploader/

# 4. SSH and update
ssh root@YOUR_SERVER_IP
cd /opt/filemoon-uploader
tar -xzf update.tar.gz
npm install --production
pm2 restart filemoon-uploader
```

---

## 💰 Cost Comparison

### Same Server (Existing Hetzner)
- **Cost:** €0 (already paying for it)
- **Storage:** Check available space
- **Bandwidth:** Shared with streaming app

### Separate Server Options

**Hetzner Cloud:**
- CX11 (2GB RAM, 20GB): €3.79/month
- CX21 (4GB RAM, 40GB): €5.39/month ⭐ Best value
- CX31 (8GB RAM, 80GB): €9.51/month

**Contabo:**
- Cloud VPS S (4GB RAM, 50GB): ~€5/month
- Very affordable for students

---

## 🎯 My Recommendation

**Start with your existing Hetzner server:**

1. ✅ Deploy to existing server (free)
2. ✅ Test for a week
3. ✅ Monitor resource usage
4. ✅ If torrenting slows down streaming → get separate server

This way you **save money** and only upgrade if needed!

---

## 📝 Quick Deployment Steps

```bash
# 1. SSH to your server
ssh root@46.62.199.210

# 2. Create directory
mkdir -p /opt/filemoon-uploader
cd /opt/filemoon-uploader

# 3. Install Node.js + PM2
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2

# 4. Upload your files (from Windows)
# 5. Install deps: npm install --production
# 6. Create .env file
# 7. Start: pm2 start src/index.js --name filemoon-uploader
# 8. Save: pm2 save && pm2 startup
```

---

Would you like me to create a **complete deployment package** ready to upload to your server? 🚀




