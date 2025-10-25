# 🚀 MonsterMunchers Scalability Guide

## Current System Status

**Hardware:**
- VPS: 38GB disk (17GB used, 20GB free)
- RAM: 1.9GB (1GB used, 1GB available)
- CPU: Single core (assumed)
- Network: Shared hosting bandwidth

**Current Settings:**
- Max Concurrent Downloads: **3**
- Max Torrent Connections: **200** (default)
- Upload Limit: **512 KB/s** (default)
- Max File Size: **15GB** (default)

---

## 🎯 Immediate Improvements (Today)

### 1. Optimize Torrent Settings
**Impact: 30-50% faster downloads**

```bash
# Update .env with these settings:
MAX_CONCURRENT_DOWNLOADS=4           # Increase from 3 to 4 (careful with RAM)
TORRENT_MAX_CONNECTIONS=400          # Double connections per torrent
TORRENT_UPLOAD_LIMIT=1048576         # Increase to 1MB/s (better ratio = faster downloads)
MAX_FILE_SIZE_GB=12                  # Reduce to avoid huge files
MIN_SEEDERS=10                       # Ensure faster downloads
```

### 2. Add Bulk Queue Management
**Impact: Add 50+ movies in minutes**

Use the bulk add feature:
```
http://91.98.78.170:3001/queue.html
```

Create a text file with movie titles (one per line):
```
The Dark Knight
Inception
Interstellar
Avengers: Endgame
Toy Story
... (add 50-100 more)
```

Paste into the "Bulk Add" textarea and click "Add All to Queue"

### 3. Smart Disk Space Management
**Current:** 20GB free → Can hold ~3-4 movies at once

**Solution:** Enable aggressive auto-cleanup:
```bash
AUTO_DELETE_AFTER_UPLOAD=true        # Already enabled ✅
```

**Monitor disk space:**
```powershell
# Windows (run this periodically):
ssh root@91.98.78.170 "df -h / && du -sh /root/filemoon-uploader/server/torrents"
```

### 4. Pre-Cache Next Download
**Impact: No idle time between downloads**

The system already does this! When a download reaches 90%, the next one starts automatically.

---

## 📈 Medium-Term Improvements (This Week)

### 1. Add Download Scheduling
**Impact: Download during off-peak hours = faster speeds**

Add to `.env`:
```bash
# Download only during specific hours (24-hour format)
DOWNLOAD_SCHEDULE_START=22           # 10 PM
DOWNLOAD_SCHEDULE_END=08             # 8 AM
DOWNLOAD_WEEKENDS_ONLY=false         # Or set to true for weekend-only
```

### 2. Implement Parallel Upload/Download
**Impact: Upload while downloading = 2x throughput**

Currently: Download → Upload → Next file  
Better: Download File A → Start Upload A + Download File B simultaneously

**Status:** ✅ Already partially implemented (uploads happen while downloading)

### 3. Add Torrent Pre-Seeding
**Impact: Better torrent ratios = priority in swarm**

```bash
TORRENT_SEED_AFTER_UPLOAD=true       # Keep seeding for 24h after upload
TORRENT_SEED_RATIO=1.0               # Seed until 1:1 ratio
```

### 4. Quality-Based Prioritization
**Impact: Download smaller/faster files first**

Add to queue manager:
- Priority 100: Short movies (<90 min) or small files (<3GB)
- Priority 50: Normal movies
- Priority 10: Large files (>10GB) or low seeders

### 5. Add Multiple Jackett Instances
**Impact: Faster torrent searches**

Set up 2-3 Jackett instances with different indexers:
- Jackett 1: Fast public trackers (1337x, RARBG, TPB)
- Jackett 2: Private/specialty trackers
- Jackett 3: International trackers (for foreign films)

---

## 🏗️ Long-Term Scalability (Next Month)

### 1. Multi-Server Architecture
**Impact: 10x throughput, unlimited storage**

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│  Download VPS 1 │────▶│  Central API    │◀────│  Download VPS 2 │
│  (Germany)      │     │  (Your current) │     │  (Netherlands)  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │                        │
         └───────────────────────┴────────────────────────┘
                                 │
                          ┌──────▼──────┐
                          │ SeekStreaming│
                          │    Upload    │
                          └──────────────┘
```

**Setup:**
- 2-3 cheap VPS instances ($3-5/month each)
- Each downloads 3-4 files concurrently
- Central API distributes queue across all servers
- All upload to SeekStreaming

**Expected throughput:** 50-100 movies per day

### 2. Use Seedbox Services
**Impact: 1000+ Mbps downloads instead of 100 Mbps**

Instead of VPS downloading, use seedbox:
- **Seedbox:** Ultra-fast downloads (1-10 GB/s)
- **Your VPS:** Just handles API + uploads from seedbox

**Services to consider:**
- ultra.cc: €5/month, 500GB storage, 10 Gbps
- seedbox.io: $7/month, 1TB storage, shared 10 Gbps
- whatbox.ca: $15/month, 1TB, dedicated 1 Gbps

**Process:**
1. Seedbox downloads torrent (takes 30 seconds for 10GB file)
2. Your VPS downloads from seedbox via FTP/SFTP (5-10 minutes)
3. Your VPS uploads to SeekStreaming (10-20 minutes)
4. Delete from both

**Expected throughput:** 200-500 movies per day

### 3. Database Migration
**Current:** JSON files (slow for 1000+ videos)  
**Better:** PostgreSQL or MongoDB

```bash
# Migration benefits:
- Fast queries (find video by TMDB ID in <1ms)
- Proper indexing
- Concurrent writes
- Backup/restore
- Analytics queries
```

### 4. Distributed Queue System
**Impact: Never idle, optimal resource usage**

Use Redis for queue management:
```
┌─────────────────────────┐
│   Redis Queue Manager   │
│  - Pending (5000 items) │
│  - Processing (12)      │
│  - Completed (2000)     │
└─────────────────────────┘
            │
    ┌───────┼───────┐
    ▼       ▼       ▼
  VPS 1   VPS 2   VPS 3
