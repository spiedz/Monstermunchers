# 🎬 FileMoon Integration - Complete!

## ✅ What Was Done

Your MonsterMunchers streaming website is now fully integrated with your FileMoon uploader at `91.98.78.170:3001`!

---

## 📦 Files Created/Modified

### ✅ Backend (PHP)
- **`public/api/video-source.php`** - Enhanced proxy API with full series support, error handling, and metadata

### ✅ Frontend Services (TypeScript)
- **`src/services/filemoonIntegrationService.ts`** - Complete FileMoon API integration service
- **`src/services/videoSourceService.ts`** - Updated to prioritize self-hosted content

### ✅ UI Components
- **`src/components/PremiumHDBadge.tsx`** - Beautiful "PREMIUM HD" badge for self-hosted content
- **`src/components/FileMoonAdminPanel.tsx`** - Full admin dashboard for managing uploads

### ✅ Configuration
- **`streaming-app/env.example`** - Environment variable template
- **`streaming-app/src/index.css`** - Added badge animations

### ✅ Documentation
- **`FILEMOON_INTEGRATION_GUIDE.md`** - Complete 600+ line integration guide
- **`FILEMOON_INTEGRATION_SUMMARY.md`** - This summary

---

## 🚀 Quick Start

### 1. Configure Environment

```bash
cd streaming-app

# Copy example and edit
cp env.example .env
nano .env

# Add your FileMoon API key:
REACT_APP_FILEMOON_API=http://91.98.78.170:3001/api
REACT_APP_FILEMOON_API_KEY=your-api-key-here
```

**Get your API key:**
```bash
ssh root@91.98.78.170
cat /root/filemoon-uploader/.env | grep API_SECRET
```

### 2. Build & Deploy

```bash
npm run build
cd streaming-app && deploy.bat
```

### 3. Test It

Visit: `https://monstermunchers.club/admin/filemoon`

You should see:
- ✅ **"API Online"** (green indicator)
- ✅ **Statistics** (total videos, completed, etc.)
- ✅ **Recent Videos** table
- ✅ **Request Upload** form

---

## 🎯 How It Works

### Priority System

When a user watches a movie, the system checks sources in this order:

```
1. Self-Hosted FileMoon ⭐ (PRIORITY)
   ↓ If found → Show "PREMIUM HD" badge + FileMoon embed
   ↓ If not found ↓
   
2. External Embed Sources
   ↓ VidSrc, EmbedSu, etc.
```

### User Experience

**Self-Hosted Content:**
```
┌─────────────────────────────────────────────┐
│ The Matrix (1999)                            │
│ 👑 PREMIUM 1080P  │ 1080p │ 3.0 GB         │
│                                              │
│ [FileMoon Video Player - Fast & HD Quality] │
└─────────────────────────────────────────────┘
```

**External Content:**
```
┌─────────────────────────────────────────────┐
│ Some Other Movie (2024)                      │
│                                              │
│ [External Embed Player]                      │
└─────────────────────────────────────────────┘
```

---

## 🛠️ Admin Panel Features

### 📊 Statistics Dashboard
- Total videos count
- Status breakdown (downloading, uploading, completed, failed)
- Content types (movies vs TV shows)
- Total storage used

### 📺 Recent Videos
- List of recently completed uploads
- Quality, file size, completion date
- Sortable table

### ➕ Request Upload
- Add movies/series to FileMoon upload queue
- Set priority (0-10)
- Automatic torrent search
- Real-time status updates

---

## 📋 Usage Examples

### Check if Video is Self-Hosted

```typescript
import { videoSourceService } from './services/videoSourceService';

const isSelfHosted = await videoSourceService.isVideoSelfHosted(
  603,    // TMDB ID (The Matrix)
  'movie' // type
);

console.log('Self-hosted?', isSelfHosted); // true or false
```

### Display Premium Badge

```tsx
import PremiumHDBadge from './components/PremiumHDBadge';

<PremiumHDBadge
  isSelfHosted={true}
  quality="1080p"
  file_size_mb={3072}
  showTooltip={true}
/>
```

### Request Upload

```typescript
import filemoonIntegrationService from './services/filemoonIntegrationService';

const result = await filemoonIntegrationService.requestUpload(
  'Inception',  // title
  27205,        // TMDB ID
  'movie',      // type
  undefined,    // season
  undefined,    // episode
  10            // priority (0-10, 10=highest)
);

if (result.success) {
  console.log('Video ID:', result.video_id);
}
```

