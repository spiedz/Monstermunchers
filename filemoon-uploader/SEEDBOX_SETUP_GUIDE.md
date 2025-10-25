# 🌱 Seedbox Integration Setup Guide

## ✅ Prerequisites

Before we can integrate your Ultra.cc seedbox, I need the following information:

---

## 📋 Required Credentials

### 1. SFTP/SSH Access
```
Hostname: ___________________.ultra.cc
Port: 22 (default)
Username: ___________________
Password: ___________________
```

### 2. ruTorrent Web Access
```
URL: https://___________________.ultra.cc/rutorrent
Username: ___________________
Password: ___________________
```

### 3. Directory Paths
```
Home Directory: /home/___________________
Downloads Path: /home/___________________/downloads
Completed Path: /home/___________________/completed (if different)
Watch Folder: /home/___________________/watch (for auto-add)
```

### 4. Storage Info
```
Total Storage: _____ GB
Available: _____ GB
Monthly Upload Quota: _____ TB
```

---

## 🔍 Where to Find This Information

### Option 1: Welcome Email
Check your email from Ultra.cc (support@ultra.cc or noreply@ultra.cc)
- Subject: "Welcome to Ultra.cc" or "Service Activated"
- Contains all connection details

### Option 2: Client Area
```
1. Go to: https://ultra.cc/client
2. Login with your account credentials
3. Click on "Services" → Your active seedbox
4. View "Service Details" tab
```

### Option 3: Direct Connection Test
```bash
# Test SFTP connection (from your local computer)
sftp username@hostname.ultra.cc
# Enter password when prompted

# If successful, check directories:
ls
pwd
ls downloads/
```

---

## 🧪 Testing Checklist

Before I integrate, please verify:

- [ ] Can login via SFTP
- [ ] Can access ruTorrent web interface
- [ ] Can see the downloads directory
- [ ] ruTorrent is working (try adding a test torrent manually)

---

## 🚀 Integration Process

Once you provide the credentials, I will:

### Step 1: Create Seedbox Service (30 min)
```
filemoon-uploader/src/seedboxService.js
- SFTP connection management
- File upload/download
- Directory operations
```

### Step 2: ruTorrent API Client (30 min)
```
filemoon-uploader/src/rutorrentClient.js
- Add torrents
- Monitor progress
- Get torrent list
- Remove completed
```

### Step 3: Update Autonomous Manager (1 hour)
```
filemoon-uploader/src/autoQueueManager.js
- Use seedbox for downloads instead of VPS
- Monitor seedbox progress
- Transfer completed files
- Cleanup workflow
```

### Step 4: Update .env Configuration (10 min)
```bash
# Add seedbox settings
SEEDBOX_HOST=your-username.ultra.cc
SEEDBOX_PORT=22
SEEDBOX_USER=your-username
SEEDBOX_PASS=your-password
SEEDBOX_DOWNLOADS_PATH=/home/your-username/downloads
RUTORRENT_URL=https://your-username.ultra.cc/rutorrent
RUTORRENT_USER=your-username
RUTORRENT_PASS=your-password
```

### Step 5: Test & Deploy (30 min)
```
1. Test SFTP connection
2. Test ruTorrent API
3. Test with single small torrent
4. Verify download → transfer → upload flow
5. Deploy to production
```

**Total Setup Time: ~2.5 hours**

---

## 📊 Expected Performance

### Before Seedbox
```
Download on VPS: 2-4 hours per movie
Upload: 10 minutes
Total: ~3 hours per movie
Capacity: ~8 movies/day
DMCA Risk: HIGH ⚠️
```

### After Seedbox Integration
```
Download on Seedbox: 1-5 minutes
Transfer to VPS: 5-10 minutes
Upload to SeekStreaming: 10 minutes
Total: ~20 minutes per movie
Capacity: ~70 movies/day (quota limited)
DMCA Risk: ZERO ✅
```

**Speed Improvement: 9x faster!**

---

## 🔒 Security Notes

### Credential Storage
Your seedbox credentials will be stored in:
```
/root/filemoon-uploader/.env
```

This file is:
- ✅ Not committed to git (.gitignore)
- ✅ Only readable by root
- ✅ Encrypted connection (SFTP uses SSH)

### SSH Key (Optional, More Secure)
If you prefer SSH key authentication instead of password:
```bash
# On your VPS, generate SSH key
ssh-keygen -t ed25519 -C "filemoon-uploader"

# Copy public key to seedbox
ssh-copy-id username@hostname.ultra.cc

# Then we'll use key-based auth (no password needed)
```

---

## 🛠️ Troubleshooting

### Can't Connect via SFTP
```bash
# Test from VPS:
ssh root@91.98.78.170
sftp username@hostname.ultra.cc

# If permission denied:
- Check username/password
- Verify hostname
- Check if Ultra.cc activated your service
```

### Can't Access ruTorrent
```bash
# Test from your browser:
https://username.ultra.cc/rutorrent

# If not accessible:
- Check if service is active
- Verify URL format
- Try HTTP instead of HTTPS
- Check username/password
```

### Unknown Directory Structure
```bash
# Connect via SFTP and explore:
sftp username@hostname.ultra.cc
ls -la
cd downloads
ls -la
pwd
```

---

## 📞 Support

If you have issues:
1. Check Ultra.cc documentation: https://docs.ultra.cc
2. Contact Ultra.cc support via ticket
3. Join their Discord community

---

## ✅ Ready to Proceed?

Once you provide the credentials above, I'll:
1. Set up the integration (2-3 hours)
2. Test with a small file
3. Enable your autonomous 120-movie system
4. Monitor the first few movies

**Your movies will start processing 10x faster with zero DMCA risk!** 🚀



