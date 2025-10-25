# 📺 Webapp Integration API Guide

Complete guide for integrating FileMoon uploader with your streaming webapp.

---

## 🎯 Overview

The FileMoon Uploader provides **3 public API endpoints** (no authentication required) for your webapp to check video availability and get embed links.

---

## 📡 API Endpoints

### **Base URL**
```
http://91.98.78.170:3001
```

### **Important Note About Embed URLs**

FileMoon assigns file codes **after processing**, which can take 5-30 minutes after FTP upload. The system:
1. **Completes videos immediately** after FTP upload with a temporary file code
2. **Background job runs every 5 minutes** to check FileMoon API and update embed URLs
3. **Automatically updates** the database when real file codes become available

Videos are marked as "completed" immediately so the queue keeps moving. The embed URLs are updated within 5-30 minutes automatically.

To manually refresh a video's embed URL:
```bash
POST /api/videos/:id/refresh-embed
Headers: X-API-Key: your_api_key
```

---

### **1. Check Single Video Availability**

**Endpoint:** `GET /api/check-available/:tmdb_id`

Check if a specific movie/episode is available.

#### **Request:**
```http
GET /api/check-available/27205?type=movie
```

Query Parameters:
- `type` - Required: `movie` or `tv`
- `season` - For TV shows only (integer)
- `episode` - For TV shows only (integer)

#### **Response - Available:**
```json
{
  "available": true,
  "embed_url": "https://filemoon.sx/e/abc123xyz",
  "stream_url": "https://filemoon.sx/abc123xyz",
  "file_size": 3578921984,
  "quality": "1080p",
  "uploaded_at": "2025-10-09T05:30:00.000Z"
}
```

#### **Response - Not Available:**
```json
{
  "available": false
}
```

---

### **2. Get All Available Sources**

**Endpoint:** `GET /api/sources`

Get list of all completed videos.

#### **Request:**
```http
GET /api/sources
```

#### **Response:**
```json
{
  "total": 15,
  "sources": [
    {
      "tmdb_id": 27205,
      "type": "movie",
      "title": "Inception (2010)",
      "season": null,
      "episode": null,
      "embed_url": "https://filemoon.sx/e/abc123xyz",
      "stream_url": "https://filemoon.sx/abc123xyz",
      "file_size": 3578921984,
      "quality": "1080p",
      "uploaded_at": "2025-10-09T05:30:00.000Z"
    },
    {
      "tmdb_id": 1396,
      "type": "tv",
      "title": "Breaking Bad - S01E01",
      "season": 1,
      "episode": 1,
      "embed_url": "https://filemoon.sx/e/xyz789abc",
      "stream_url": "https://filemoon.sx/xyz789abc",
      "file_size": 2145728000,
      "quality": "1080p",
      "uploaded_at": "2025-10-09T06:15:00.000Z"
    }
  ]
}
```

---

### **3. Query Completed Videos**

**Endpoint:** `GET /api/completed`

Advanced querying of completed videos.

#### **Request:**
```http
GET /api/completed?tmdb_id=27205&type=movie
```

Query Parameters:
- `tmdb_id` - Filter by TMDB ID (integer)
- `type` - Filter by type: `movie` or `tv`
- `season` - For TV shows (integer)
- `episode` - For TV shows (integer)

#### **Response:**
```json
[
  {
    "id": 5,
    "title": "Inception (2010)",
    "tmdb_id": 27205,
    "type": "movie",
    "season": null,
    "episode": null,
    "status": "completed",
    "filemoon_embed_url": "https://filemoon.sx/e/abc123xyz",
    "filemoon_stream_url": "https://filemoon.sx/abc123xyz",
    "file_size": 3578921984,
    "completed_at": "2025-10-09T05:30:00.000Z"
  }
]
```

---

## 💻 Frontend Integration Examples

### **React/TypeScript Example**

```typescript
// src/services/selfHostedService.ts
const API_BASE = 'http://91.98.78.170:3001/api';

interface VideoSource {
  available: boolean;
  embed_url?: string;
  stream_url?: string;
  file_size?: number;
  quality?: string;
  uploaded_at?: string;
}

export async function checkVideoAvailability(
  tmdb_id: number,
  type: 'movie' | 'tv',
  season?: number,
  episode?: number
): Promise<VideoSource> {
  const params = new URLSearchParams({
    type,
    ...(season && { season: season.toString() }),
    ...(episode && { episode: episode.toString() })
  });
  
  const response = await fetch(
    `${API_BASE}/check-available/${tmdb_id}?${params}`
  );
  
  return response.json();
}

export async function getAllSources() {
  const response = await fetch(`${API_BASE}/sources`);
  return response.json();
}
```

### **Usage in Component**

```typescript
// MoviePlayer.tsx
import { useEffect, useState } from 'react';
import { checkVideoAvailability } from './services/selfHostedService';

function MoviePlayer({ tmdb_id }: { tmdb_id: number }) {
  const [source, setSource] = useState<VideoSource | null>(null);
  
  useEffect(() => {
    checkVideoAvailability(tmdb_id, 'movie').then(setSource);
  }, [tmdb_id]);
  
  if (!source?.available) {
    return <div>Video not available on self-hosted server</div>;
  }
  
  return (
    <iframe
      src={source.embed_url}
      width="100%"
      height="500px"
      allowFullScreen
    />
  );
}
```

