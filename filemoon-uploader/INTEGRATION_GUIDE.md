# 🔗 Streaming App Integration Guide

## How to Use Self-Hosted Videos in Your Streaming App

---

## 🎯 Overview

The FileMoon uploader service provides a **public API endpoint** that your streaming app can query to check if a video is available on FileMoon.

**Workflow:**
1. User clicks on a movie in your streaming app
2. App checks FileMoon uploader API: "Is this movie available?"
3. If yes → Add FileMoon as a video source
4. If no → Use existing sources (VidZee, VidLink, etc.)

---

## 📁 Step 1: Add FileMoon Service

I've created `streaming-app/src/services/filemoonService.ts` for you!

This service provides:
- `checkFileMoonVideo()` - Check if a video is available
- `getAllCompletedVideos()` - Get all uploaded videos
- `requestVideoUpload()` - Request a video to be uploaded (admin only)

---

## 🎬 Step 2: Integrate with Video Player

### Option A: Add FileMoon to Existing Sources

Update `streaming-app/src/components/SimpleVideoPlayer.tsx`:

```typescript
import { useEffect, useState } from 'react';
import { filemoonService } from '../services/filemoonService';

// Inside your component
const [sources, setSources] = useState([...existingSources]);

useEffect(() => {
  // * Check if video is available on FileMoon
  async function checkSelfHosted() {
    const filemoonVideo = await filemoonService.checkFileMoonVideo(
      tmdbId,
      'movie' // or 'series'
    );
    
    if (filemoonVideo) {
      // * Add FileMoon as a source (priority #1!)
      setSources(prev => [
        {
          name: 'FileMoon (Self-Hosted) ⚡',
          embedUrl: filemoonVideo.filemoon_embed_url,
          supported: true,
          quality: '1080p',
          priority: 1 // Make it first choice!
        },
        ...prev
      ]);
    }
  }
  
  checkSelfHosted();
}, [tmdbId]);
```

### Option B: Simpler Integration

```typescript
// Add to your existing sources array
const checkAndAddFileMoon = async () => {
  const fm = await filemoonService.checkFileMoonVideo(tmdbId, 'movie');
  
  if (fm) {
    return {
      name: 'FileMoon (HD)',
      embedUrl: fm.filemoon_embed_url
    };
  }
  return null;
};
```

---

## 📊 Step 3: Configure API URL

### Development (Local Testing)

`.env` in `streaming-app`:
```env
REACT_APP_FILEMOON_API=http://localhost:3001/api
```

### Production (After Deploying to Server)

```env
REACT_APP_FILEMOON_API=http://46.62.199.210:3001/api
```

Or use your domain:
```env
REACT_APP_FILEMOON_API=https://api.monstermunchers.com
```

---

## 🚀 Step 4: Bulk Upload Movies

### Create Your Movie List

Edit `movie-list.txt`:
```
Inception|2010|27205
The Matrix|1999|603
Interstellar|2014|157336
```

Get TMDB IDs from: https://www.themoviedb.org/

### Run Bulk Upload

```powershell
cd C:\Users\marci\Desktop\MonsterMunchers\filemoon-uploader

# Add first 10 movies
.\bulk-add-movies.ps1

# Add first 50 movies
.\bulk-add-movies.ps1 -Limit 50

# Custom movie list
.\bulk-add-movies.ps1 -MovieListFile "top-100-movies.txt"
```

**Output:**
```
Processing: Inception (2010)...
  Added! Video ID: 1
    Quality: BluRay 1080p
    Size: 2.5 GB
    Seeders: 250

Processing: The Matrix (1999)...
  Already uploaded! Embed URL: https://filemoon.sx/e/abc123

========================================
Summary:
  Added: 8
  Skipped: 2 (already uploaded)
  Failed: 0
========================================
```

---

## 📋 Step 5: Track Progress

```powershell
# Watch stats in real-time
.\manage.ps1 -Action stats

# List all videos
.\manage.ps1 -Action list
```

---

## 🎯 Step 6: Popular Movie Lists

