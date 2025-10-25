# 🚀 MonsterMunchers - Next Improvements & Roadmap

## 📊 Current System Status (Excellent!)

### ✅ **What's Working Great:**
- **963 movies completed** (85% success rate!)
- **15 concurrent downloads** (optimized for VPS resources)
- **rsync transfers** (fast seedbox→VPS transfers)
- **qBittorrent** (stable, modern torrent client)
- **TorrentLeech prioritization** (high-quality sources)
- **REPACK/PROPER detection** (best TV show versions)
- **HTTPS + Custom Domain** (`api.monstermunchers.xyz`)
- **CORS enabled** (production website integration)
- **FTP Phase 1 optimizations** (passive mode, TCP keep-alive, reduced progress updates)

### ⚠️ **Current Issues:**
- **166 failed videos** (mostly "Seedbox download timeout (60 minutes)")
  - Success rate: 85% (963/(963+166))
  - Most failures are slow/dead torrents
- **Queue almost empty** (need more content sources)
- **Manual movie additions** (no automated discovery yet)

---

## 🎯 **Priority 1: Content Reliability (Critical)**

### **1.1 Failed Video Retry System** ⭐⭐⭐
**Problem:** 166 failed videos need better torrent selection  
**Solution:**
- Implement intelligent retry with different torrent sources
- Try next-best torrent if first one fails
- Blacklist dead trackers/seeders
- Auto-retry failed videos after X hours

**Impact:** Increase success rate from 85% → 95%+  
**Effort:** 2-3 hours  
**ROI:** High - recovers 100+ movies

---

### **1.2 Torrent Health Verification** ⭐⭐⭐
**Problem:** Adding torrents with 0 seeders (dead torrents)  
**Solution:**
- Check seeder count before adding
- Verify tracker response time
- Skip torrents with <2 seeders
- Prefer torrents with >10 seeders

**Impact:** Reduce failures from 15% → 5%  
**Effort:** 1-2 hours  
**ROI:** High - prevents wasted bandwidth/time

---

### **1.3 Dynamic Timeout Based on File Size** ⭐⭐
**Problem:** 60-minute timeout is too aggressive for large files  
**Solution:**
```javascript
// Small files (< 2GB): 30 minutes
// Medium files (2-10GB): 60 minutes  
// Large files (> 10GB): 120 minutes
const timeout = Math.min(120, Math.max(30, fileSize / 1024 / 1024 / 50)); // 50MB/min baseline
```

**Impact:** Reduce false-positive timeouts  
**Effort:** 30 minutes  
**ROI:** Medium

---

## 🎬 **Priority 2: Content Discovery (High Value)**

### **2.1 TMDB Popular Movies Auto-Queue** ⭐⭐⭐
**Status:** Partially implemented (`autoQueueService.js`)  
**Problem:** Need continuous content flow  
**Solution:**
- Auto-fetch TMDB "Popular" (updates daily)
- Auto-fetch TMDB "Trending" (updates hourly)
- Auto-fetch "Top Rated" (quality content)
- Filter by release year (2010+)
- Skip if already in database

**Impact:** 100-500 new movies/week automatically  
**Effort:** 2 hours (enhance existing service)  
**ROI:** Very High - passive content growth

---

### **2.2 TV Show Auto-Discovery** ⭐⭐
**Status:** TV infrastructure exists, but not automated  
**Problem:** Only movies are being processed  
**Solution:**
- Auto-fetch TMDB "Popular TV Shows"
- Auto-fetch latest episodes for tracked shows
- Implement season pack detection
- REPACK/PROPER prioritization (already implemented!)

**Impact:** Expand to TV shows market  
**Effort:** 3-4 hours  
**ROI:** High - doubles content library

---

### **2.3 IMDB Top 250 Integration** ⭐
**Status:** TODO in `public-api.js` (line 65)  
**Problem:** Missing high-value classic movies  
**Solution:**
- Scrape/API IMDB Top 250
- Cross-reference with TMDB
- Add to queue with high priority
- Update monthly

**Impact:** +250 high-quality movies  
**Effort:** 2 hours  
**ROI:** Medium - one-time boost

---

## ⚡ **Priority 3: Performance Optimizations**

### **3.1 Increase Concurrent Downloads to 20** ⭐⭐⭐
**Current:** 15 concurrent  
**VPS Resources:**
- **Disk:** 150GB (14GB used = 9%)
- **RAM:** 7.6GB (1GB used = 13%)
- **CPU:** Likely underutilized

