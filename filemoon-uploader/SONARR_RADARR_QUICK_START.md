# 🚀 Sonarr & Radarr - Quick Start

## ✅ What's Done

✅ **Sonarr installed** and running (Port 8989, RAM: 160MB)  
✅ **Radarr installed** and running (Port 7878, RAM: 54MB)  
✅ **ruTorrent download client** configured in both  
✅ **Firewall ports opened** (8989, 7878)  
✅ **Services auto-start** on VPS reboot  
✅ **No authentication errors!**  

---

## 🌐 Access Your Apps

### **Sonarr (TV Shows)**
🔗 **http://91.98.78.170:8989**

### **Radarr (Movies)**
🔗 **http://91.98.78.170:7878**

### **API Keys (For Integration)**
- **Sonarr**: `e79fcc03e5824391a40ce625d84a61eb`
- **Radarr**: `e1c0de95df7e4d758dddeeda1757080d`

---

## ⚡ Next: Add Jackett Indexers (Manual)

Both apps are configured with your seedbox as the download client, but you need to add Jackett indexers manually:

### **Steps:**

1. **Open Jackett**: `https://spiedz.moon.usbx.me/jackett`
2. **For each indexer** you want to use:
   - Click **Copy Torznab Feed** button
   - Go to Sonarr/Radarr → **Settings** → **Indexers** → **+**
   - Select **Torznab** → **Custom**
   - Paste the Torznab URL
   - Click **Test** → Should say "✅"
   - Click **Save**

### **Recommended Indexers to Add:**

**For TV Shows (Sonarr):**
- EZTV
- The Pirate Bay
- 1337x

**For Movies (Radarr):**
- YTS / YIFY
- The Pirate Bay
- 1337x
- RARBG

**Tip:** Add 3-5 indexers for best coverage

---

## 🎬 Testing

### **Test Sonarr:**
1. Go to **Series** → **Add New**
2. Search: "Breaking Bad"
3. Click on it → Select **Season 1**
4. Click **Add Series**
5. Go to **Series** → Click "Breaking Bad" → Click **Season 1**
6. Click **Automatic Search** (magnifying glass icon)
7. **Watch it download!** 📺

### **Test Radarr:**
1. Go to **Movies** → **Add New**
2. Search: "The Matrix"
3. Click on it → Click **Add Movie**
4. Go to **Movies** → Click "The Matrix"
5. Click **Automatic Search** (magnifying glass icon)
6. **Watch it download!** 🎬

---

## 📊 What Happens Next

When a download completes:

1. **Sonarr/Radarr** downloads to seedbox via ruTorrent
2. **Your system** detects completion (we'll integrate this)
3. **Automatically uploads** to SeekStreaming/FileMoon
4. **Updates Sonarr/Radarr** with streaming URL
5. **Removes from seedbox** (frees space)

---

## 🔧 Monitoring

### **Check Service Status:**
```bash
ssh root@91.98.78.170 "systemctl status sonarr radarr"
```

### **View Logs:**
```bash
# Sonarr logs
ssh root@91.98.78.170 "tail -f /opt/Sonarr/data/logs/sonarr.txt"

# Radarr logs
ssh root@91.98.78.170 "tail -f /opt/Radarr/data/logs/radarr.txt"
```

### **Restart Services:**
```bash
ssh root@91.98.78.170 "systemctl restart sonarr radarr"
```

---

## 🎉 You're Almost Done!

**Just add 2-3 Jackett indexers** and you're ready to start downloading shows and movies automatically!

The hard part is done - authentication is working, seedbox is connected, and everything is automated from here! 🚀✨