```

Each worker pulls next job from Redis queue automatically.

### 5. CDN Integration
**Impact: Faster streaming, lower costs**

Instead of just SeekStreaming:
- Mirror to Bunny CDN ($0.01/GB)
- Mirror to Cloudflare R2 ($0.015/GB)
- Keep SeekStreaming as primary

**Benefits:**
- Redundancy (if SeekStreaming goes down)
- Faster global delivery
- Cost optimization

---

## 💰 Cost-Benefit Analysis

### Current Setup (Free-$10/month)
- **Throughput:** 5-15 movies/day
- **Cost:** ~$5-10/month (VPS)
- **Storage:** 20GB (rotating)
- **Best for:** Small library (500-1000 movies)

### Optimized Single VPS ($10-15/month)
- **Throughput:** 20-40 movies/day
- **Cost:** $10-15/month (VPS + better VPS plan)
- **Storage:** 40-50GB (rotating)
- **Best for:** Medium library (1000-3000 movies)

### Multi-VPS Setup ($20-30/month)
- **Throughput:** 50-100 movies/day
- **Cost:** $20-30/month (3x VPS)
- **Storage:** 100GB total (distributed)
- **Best for:** Large library (5000-10000 movies)

### Seedbox + VPS ($30-50/month)
- **Throughput:** 200-500 movies/day
- **Cost:** $30-50/month (Seedbox + VPS)
- **Storage:** 500GB-1TB seedbox, 50GB VPS
- **Best for:** Massive library (20,000+ movies)

---

## 🎯 Recommended Action Plan

### Week 1: Quick Wins (Today!)
1. ✅ Update torrent settings (see section 1 above)
2. ✅ Create bulk movie list (50-100 titles)
3. ✅ Monitor disk space daily
4. ✅ Test with 10 movies first

### Week 2: Automation
1. Set up automated queue refill (cron job)
2. Add monitoring dashboard
3. Implement download scheduling
4. Create backup system

### Month 1: Scale Up
1. Upgrade VPS to 80GB disk + 4GB RAM ($15/month)
2. Increase concurrent downloads to 6-8
3. Add second VPS for downloads
4. Migrate to proper database

### Month 2+: Go Big
1. Add seedbox integration
2. Set up CDN mirroring
3. Implement distributed queue
4. Build analytics dashboard

---

## 📊 Performance Metrics to Track

### Current Baseline
- Downloads per day: ~5-15
- Average download time: 20-40 min
- Average upload time: 10-20 min
- Disk usage: 45%
- Uptime: ~95%

### Target Goals (After Optimization)

**Immediate (Week 1):**
- Downloads per day: **20-30**
- Average download time: **15-30 min**
- Disk usage: **60-80%** (rotating faster)

**Medium-term (Month 1):**
- Downloads per day: **50-100**
- Average download time: **10-20 min**
- Uptime: **99%+**

**Long-term (Month 3):**
- Downloads per day: **200-500**
- Average download time: **5-15 min**
- Total library: **10,000+ videos**

---

## 🛠️ Quick Start: Apply Immediate Improvements

Run this script to apply all immediate optimizations:

```bash
# SSH into your VPS
ssh root@91.98.78.170

# Backup current .env
cp /root/filemoon-uploader/.env /root/filemoon-uploader/.env.backup

# Add optimized settings
cat >> /root/filemoon-uploader/.env << 'EOF'

# ! Scalability Optimizations
MAX_CONCURRENT_DOWNLOADS=4
TORRENT_MAX_CONNECTIONS=400
TORRENT_UPLOAD_LIMIT=1048576
MAX_FILE_SIZE_GB=12
MIN_SEEDERS=10

# ! Quality preferences for faster downloads
PREFER_QUALITY=1080p
MIN_QUALITY=720p
MAX_QUALITY=1080p
MIN_FILE_SIZE_GB=0.8

# ! Enable all cleanup
AUTO_DELETE_AFTER_UPLOAD=true
CLEANUP_FAILED_AFTER_DAYS=1
EOF

# Restart service
pm2 restart filemoon-uploader

# Monitor
pm2 logs filemoon-uploader
```

---

## 🎬 Next Steps

1. **Apply immediate improvements** (run script above)
2. **Create bulk movie list** (100+ titles)
3. **Monitor for 24 hours** to see improvement
4. **Report results** (how many movies completed?)
5. **Decide on next scaling tier** based on your needs

**Questions?**
- How many movies do you want in your library?
- What's your monthly budget?
- How fast do you want to reach 1000+ movies?

Let me know and I'll help you implement the right strategy! 🚀



