# ruTorrent/rTorrent Optimization Guide for Automated Movie Downloads

## 🎯 Access Your Settings
Web UI: `https://spiedz.moon.usbx.me/rutorrent/`
Settings Icon: Top-right corner (gear icon)

---

## ⚙️ Recommended Settings for Your Use Case

### **1. Connection Settings** 
**Path:** Settings → Connection

```
✅ Max downloads: 10-15
   (System manages 6 concurrent, but higher limit ensures no bottlenecks)

✅ Max uploads: 30-50
   (Helps maintain good ratio while downloading)

✅ Max upload slots per torrent: 50
   (Better peer relationships)

✅ Max open files: 600-800
   (Prevents "too many open files" errors)

✅ Max peers per torrent: 100-150
   (More peers = faster downloads and better resilience)

✅ Max peers globally: 500-800
   (Total peer connections across all torrents)
```

**Why these numbers?**
- Your system adds 6 torrents at once
- Each needs 100+ peer connections to download quickly
- Total: 6 × 100 = 600 minimum peer capacity

---

### **2. Bandwidth Settings**
**Path:** Settings → Bandwidth

```
✅ Global Download Rate: 0 (Unlimited)
   Download as fast as possible!

✅ Global Upload Rate: 10-20 MB/s (10,000-20,000 KB/s)
   Your plan has 8-20TB monthly upload depending on tier
   Limiting to 15 MB/s = ~40TB/month if running 24/7
   This prevents hitting quota early

✅ Max Upload Rate (per torrent): 5 MB/s (5,000 KB/s)
   Ensures upload is distributed across all torrents
```

**Upload Quota Math:**
- Spirit (2TB HDD): 4TB/month upload
- Scorpion (3TB HDD): 8TB/month upload  
- Sabra (4TB HDD): 12TB/month upload
- At 15 MB/s average = ~40TB/month potential

---

### **3. BitTorrent Protocol Settings**
**Path:** Settings → BitTorrent

```
✅ DHT: Enabled
   (Distributed Hash Table - finds more peers without trackers)

✅ Peer Exchange (PEX): Enabled
   (Peers share other peers with you)

✅ Local Peer Discovery (LSD): Enabled
   (Find peers on local network - useful on shared hosting)

✅ Encryption: Allow incoming / Enabled (but not required)
   (Better compatibility with ISP throttling and private trackers)

✅ Port Range: Keep default (Ultra.cc sets this)
   Usually 6881-6889 or similar

✅ Randomize port: Disabled
   (Keep consistent for better firewall/NAT handling)
```

---

### **4. Disk Settings**
**Path:** Settings → Disk

```
✅ Directory: /home/spiedz/downloads/rtorrent
   (Default location, don't change unless you know what you're doing)

✅ Check hash after download: Enabled
   (Verify file integrity - prevents corrupt downloads)

✅ Pre-allocate disk space: Disabled
   (Faster torrent start time, but can cause fragmentation)
   
   Alternative: Enable if you have disk space issues
   (Prevents "out of space" mid-download)

✅ Max file size: 0 (Unlimited)
   (Some movies are 10-15GB)
```

**Pre-allocation Trade-off:**
- **Disabled:** Torrents start instantly (recommended for your automation)
- **Enabled:** Prevents mid-download disk full errors (use if quota is tight)

---

### **5. Advanced Settings**
**Path:** Settings → Advanced

```
✅ Minimum peers to connect: 20-40
   (Don't start downloading until enough sources)

✅ Maximum peers to connect: 80-100
   (Per torrent peer limit during active downloading)

✅ Minimum peers for seeding: 5-10
   (Keep some connections after download completes)

✅ Maximum peers for seeding: 20-30
   (Lower than downloading since seeding is less critical)

✅ Tracker minimum interval: 300 (5 minutes)
   (How often to announce to trackers)

✅ Timeout: 30 seconds
   (Don't wait too long for dead peers)

✅ Send/Receive buffer: 4M / 8M
   (Larger buffers = better performance on high-speed connections)
```

---

### **6. Scheduler Settings** (Optional)
**Path:** Settings → Scheduler (if plugin installed)

```
For 24/7 operation:
✅ Time range: 00:00 - 23:59 (all day)
✅ Download limit: Unlimited
✅ Upload limit: 15 MB/s

For off-peak only (save quota):
✅ Time range: 02:00 - 08:00 (night time)
✅ Download limit: Unlimited
✅ Upload limit: 20 MB/s
```

---

### **7. AutoTools Plugin** (Recommended)
**Path:** Plugins → AutoTools

Configure **AutoLabel** to organize downloads:
```
✅ Enable AutoLabel
✅ Pattern: /movies/
✅ Label: movies
```

Configure **AutoMove** (optional):
```
✅ Enable AutoMove
✅ Source: All downloads
✅ Destination: /home/spiedz/downloads/rtorrent/completed
✅ Operation: Move (not copy)
✅ Fast resume: Enabled
```