I can create pre-made lists for you:

### Top 250 IMDB Movies
```powershell
# Use TMDB API to get top rated movies
# I can create this script if you want
```

### Recent Popular Movies
```powershell
# Get trending movies from TMDB
```

### By Genre
```powershell
# Action, Comedy, Drama, etc.
```

Would you like me to create these auto-populated lists?

---

## 🔄 Automated Workflow

### Daily Auto-Upload Script

Create `auto-upload-trending.ps1`:

```powershell
# Runs daily to upload trending movies
# Get trending from TMDB
# Check if already uploaded
# Auto-add via Jackett
# Schedule with Windows Task Scheduler
```

---

## 📊 Database Tracking

The service automatically tracks:

| Field | Description |
|-------|-------------|
| `tmdb_id` | Unique movie ID |
| `filemoon_embed_url` | Embed URL for player |
| `filemoon_stream_url` | Direct stream URL |
| `completed_at` | When upload finished |
| `status` | Current status |

Your streaming app can query by TMDB ID to get the embed URL!

---

## 🎬 Complete Integration Example

```typescript
// In MovieDetailPage.tsx
import { filemoonService } from '../services/filemoonService';

const MovieDetailPage = () => {
  const [filemoonAvailable, setFilemoonAvailable] = useState(false);
  const [filemoonUrl, setFilemoonUrl] = useState('');
  
  useEffect(() => {
    // Check FileMoon availability
    filemoonService.checkFileMoonVideo(movie.id, 'movie')
      .then(video => {
        if (video) {
          setFilemoonAvailable(true);
          setFilemoonUrl(video.filemoon_embed_url);
        }
      });
  }, [movie.id]);
  
  return (
    <div>
      {filemoonAvailable && (
        <div className="bg-green-500/10 p-4 rounded mb-4">
          ✅ Self-hosted version available!
        </div>
      )}
      
      <VideoPlayer 
        sources={[
          filemoonAvailable && {
            name: 'FileMoon (HD)',
            embedUrl: filemoonUrl
          },
          // ... other sources
        ].filter(Boolean)}
      />
    </div>
  );
};
```

---

## 🚀 Advanced: Auto-Request System

Create a "Request Upload" button in your streaming app:

```typescript
const handleRequestUpload = async () => {
  const result = await filemoonService.requestVideoUpload(
    movie.title,
    movie.id,
    'movie',
    undefined,
    undefined,
    'your_api_key' // Only for admins!
  );
  
  if (result.success) {
    alert('Video added to upload queue!');
  }
};
```

---

## 📈 Monitoring Dashboard

Create an admin page in your streaming app:

```typescript
// AdminPage.tsx - FileMoon Stats Section
const FileMoonStats = () => {
  const [stats, setStats] = useState(null);
  
  useEffect(() => {
    fetch('http://localhost:3001/api/stats', {
      headers: { 'X-API-Key': 'monstermunchers_secret_2025' }
    })
      .then(r => r.json())
      .then(setStats);
  }, []);
  
  return (
    <div className="grid grid-cols-4 gap-4">
      <StatCard title="Total" value={stats?.total} />
      <StatCard title="Queued" value={stats?.queued} color="yellow" />
      <StatCard title="Downloading" value={stats?.downloading} color="blue" />
      <StatCard title="Completed" value={stats?.completed} color="green" />
    </div>
  );
};
```

---

## 🎯 Next Steps

1. ✅ **Create `filemoonService.ts`** (done!)
2. ✅ **Create bulk upload script** (done!)
3. 📝 **Edit `movie-list.txt`** with your movies
4. 🚀 **Run bulk upload**: `.\bulk-add-movies.ps1`
5. ⏰ **Wait for uploads** to complete
6. 🎬 **Integrate** with video player
7. 🎉 **Enjoy** self-hosted videos!

---

Would you like me to:
1. Create a TMDB API script to auto-populate movie lists?
2. Add the FileMoon integration to your existing video player?
3. Create an admin dashboard for managing uploads?

Let me know what you'd like next! 🚀