**Recommendation:** Test 20 concurrent
```bash
MAX_CONCURRENT_DOWNLOADS=20
```

**Expected Throughput:** 750-850 movies/hour (vs current 570/hour)  
**Effort:** 5 minutes  
**ROI:** Immediate 33% speed increase

---

### **3.2 Parallel Torrent Searching** ⭐⭐
**Problem:** Sequential Jackett/Prowlarr searches  
**Solution:**
- Search all indexers in parallel
- Aggregate results, then score
- 5-10x faster torrent discovery

**Impact:** Reduce queue processing time by 40%  
**Effort:** 1-2 hours  
**ROI:** High - faster overall throughput

---

### **3.3 FTP Phase 2 Optimizations** ⭐
**Status:** Phase 1 complete (passive mode, keep-alive, 5% progress updates)  
**Phase 2 Ideas:**
- Multi-part uploads (if SeekStreaming supports)
- Connection pooling (reuse FTP connections)
- Compression (if supported)
- Upload queue prioritization (small files first)

**Impact:** 10-20% upload speed increase  
**Effort:** 3-4 hours  
**ROI:** Medium (diminishing returns)

---

## 🛡️ **Priority 4: Reliability & Monitoring**

### **4.1 Health Dashboard** ⭐⭐⭐
**Problem:** No visibility into system health  
**Solution:**
- Success rate over time graph
- Average download/upload speeds
- Seedbox disk usage
- VPS disk usage alerts
- Failed video reasons breakdown
- Estimated queue completion time

**Impact:** Proactive issue detection  
**Effort:** 3-4 hours  
**ROI:** High - prevents downtime

---

### **4.2 Automated Cleanup & Maintenance** ⭐⭐
**Problem:** Manual intervention needed for stuck downloads  
**Solution:**
- Auto-cleanup completed torrents from seedbox (>24h old)
- Auto-cleanup VPS files after upload
- Auto-retry failed videos (after 6 hours)
- Database optimization (vacuum, reindex)

**Impact:** Hands-free operation  
**Effort:** 2-3 hours  
**ROI:** High - reduces maintenance

---

### **4.3 Discord/Telegram Notifications** ⭐
**Status:** `notificationService.js` exists but minimal  
**Solution:**
- Daily summary (X completed, Y failed)
- Alert on high failure rate (>20%)
- Alert on disk space <20GB
- Alert on API/seedbox downtime

**Impact:** Instant issue awareness  
**Effort:** 2 hours  
**ROI:** Medium - quality of life

---

## 🎨 **Priority 5: Frontend & User Experience**

### **5.1 Enhanced Queue Dashboard** ⭐⭐
**Current:** Basic HTML page  
**Improvements:**
- Real-time WebSocket updates (no polling)
- Download/upload speed graphs
- Filterable/sortable table
- Bulk actions (retry all failed, delete, prioritize)
- Search by title/TMDB ID
- Dark mode toggle

**Impact:** Better UX and control  
**Effort:** 4-6 hours  
**ROI:** Medium - easier management

---

### **5.2 Public Movie Browser** ⭐⭐
**Problem:** No way to browse available movies  
**Solution:**
- Public-facing movie catalog (React/Vue)
- Grid view with posters
- Search, filter by genre/year/rating
- Direct embed links
- TMDB metadata display

**Impact:** User-friendly content discovery  
**Effort:** 6-8 hours  
**ROI:** High - end-user value

---

### **5.3 API Documentation** ⭐
**Problem:** No API docs for consumers  
**Solution:**
- Swagger/OpenAPI spec
- Interactive API explorer
- Example requests/responses
- Rate limit documentation

**Impact:** Easier integration for partners  
**Effort:** 2-3 hours  
**ROI:** Medium

---

## 💾 **Priority 6: Data Management**

### **6.1 Database Optimization** ⭐⭐
**Current:** SQLite (simple, reliable)  
**Optimizations:**
- Add indexes on `status`, `tmdb_id`, `priority`
- VACUUM on schedule (weekly)
- Archive old logs (>30 days)
- Implement database backups

**Impact:** Faster queries at scale  
**Effort:** 1-2 hours  
**ROI:** Medium (important at 5K+ videos)

---