**Benefits:**
- Keeps active downloads separate from completed
- Makes SFTP downloads more organized
- Prevents accidental deletion of active torrents

---

## 🚨 Critical Settings to Check

### **1. Port Forwarding**
Check if your port is forwarded:
1. Settings → Connection
2. Look for "Port used for incoming connections"
3. Note the port number
4. Contact Ultra.cc support if you see "Port closed" warnings

**Why it matters:**
- Open port = more peers can connect to you
- Closed port = slower downloads (can only connect to peers, not accept connections)

---

### **2. Connection Limits**
If you see "Could not connect to tracker" errors:

```bash
# Check current limits
cat /proc/sys/net/core/somaxconn
cat /proc/sys/net/ipv4/tcp_max_syn_backlog
```

These should be:
- `somaxconn`: 1024 or higher
- `tcp_max_syn_backlog`: 2048 or higher

(Ultra.cc should have these configured properly)

---

### **3. File Descriptor Limits**
If you see "Too many open files" errors:

```bash
# Check current limit
ulimit -n
```

Should be: **10,000+** (Ultra.cc default is usually sufficient)

---

## 📊 Monitoring & Verification

### **Check Your Settings Work:**
1. Add a test torrent (popular public torrent)
2. Watch the "Peers" tab in ruTorrent
3. Should see 50-100+ peers connected within 30 seconds
4. Download speed should reach 50+ MB/s on good torrents

### **Signs of Good Configuration:**
- ✅ Peers connect within 5-10 seconds
- ✅ Download speed reaches 50-100+ MB/s
- ✅ Multiple seeders connected (20+)
- ✅ No "Too many open files" errors
- ✅ Tracker announces successful

### **Signs of Poor Configuration:**
- ❌ Takes 30+ seconds to find peers
- ❌ Stuck at 0-5 peers
- ❌ Frequent timeout errors
- ❌ "Tracker offline" for multiple trackers
- ❌ Download speed < 10 MB/s on popular torrents

---

## 🔧 Quick Fixes for Common Issues

### **Issue 1: Torrents Not Finding Peers**
**Solution:**
1. Enable DHT, PEX, LSD (see BitTorrent settings above)
2. Increase "Max peers per torrent" to 150
3. Check port is forwarded
4. Ensure encryption is enabled

### **Issue 2: Slow Downloads Despite Good Seeders**
**Solution:**
1. Increase "Send/Receive buffer" to 8M/16M
2. Check global download limit is 0 (unlimited)
3. Increase max connections per torrent
4. Check your VPS isn't CPU-limited (pm2 monit)

### **Issue 3: Upload Quota Exhausted**
**Solution:**
1. Lower global upload limit to 5-10 MB/s
2. Enable scheduler to stop seeding after 24 hours
3. Use AutoRemove plugin to delete torrents after ratio 1.0

### **Issue 4: "Too Many Open Files"**
**Solution:**
1. Lower "Max peers globally" to 500
2. Lower "Max open files" to 600
3. Contact Ultra.cc support to increase ulimit

---

## 🎬 Current System Configuration

Your automation system:
```
✅ Max concurrent downloads: 6
✅ Quality priority: 1080p BluRay > WEB-DL > 720p
✅ Seeder minimum: 10+ (relaxed to 5 if needed)
✅ Size range: 0.5GB - 15GB
✅ Verification: Lenient with retry logic
✅ Stall detection: Every 5 minutes
```

ruTorrent should complement this by:
- Allowing 100+ peers per torrent (fast discovery)
- Global limit of 500-800 peers (handle 6 torrents × 100 peers)
- Reasonable upload limits (preserve quota)
- DHT/PEX enabled (find peers without trackers)

---

## 📞 Need Help?

**Ultra.cc Support:**
- Discord: ultra.cc/discord
- Tickets: Your Ultra.cc client area
- Docs: docs.ultra.cc

**Common Questions:**
- **Q: Should I enable pre-allocation?**
  A: No, it slows down torrent starts. Only enable if hitting disk quota issues.

- **Q: What's a good peer count?**
  A: 50-100 peers per torrent for optimal speed.

- **Q: Should I seed after downloading?**
  A: Yes, but limit to 5-10 MB/s upload to preserve quota.

- **Q: Can I add more than 6 torrents?**
  A: Yes in ruTorrent, but our system manages 6 concurrent to avoid overwhelming your seedbox.

---

## ✅ Quick Setup Checklist

- [ ] Set max peers per torrent to 100-150
- [ ] Set max peers globally to 500-800
- [ ] Enable DHT, PEX, LSD
- [ ] Set global upload limit to 10-20 MB/s
- [ ] Set global download to unlimited (0)
- [ ] Disable pre-allocation
- [ ] Set timeout to 30 seconds
- [ ] Verify port is forwarded
- [ ] Enable encryption
- [ ] Test with a popular torrent

---

**Last Updated:** 2025-10-13
**System:** Ultra.cc Seedbox + Automated Movie Downloader
**Target:** 1000+ movies with optimal quality




