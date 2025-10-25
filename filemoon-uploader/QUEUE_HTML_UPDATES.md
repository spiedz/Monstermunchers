# Queue.html Updates - Enhanced UI with Diagnostics & Actions

## ✅ **Changes Made:**

### 1. **Fixed Active Processing Section**
- **Before:** Basic display showing only title, status, and basic progress
- **After:** 
  - Shows detailed 3-stage pipeline (Seedbox Download → Transfer to VPS → Upload to SeekStreaming)
  - Progress bar now shows percentage inside the bar
  - Displays torrent hash, file size, video ID, and filename
  - Pipeline stages are color-coded (✅ Done, ⏳ Active, ⏸️ Pending)
  - Progress calculation fixed to properly handle 0-50% for seedbox download and 50-100% for VPS transfer

### 2. **Added System Diagnostics Section**
Shows real-time health metrics:
- **API Status:** ✅ Online / ❌ Offline
- **Active Downloads:** Shows current downloads vs max (3)
- **Failure Rate:** Percentage of failed videos (color-coded: green < 20%, yellow < 40%, red >= 40%)
- **Success Rate:** Percentage of completed videos
- **Queue Status:** Number of videos waiting
- **Upload Status:** Current uploads or idle state

### 3. **Added Failed Videos Section**
- Dedicated section showing all failed videos
- Displays:
  - Video title
  - Failure reason (error message)
  - Video ID, failure time, torrent hash
  - **Action buttons:**
    - 🔄 **Retry:** Retry a failed video
    - 🗑️ **Delete:** Remove a failed video from the queue

### 4. **New Features:**
- **Retry Function:** Click retry button to re-queue a failed video
- **Delete Function:** Click delete button to remove any video from the database
- **Better Progress Tracking:** Shows which stage of the pipeline is active
- **Enhanced Info Display:** Shows hash, filename, file size for each active download

### 5. **UI Improvements:**
- Better visual hierarchy with color-coded sections
- Failed videos have a distinct red-tinted background
- Action buttons with hover effects
- Diagnostics use colored indicators (green/yellow/red)
- More detailed information without clutter

---

## 📍 **Access:**
- URL: `http://91.98.78.170:3001/queue.html`
- The page auto-refreshes:
  - Stats & diagnostics: Every 2 seconds
  - Queue list: Every 10 seconds

---

## 🎯 **How to Use New Features:**

### Retry a Failed Video:
1. Scroll to "❌ Failed Videos" section
2. Find the video you want to retry
3. Click the "🔄 Retry" button
4. Confirm the action
5. Video will be re-queued and will start downloading again

### Delete a Video:
1. Find the video in "❌ Failed Videos" section
2. Click the "🗑️ Delete" button
3. Confirm the deletion
4. Video will be removed from the database

### Monitor System Health:
- Check "🔧 System Diagnostics" section at the top
- Green indicators = healthy
- Yellow indicators = warning (but still working)
- Red indicators = error or high failure rate

---

## 🔧 **Technical Details:**

### API Endpoints Used:
- `GET /api/stats` - Get system statistics
- `GET /api/videos` - Get all videos (for active and failed sections)
- `GET /api/queue` - Get queued videos
- `POST /api/videos/:id/retry` - Retry a failed video
- `DELETE /api/videos/:id` - Delete a video

### Auto-Refresh:
- Stats update every 2 seconds
- Queue updates every 10 seconds
- Failed videos update every 2 seconds (with stats)

---

## 📊 **Current System Status:**
```
Total Videos: 101
✅ Completed: 14
❌ Failed: 13
⬇️  Downloading: 3
⬆️  Uploading: 1
⏳ Queued: 70
```

---

## 🎉 **Benefits:**
1. **Better Visibility:** See exactly what stage each video is at
2. **Quick Actions:** Retry or delete failed videos with one click
3. **Health Monitoring:** Know if the system is healthy at a glance
4. **Detailed Info:** See hashes, filenames, and file sizes for debugging
5. **Professional UI:** Color-coded indicators and clean layout