### Bulk Upload

```typescript
const result = await filemoonIntegrationService.requestBulkUpload([
  { title: 'The Matrix', tmdb_id: 603, priority: 10 },
  { title: 'Inception', tmdb_id: 27205, priority: 10 },
  { title: 'Interstellar', tmdb_id: 157336, priority: 10 }
]);

console.log(`Added ${result.added} of ${result.total} movies`);
```

---

## 🧪 Testing

### Test Backend API

```bash
# Test movie endpoint
curl "https://monstermunchers.club/api/video-source.php?tmdb_id=603&type=movie"

# Expected: {"success":true,"embed_url":"https://filemoon.sx/e/..."}
```

### Test FileMoon API

```bash
# Check if FileMoon uploader is online
curl "http://91.98.78.170:3001/health"

# Expected: {"status":"ok"}

# Get completed videos
curl "http://91.98.78.170:3001/api/videos?status=completed&limit=5"

# Expected: Array of video objects
```

### Test Frontend

1. **Visit Admin Panel:** `https://monstermunchers.club/admin/filemoon`
   - ✅ Should show "API Online" (green)
   - ✅ Statistics should load
   
2. **Visit Movie Page:** (for a self-hosted movie)
   - ✅ Should show "PREMIUM HD" badge
   - ✅ Video should play from FileMoon

3. **Test Upload Request:**
   - Go to "Request Upload" tab
   - Fill in movie details
   - Click "Request Upload"
   - ✅ Should show success message

---

## 🐛 Common Issues & Fixes

### Issue: "API Offline"

**Fix:**
```bash
# SSH to FileMoon server
ssh root@91.98.78.170

# Check if service is running
pm2 list

# If not running:
pm2 start filemoon-uploader
```

### Issue: "Videos not showing Premium badge"

**Fix:**
1. Check video status in FileMoon uploader:
   ```bash
   curl "http://91.98.78.170:3001/api/videos?tmdb_id=YOUR_ID&status=completed"
   ```

2. Ensure `embed_url` exists in response

3. Clear browser cache (Ctrl+Shift+R)

### Issue: "Can't request uploads"

**Fix:**
1. Ensure `REACT_APP_FILEMOON_API_KEY` is set in `.env`
2. Rebuild: `npm run build`
3. Verify API key is correct:
   ```bash
   curl -H "X-API-Key: YOUR_KEY" "http://91.98.78.170:3001/api/stats"
   ```

---

## 📊 Integration Benefits

### Before Integration:
- ❌ Reliant on external embeds
- ❌ No control over quality
- ❌ External service downtime
- ❌ Slow loading times
- ❌ Generic branding

### After Integration:
- ✅ Self-hosted premium content
- ✅ Full quality control (1080p, 4K)
- ✅ No external dependencies
- ✅ Fast loading (direct from FileMoon)
- ✅ Professional "PREMIUM HD" branding
- ✅ Admin dashboard for management
- ✅ Bulk upload capability

---

## 📈 Next Steps

### Recommended Actions:

1. **Upload Priority Movies**
   ```bash
   cd filemoon-uploader
   # Use PRIORITY_MOVIES_TO_UPLOAD.json
   # Visit http://91.98.78.170:3001/queue.html
   # Paste JSON and click "Bulk Add from JSON"
   ```

2. **Monitor Progress**
   - Visit admin panel: `/admin/filemoon`
   - Check "Statistics" tab for progress
   - View "Recent Videos" as they complete

3. **Customize Branding**
   - Edit `PremiumHDBadge.tsx` to change colors/text
   - Update badge animations in `index.css`

4. **Add More Features**
   - Implement video download button (using `download_link`)
   - Add quality selector (if multiple qualities available)
   - Create user favorites sync with FileMoon

---

## 📚 Full Documentation

For complete API reference, troubleshooting, and advanced usage:

👉 **Read:** `FILEMOON_INTEGRATION_GUIDE.md`

---

## 🎉 Success!

Your integration is complete! Enjoy your premium self-hosted streaming platform! 🚀

**Key Features Now Available:**
- ✅ Self-hosted video priority
- ✅ Premium HD branding
- ✅ Admin management dashboard
- ✅ Bulk upload capability
- ✅ Real-time statistics
- ✅ Automatic fallback to external embeds

**Support:** If you encounter any issues, check the troubleshooting section in `FILEMOON_INTEGRATION_GUIDE.md`

---

**Happy Streaming!** 🎬🍿




