# 🎬 FileMoon Integration Guide for MonsterMunchers

Complete guide for integrating your FileMoon uploader (91.98.78.170:3001) as a premium video source for MonsterMunchers streaming website.

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Setup Instructions](#setup-instructions)
4. [API Reference](#api-reference)
5. [Frontend Components](#frontend-components)
6. [Testing](#testing)
7. [Deployment](#deployment)
8. [Troubleshooting](#troubleshooting)
9. [Advanced Usage](#advanced-usage)

---

## 🎯 Overview

### What is This Integration?

This integration connects your MonsterMunchers streaming website with your FileMoon uploader service, allowing you to:

- **Self-host premium content** on FileMoon
- **Automatically prioritize** self-hosted videos over external embeds
- **Display "Premium HD" badges** for self-hosted content
- **Manage uploads** directly from the MonsterMunchers admin panel
- **Track statistics** on uploaded content

### Benefits

✅ **Better quality** - Direct control over video quality and encoding  
✅ **Faster loading** - No external embed delays  
✅ **More reliable** - No external service downtime  
✅ **Cost effective** - Use your existing FileMoon account  
✅ **Professional** - "Premium HD" branding for self-hosted content

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    MonsterMunchers Frontend                  │
│                                                               │
│  ┌─────────────────┐         ┌──────────────────────┐      │
│  │  Movie/Series   │         │  FileMoonAdminPanel  │      │
│  │  Detail Pages   │         │  (Admin Only)        │      │
│  └────────┬────────┘         └──────────┬───────────┘      │
│           │                              │                   │
│           ├──────────────────────────────┤                   │
│           │                              │                   │
│  ┌────────▼────────────────────────────▼───────────┐       │
│  │  filemoonIntegrationService.ts                   │       │
│  │  - getMovieSource()                              │       │
│  │  - getSeriesSource()                             │       │
│  │  - getStats()                                    │       │
│  │  - requestUpload()                               │       │
│  └───────────────┬──────────────────────────────────┘       │
│                  │                                           │
└──────────────────┼───────────────────────────────────────────┘
                   │
                   │ HTTP Request
                   ▼
┌──────────────────────────────────────────────────────────────┐
│              MonsterMunchers Backend (PHP)                    │
│                                                               │
│  ┌────────────────────────────────────────────────────┐     │
│  │  /public/api/video-source.php                      │     │
│  │  - Validates requests                              │     │
│  │  - Proxies to FileMoon API                         │     │
│  │  - Returns embed URLs                              │     │
│  └──────────────┬─────────────────────────────────────┘     │
│                 │                                            │
└─────────────────┼────────────────────────────────────────────┘
                  │
                  │ HTTP Request (cURL)
                  ▼
┌──────────────────────────────────────────────────────────────┐
│              FileMoon Uploader Service                        │
│              http://91.98.78.170:3001/api                    │
│                                                               │
│  ┌────────────────────────────────────────────────────┐     │
│  │  API Endpoints:                                    │     │
│  │  - GET  /videos?tmdb_id=123&status=completed      │     │
│  │  - GET  /stats                                     │     │
│  │  - POST /videos (add to queue)                    │     │
│  │  - POST /queue/bulk (bulk add)                    │     │
│  └────────────────────────────────────────────────────┘     │
│                                                               │
└───────────────────────────────────────────────────────────────┘
```

### Data Flow

1. **User visits movie page** on MonsterMunchers
2. **Frontend service** checks if video is self-hosted via PHP proxy
3. **PHP proxy** queries FileMoon uploader API
4. If **self-hosted**: Return FileMoon embed URL with "Premium HD" badge
5. If **not self-hosted**: Fall back to external embed sources

---

## 🚀 Setup Instructions

### Prerequisites

- ✅ FileMoon uploader running on 91.98.78.170:3001
- ✅ MonsterMunchers streaming website (React app)
- ✅ PHP backend for MonsterMunchers
- ✅ Node.js & npm installed

### Step 1: Environment Configuration

Create a `.env` file in your `streaming-app` directory:

```bash
# Copy the example file
cp env.example .env

# Edit .env and add your configuration
nano .env
```

**Required Variables:**

```bash
# FileMoon API Base URL
REACT_APP_FILEMOON_API=http://91.98.78.170:3001/api

# FileMoon API Key (get from your uploader's .env file)
# Required for admin features (stats, upload requests)
REACT_APP_FILEMOON_API_KEY=your-secret-api-key-here

# Optional: Enable self-hosted priority
REACT_APP_PRIORITIZE_SELF_HOSTED=true
```

**Get Your API Key:**

```bash
# SSH into your FileMoon uploader server
ssh root@91.98.78.170

# View the API key
cat /root/filemoon-uploader/.env | grep API_SECRET
# Copy the value shown after API_SECRET=
```

### Step 2: Install Dependencies

```bash
cd streaming-app
npm install
```

All required TypeScript services are already included in the codebase:
- `src/services/filemoonIntegrationService.ts`
- `src/services/videoSourceService.ts`
- `public/api/video-source.php`

### Step 3: Update Backend PHP

The PHP proxy (`public/api/video-source.php`) is already configured. Ensure your PHP environment has cURL enabled:

```bash
# Check if cURL is enabled
php -i | grep cURL

# If not installed:
sudo apt-get install php-curl
sudo systemctl restart apache2  # or nginx
```

### Step 4: Deploy Frontend

```bash
cd streaming-app

# Build production bundle
npm run build

# Deploy to your VPS
# (Use your existing deploy script)
./deploy.bat  # or ./deploy.sh
```

### Step 5: Test the Integration

**Test 1: Check API Connection**

Visit your admin panel at:
```
https://monstermunchers.club/admin/filemoon
```

You should see:
- ✅ "API Online" indicator
- Statistics dashboard
- Recent videos list

**Test 2: Test a Movie**

1. Add a movie to your FileMoon uploader
2. Wait for it to complete (status = "completed")
3. Visit the movie page on MonsterMunchers
4. You should see a **"PREMIUM HD"** badge
5. Video should load from FileMoon embed

---

## 📡 API Reference

### Frontend Service (TypeScript)

#### Get Movie Source

```typescript
import filemoonIntegrationService from './services/filemoonIntegrationService';

// Get self-hosted movie source
const source = await filemoonIntegrationService.getMovieSource(603); // TMDB ID

if (source) {
  console.log('Embed URL:', source.url);
  console.log('Provider:', source.provider);
  console.log('Quality:', source.quality);
  console.log('File Size:', source.file_size_mb, 'MB');
}
```

#### Get Series Source

```typescript
// Get self-hosted series episode
const source = await filemoonIntegrationService.getSeriesSource(
  66732, // TMDB ID (Stranger Things)
  2,     // Season
  1      // Episode
);
```

#### Get Statistics

```typescript
// Get FileMoon uploader stats
const stats = await filemoonIntegrationService.getStats();

console.log('Total videos:', stats.total);
console.log('Completed:', stats.completed);
console.log('Total size:', stats.totalSizeGB, 'GB');
```

#### Request Upload

```typescript
// Request a new movie upload
const result = await filemoonIntegrationService.requestUpload(
  'The Matrix',  // title
  603,           // TMDB ID
  'movie',       // type
  undefined,     // season (for series)
  undefined,     // episode (for series)
  10             // priority (0-10, higher = faster)
);

if (result.success) {
  console.log('Video added! ID:', result.video_id);
}
```

### Backend API (PHP)

#### Get Video by TMDB ID

**Endpoint:** `GET /api/video-source.php`

**Parameters:**
- `tmdb_id` (required): TMDB ID of the movie/series
- `type` (required): `movie` or `series`
- `season` (conditional): Required if type=series
- `episode` (conditional): Required if type=series

**Example (Movie):**
```bash
curl "https://monstermunchers.club/api/video-source.php?tmdb_id=603&type=movie"
```

**Response (Success):**
```json
{
  "success": true,
  "embed_url": "https://filemoon.sx/e/abc123xyz",
  "download_link": "https://filemoon.sx/d/abc123xyz/The.Matrix.1999.1080p.mkv",
  "file_code": "abc123xyz",
  "title": "The Matrix",
  "quality": "1080p",
  "file_size": 3221225472,
  "file_size_mb": 3072.00,
  "source": "monstermunchers-filemoon",
  "provider": "MonsterMunchers (Premium HD)",
  "video_id": 42,
  "completed_at": "2025-10-13T12:30:00Z",
  "metadata": {
    "type": "movie",
    "season": null,
    "episode": null,
    "year": 1999,
    "runtime": 136,
    "imdb_rating": 8.7
  }
}
```

**Response (Not Found):**
```json
{
  "success": false,
  "message": "Video not yet available",
  "code": "NOT_FOUND",
  "requested": {
    "tmdb_id": 603,
    "type": "movie",
    "season": null,
    "episode": null
  }
}
```

**Example (TV Series):**
```bash
curl "https://monstermunchers.club/api/video-source.php?tmdb_id=66732&type=series&season=2&episode=1"
```

---

## 🎨 Frontend Components

### 1. Premium HD Badge

**Component:** `src/components/PremiumHDBadge.tsx`

**Usage:**

```tsx
import PremiumHDBadge from './components/PremiumHDBadge';

// In your movie/series detail page:
<PremiumHDBadge
  isSelfHosted={true}
  quality="1080p"
  file_size_mb={3072}
/>
```

**Output:**

```
┌─────────────────────────────────────────┐
│ 👑 PREMIUM 1080P  │ 1080p │ 3.0 GB     │
└─────────────────────────────────────────┘
   Purple gradient    Blue    Gray
   badge with pulse   badge   badge
```

### 2. FileMoon Admin Panel

**Component:** `src/components/FileMoonAdminPanel.tsx`

**Usage:**

Add to your admin routes:

```tsx
import FileMoonAdminPanel from './components/FileMoonAdminPanel';

// In your router:
<Route path="/admin/filemoon" element={<FileMoonAdminPanel />} />
```

**Features:**

- **Statistics Tab**: View upload stats, status breakdown, content types
- **Recent Videos Tab**: List of recently completed uploads
- **Request Upload Tab**: Form to request new movie/series uploads

### 3. Video Source Integration

**In Movie Detail Page:**

```tsx
import { videoSourceService } from './services/videoSourceService';
import PremiumHDBadge from './components/PremiumHDBadge';

function MovieDetailPage() {
  const [videoSource, setVideoSource] = useState(null);
  const [isSelfHosted, setIsSelfHosted] = useState(false);
  
  useEffect(() => {
    async function loadSource() {
      // This automatically checks FileMoon first
      const source = await videoSourceService.getMonsterMunchersSource(movie.id);
      
      if (source) {
        setVideoSource(source);
        setIsSelfHosted(source.isSelfHosted || false);
      }
    }
    
    loadSource();
  }, [movie.id]);
  
  return (
    <div>
      <h1>{movie.title}</h1>
      
      {isSelfHosted && (
        <PremiumHDBadge
          isSelfHosted={true}
          quality={videoSource.quality}
          file_size_mb={videoSource.file_size_mb}
        />
      )}
      
      {videoSource && (
        <iframe
          src={videoSource.url}
          allowFullScreen
        />
      )}
    </div>
  );
}
```

---

## 🧪 Testing

### Test Checklist

#### ✅ Backend API Tests

```bash
# Test 1: Check if PHP API is accessible
curl "https://monstermunchers.club/api/video-source.php?tmdb_id=603&type=movie"

# Expected: JSON response with success=true or success=false

# Test 2: Test with a known completed video
curl "https://monstermunchers.club/api/video-source.php?tmdb_id=YOUR_COMPLETED_MOVIE_ID&type=movie"

# Expected: embed_url in response

# Test 3: Test series endpoint
curl "https://monstermunchers.club/api/video-source.php?tmdb_id=66732&type=series&season=1&episode=1"

# Test 4: Test with invalid TMDB ID
curl "https://monstermunchers.club/api/video-source.php?tmdb_id=999999999&type=movie"

# Expected: success=false, code=NOT_FOUND
```

#### ✅ FileMoon API Tests

```bash
# Test 1: Check API health
curl "http://91.98.78.170:3001/health"

# Expected: {"status":"ok", ...}

# Test 2: Get all completed videos
curl "http://91.98.78.170:3001/api/videos?status=completed&limit=5"

# Expected: Array of video objects

# Test 3: Get stats
curl "http://91.98.78.170:3001/api/stats"

# Expected: Stats object with total, completed, etc.
```

#### ✅ Frontend Integration Tests

1. **Test Premium Badge Display**
   - Upload a test movie to FileMoon
   - Wait for completion
   - Visit the movie page on MonsterMunchers
   - ✅ Premium HD badge should appear
   - ✅ Video should load from FileMoon

2. **Test Admin Panel**
   - Visit `/admin/filemoon`
   - ✅ API Online indicator should be green
   - ✅ Statistics should load
   - ✅ Recent videos should display

3. **Test Upload Request**
   - Go to "Request Upload" tab
   - Fill in movie details
   - Click "Request Upload"
   - ✅ Should show success message
   - ✅ Check FileMoon queue for new entry

4. **Test Fallback**
   - Visit a movie page for content NOT on FileMoon
   - ✅ Should fall back to external embed
   - ✅ NO Premium HD badge should appear

---

## 🚢 Deployment

### Production Deployment

```bash
cd streaming-app

# 1. Ensure .env is configured
# (Copy .env.example and fill in REACT_APP_FILEMOON_API_KEY)

# 2. Build production bundle
npm run build

# 3. Deploy to VPS
cd streaming-app && deploy.bat

# 4. Clear browser cache
# Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)
```

### Post-Deployment Checklist

- [ ] API Online indicator shows green
- [ ] Statistics load in admin panel
- [ ] Self-hosted videos show Premium HD badge
- [ ] Videos play from FileMoon embed
- [ ] External embeds still work for non-hosted content
- [ ] Upload request form works

---

## 🐛 Troubleshooting

### Issue: "FileMoon API Offline"

**Symptoms:**
- Red "API Offline" indicator in admin panel
- No self-hosted videos loading

**Solutions:**

1. **Check FileMoon uploader is running:**
   ```bash
   ssh root@91.98.78.170
   pm2 list
   # Should show "filemoon-uploader" as online
   
   # If not running:
   pm2 start filemoon-uploader
   ```

2. **Check firewall:**
   ```bash
   # Ensure port 3001 is open
   sudo ufw status
   sudo ufw allow 3001
   ```

3. **Check API health directly:**
   ```bash
   curl "http://91.98.78.170:3001/health"
   ```

### Issue: "Videos not showing as self-hosted"

**Symptoms:**
- Videos are completed in FileMoon uploader
- But Premium HD badge doesn't appear

**Solutions:**

1. **Check video status:**
   ```bash
   curl "http://91.98.78.170:3001/api/videos?tmdb_id=YOUR_TMDB_ID&status=completed"
   ```

2. **Verify embed_url exists:**
   - Log into FileMoon uploader dashboard
   - Check that video has `embed_url` field populated

3. **Check PHP proxy:**
   ```bash
   curl "https://monstermunchers.club/api/video-source.php?tmdb_id=YOUR_TMDB_ID&type=movie"
   ```

4. **Clear browser cache:**
   - Hard refresh: Ctrl+Shift+R

### Issue: "Can't request uploads"

**Symptoms:**
- "API key required for upload requests" error

**Solutions:**

1. **Ensure API key is set in .env:**
   ```bash
   # Check if API key is in .env
   grep FILEMOON_API_KEY .env
   
   # If empty, add it:
   REACT_APP_FILEMOON_API_KEY=your-api-key-here
   ```

2. **Rebuild frontend:**
   ```bash
   npm run build
   ```

3. **Verify API key is correct:**
   ```bash
   # Test with curl
   curl -H "X-API-Key: YOUR_API_KEY" "http://91.98.78.170:3001/api/stats"
   # Should return stats, not 401 Unauthorized
   ```

### Issue: "CORS errors in console"

**Symptoms:**
- Console shows "CORS policy" errors
- API requests fail

**Solutions:**

1. **Check video-source.php headers:**
   - File should have:
   ```php
   header('Access-Control-Allow-Origin: *');
   header('Access-Control-Allow-Methods: GET, OPTIONS');
   ```

2. **Use PHP proxy instead of direct API calls:**
   - ✅ Good: `/api/video-source.php`
   - ❌ Bad: Direct `http://91.98.78.170:3001` from frontend

---

## 🔥 Advanced Usage

### Bulk Upload from Priority List

Use the existing `PRIORITY_MOVIES_TO_UPLOAD.json` file:

```bash
cd filemoon-uploader

# Load the priority movie list into uploader
node bulk-add-movies.js

# Or use the web UI:
# Visit http://91.98.78.170:3001/queue.html
# Paste contents of PRIORITY_MOVIES_TO_UPLOAD.json
# Click "Bulk Add from JSON"
```

### Custom Video Source Priority

Edit `streaming-app/src/services/videoSourceService.ts`:

```typescript
async getMonsterMunchersSource(tmdbId: number | string): Promise<VideoSource | null> {
  // PRIORITY 1: Self-hosted FileMoon
  const selfHosted = await filemoonIntegrationService.getMovieSource(Number(tmdbId));
  if (selfHosted) return selfHosted;
  
  // PRIORITY 2: External embed source A
  const externalA = await checkExternalSourceA(tmdbId);
  if (externalA) return externalA;
  
  // PRIORITY 3: External embed source B
  const externalB = await checkExternalSourceB(tmdbId);
  if (externalB) return externalB;
  
  return null;
}
```

### Monitor Upload Progress

```typescript
import filemoonIntegrationService from './services/filemoonIntegrationService';

// Get all videos (including in-progress)
const videos = await filemoonIntegrationService.getAllVideos({
  limit: 100
});

// Filter by status
const downloading = videos.filter(v => v.status === 'downloading');
const uploading = videos.filter(v => v.status === 'uploading');

// Display progress
downloading.forEach(v => {
  console.log(`${v.title}: ${(v.download_progress * 100).toFixed(1)}% downloaded`);
});
```

---

## 📚 Additional Resources

- **FileMoon API Documentation:** `/filemoon-uploader/STREAMING_SITE_INTEGRATION.md`
- **Priority Movies List:** `/streaming-app/PRIORITY_MOVIES_TO_UPLOAD.json`
- **Bulk Upload Guide:** `/filemoon-uploader/BULK_ADD_FIX_SUMMARY.md`
- **FileMoon Uploader GitHub:** (if applicable)

---

## ✅ Success Checklist

Your integration is complete when:

- [ ] FileMoon API shows "Online" in admin panel
- [ ] Self-hosted movies display "Premium HD" badge
- [ ] Videos load from FileMoon embeds
- [ ] Statistics dashboard works
- [ ] Upload requests work
- [ ] Bulk upload from JSON works
- [ ] External embeds still work as fallback

---

## 🎉 You're Done!

Your MonsterMunchers streaming website is now fully integrated with your FileMoon uploader!

**Next Steps:**
1. Upload your priority movies using the bulk upload feature
2. Monitor progress in the admin panel
3. Enjoy premium self-hosted content! 🚀

---

**Need Help?** Check the troubleshooting section or review the FileMoon API logs:
```bash
ssh root@91.98.78.170
pm2 logs filemoon-uploader
```