---

### **Vanilla JavaScript Example**

```javascript
// Check if movie is available
async function checkMovie(tmdbId) {
  const response = await fetch(
    `http://91.98.78.170:3001/api/check-available/${tmdbId}?type=movie`
  );
  const data = await response.json();
  
  if (data.available) {
    console.log('Embed URL:', data.embed_url);
    return data.embed_url;
  } else {
    console.log('Not available yet');
    return null;
  }
}

// Get all available sources
async function getAllMovies() {
  const response = await fetch('http://91.98.78.170:3001/api/sources');
  const data = await response.json();
  
  console.log(`Found ${data.total} videos`);
  return data.sources;
}
```

---

## 🚀 Auto-Queue System

Automatically add movies/series to be downloaded and uploaded.

### **Setup:**

1. **Edit `auto-queue.txt`:**
   ```
   # Format: Title|Year|TMDB_ID|Type|Priority
   Inception|2010|27205|movie|0
   The Dark Knight|2008|155|movie|5
   Interstellar|2014|157336|movie|0
   ```

2. **Or use PowerShell script:**
   ```powershell
   .\add-to-auto-queue.ps1 -Title "Inception" -Year 2010 -TMDB_ID 27205 -Type movie -Priority 0
   ```

3. **Service automatically processes queue every 5 minutes**

---

### **Queue Format:**

```
Title|Year|TMDB_ID|Type|Priority
```

- **Title** - Movie/show title (required)
- **Year** - Release year (required)
- **TMDB_ID** - TMDB ID for better matching (optional but recommended)
- **Type** - `movie` or `tv` (default: movie)
- **Priority** - 0-100 (higher = processed first, default: 0)

---

### **How It Works:**

1. Service checks `auto-queue.txt` every 5 minutes
2. Picks highest priority item
3. Searches Jackett for best torrent
4. Downloads and uploads to FileMoon
5. Removes from queue file after adding
6. Makes available via API

---

## 📊 Tracking Dashboard

Monitor what's being processed:

```powershell
# View dashboard
.\track.ps1

# Real-time monitoring (updates every 5 seconds)
while ($true) { cls; .\track.ps1; sleep 5 }
```

**Dashboard shows:**
- Statistics (queued, downloading, uploading, completed)
- Active downloads with progress
- Recent videos with embed URLs
- Processing status

---

## 🔄 Workflow Example

### **Complete Integration Workflow:**

1. **User searches for "Inception" on your webapp**

2. **Your frontend checks availability:**
   ```typescript
   const source = await checkVideoAvailability(27205, 'movie');
   ```

3. **If not available (`source.available === false`):**
   - Show "Not available yet" message
   - Optionally: Auto-add to queue via admin panel
   
4. **If available (`source.available === true`):**
   - Display player with `source.embed_url`
   - Show quality badge (`source.quality`)
   - Show file size if needed

5. **Background:** Auto-queue system continuously adds popular movies

---

## 🎬 Admin Integration

For admin panel to manage queue:

```typescript
// Add to auto-queue programmatically
async function addToQueue(title: string, year: number, tmdb_id: number) {
  // SSH to server and append to auto-queue.txt
  // Or create API endpoint for this
  const command = `echo "${title}|${year}|${tmdb_id}|movie|0" >> ~/filemoon-uploader/auto-queue.txt`;
  // Execute via SSH
}

// Check queue status
async function getQueueStatus() {
  const stats = await fetch('http://91.98.78.170:3001/api/stats', {
    headers: { 'X-API-Key': 'monstermunchers_secret_2025' }
  });
  return stats.json();
}
```

---

## 📈 Performance Considerations

### **Caching:**

Cache the `/api/sources` response for 5-10 minutes:

```typescript
let sourcesCache: any = null;
let cacheTime: number = 0;

async function getSources() {
  const now = Date.now();
  
  if (sourcesCache && (now - cacheTime) < 300000) { // 5 min
    return sourcesCache;
  }
  
  const response = await fetch('http://91.98.78.170:3001/api/sources');
  sourcesCache = await response.json();
  cacheTime = now;
  
  return sourcesCache;
}
```

### **Lazy Loading:**

Only check availability when needed:

```typescript
// Don't check availability on every search result
// Only check when user clicks to watch
```

---

## 🔒 Security Notes

- Public endpoints don't require authentication
- Only expose completed videos
- No ability to delete or modify via public API
- Admin actions require `X-API-Key` header

---

## 🐛 Error Handling

```typescript
async function checkVideoSafe(tmdb_id: number) {
  try {
    const response = await fetch(
      `http://91.98.78.170:3001/api/check-available/${tmdb_id}?type=movie`
    );
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Failed to check video availability:', error);
    return { available: false };
  }
}
```

---

## 📚 Next Steps

1. **Test the API:**
   ```powershell
   .\track.ps1  # View current status
   ```

2. **Add movies to queue:**
   ```powershell
   .\add-to-auto-queue.ps1 -Title "Inception" -Year 2010 -TMDB_ID 27205
   ```

3. **Integrate in your webapp:**
   - Use check-available endpoint for on-demand checking
   - Cache sources endpoint for performance
   - Display self-hosted badge when available

4. **Monitor:**
   ```powershell
   while ($true) { cls; .\track.ps1; sleep 5 }
   ```

---

**API is live at: `http://91.98.78.170:3001`** 🚀