### **6.2 Duplicate Detection** ⭐⭐
**Problem:** Might add same movie multiple times  
**Solution:**
- Check TMDB ID before adding
- Check file hash before uploading
- Merge duplicate entries
- Return existing embed URL if duplicate

**Impact:** Save bandwidth and storage  
**Effort:** 1-2 hours  
**ROI:** Medium

---

## 🧪 **Priority 7: Advanced Features**

### **7.1 Quality Profiles** ⭐
**Problem:** One-size-fits-all quality settings  
**Solution:**
- Profile 1: 720p (fast, small files)
- Profile 2: 1080p (balanced)
- Profile 3: 1080p BluRay only (quality)
- Profile 4: 2160p/4K (premium)
- Per-video quality override

**Impact:** Flexibility for different use cases  
**Effort:** 2-3 hours  
**ROI:** Low (nice-to-have)

---

### **7.2 Multi-Language Support** ⭐
**Problem:** English-only content  
**Solution:**
- Language detection in torrents
- Multi-audio track support
- Subtitle auto-download (OpenSubtitles API)
- Language filter in searches

**Impact:** International audience support  
**Effort:** 4-6 hours  
**ROI:** Low-Medium (depends on audience)

---

### **7.3 Content Moderation** ⭐
**Problem:** No filtering for inappropriate content  
**Solution:**
- TMDB content rating checks (PG, PG-13, R, NC-17)
- Genre blacklist/whitelist
- Keyword filtering (block adult content)
- Manual approval queue

**Impact:** Family-friendly option  
**Effort:** 2-3 hours  
**ROI:** Low (depends on audience)

---

## 📋 **Recommended Implementation Order**

### **Phase 1: Quick Wins (This Week)** 🚀
1. ✅ **Increase to 20 concurrent** (5 min)
2. ✅ **Retry 166 failed videos** (10 min)
3. ✅ **Torrent health verification** (2 hours)
4. ✅ **Dynamic timeout** (30 min)
5. ✅ **Enhanced auto-queue** (2 hours)

**Total:** ~6 hours | **Impact:** Massive reliability boost

---

### **Phase 2: Content Growth (Next Week)** 📈
1. ✅ **TMDB Popular auto-queue** (2 hours)
2. ✅ **IMDB Top 250** (2 hours)
3. ✅ **TV Show auto-discovery** (4 hours)
4. ✅ **Failed video retry system** (3 hours)

**Total:** ~11 hours | **Impact:** 500-1000 new videos/week

---

### **Phase 3: UX & Polish (Ongoing)** ✨
1. ✅ **Health dashboard** (4 hours)
2. ✅ **Enhanced queue UI** (6 hours)
3. ✅ **Public movie browser** (8 hours)
4. ✅ **Discord notifications** (2 hours)

**Total:** ~20 hours | **Impact:** Professional product

---

## 🎯 **My Recommendation: Start Here**

### **Immediate Action (Next 30 Minutes):**
1. **Increase concurrent downloads to 20** (test for 1 hour)
2. **Retry all 166 failed videos** (fresh torrent selection)
3. **Monitor resource usage** (disk, RAM, CPU)

### **Today (Next 2-4 Hours):**
4. **Implement torrent health verification** (prevent dead torrents)
5. **Enable TMDB Popular auto-queue** (passive content growth)

### **This Week:**
6. **Failed video retry system** (recover 100+ movies)
7. **TV Show auto-discovery** (expand to TV market)
8. **Health dashboard** (monitoring & alerts)

---

## 📊 **Expected Results After Phase 1:**

| Metric | Current | Target | Improvement |
|--------|---------|--------|-------------|
| **Success Rate** | 85% | 95%+ | +10% |
| **Throughput** | 570/hour | 750/hour | +32% |
| **Failed Videos** | 166 | <50 | -70% |
| **Content Library** | 963 movies | 1,500+ | +56% |
| **Manual Work** | High | Minimal | Automated |
| **Uptime** | Manual | 99%+ | Hands-free |

---

## 🤔 **What Should We Tackle First?**

**Vote for your priority:**
1. 🚀 **Performance** (20 concurrent, faster processing)
2. 📈 **Content Growth** (auto-queue, TV shows)
3. 🛡️ **Reliability** (retry system, health checks)
4. 🎨 **User Experience** (better dashboard, public browser)

**My recommendation:** Start with **Performance + Reliability** (Phase 1), then **Content Growth** (Phase 2).

This gets you to 1,500+ movies with 95% success rate in ~1 week! 🎉


