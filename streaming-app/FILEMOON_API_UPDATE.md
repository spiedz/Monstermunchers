# 🎬 FileMoon API Update - TV Series Integration

**Date:** October 15, 2025  
**Status:** ✅ Complete

---

## 📋 Overview

Updated the FileMoon integration to use the new unified API endpoints for both movies and TV series, providing seamless access to self-hosted content with automatic fallback to external embeds.

---

## 🔄 Changes Made

### 1. **Updated API Endpoints**

#### Previous Implementation:
```typescript
// OLD - Multiple fragmented endpoints
Movies: /api/public/video/{tmdb_id}
Series: /api/public/tv/{tmdb_id}/{season}/{episode}
Browse: /api/public/movies, /api/public/series
```

#### New Implementation:
```typescript
// NEW - Unified embed endpoint
Movies:  GET /api/embed/{tmdb_id}?type=movie
Series:  GET /api/embed/{tmdb_id}?type=tv&season=X&episode=Y
Browse:  GET /public/shows?page=1&limit=20
Details: GET /public/shows/{tmdb_id}
```

### 2. **Updated Base URLs**

```typescript
// * Public API for browsing shows/movies
const PUBLIC_API_BASE = 'https://monstermunchers.embedseek.xyz/public'

// * Embed API for getting video sources
const EMBED_API_BASE = 'https://monstermunchers.embedseek.xyz/api/embed'
```

### 3. **Enhanced Features**

#### For Movies:
- ✅ Direct embed URL retrieval via `/api/embed/{tmdb_id}?type=movie`
- ✅ Quality information included in response
- ✅ File size metadata
- ✅ Completion timestamp

#### For TV Series:
- ✅ Per-episode embed URLs via `/api/embed/{tmdb_id}?type=tv&season=X&episode=Y`
- ✅ Supports SeekStreaming (priority) and FileMoon (fallback)
- ✅ Episode-specific metadata
- ✅ Automatic quality detection

#### For Browsing:
- ✅ Paginated results (`page` and `limit` parameters)
- ✅ Total count and pagination info
- ✅ Poster images included
- ✅ Season/episode organization

---

## 🎯 API Flow

### TV Series Playback Flow:

```
1. User browses shows
   ↓
   GET /public/shows?page=1&limit=20
   Returns: List of available shows with posters
   
2. User selects a show (e.g., "Ozark")
   ↓
   GET /public/shows/{tmdb_id}
   Returns: Full show details with all seasons/episodes
   
3. User selects Season 1, Episode 5
   ↓
   GET /api/embed/69740?type=tv&season=1&episode=5
   Returns: { embed_url: "https://monstermunchers.embedseek.xyz/#mlr1" }
   
4. Video player loads embed URL
   ↓
   Plays video with SeekStreaming (priority) or FileMoon (fallback)
```

### Movie Playback Flow:

```
1. User browses movies
   ↓
   GET /public/movies?page=1&limit=20
   Returns: List of available movies
   
2. User selects a movie (e.g., "The Matrix")
   ↓
   GET /api/embed/603?type=movie
   Returns: { embed_url: "https://monstermunchers.embedseek.xyz/#abc123" }
   
3. Video player loads embed URL
   ↓
   Plays video
```

---

## 📊 Updated Service Methods

### `filemoonIntegrationService.ts`

#### 1. `getMovieSource(tmdbId)`
```typescript
// * Uses: GET /api/embed/{tmdb_id}?type=movie
// * Returns: FileMoonVideoSource with embed_url, quality, file_size_mb
```

#### 2. `getSeriesSource(tmdbId, season, episode)`
```typescript
// * Uses: GET /api/embed/{tmdb_id}?type=tv&season=X&episode=Y
// * Returns: FileMoonVideoSource with embed_url for specific episode
// * Supports: SeekStreaming (priority) + FileMoon (fallback)
```

#### 3. `getAllMovies(page, limit)`
```typescript
// * Uses: GET /public/movies?page=1&limit=20
// * Returns: { movies: [], total: 0, page: 1, totalPages: 0 }
```

#### 4. `getAllShows(page, limit)`
```typescript
// * Uses: GET /public/shows?page=1&limit=20
// * Returns: { shows: [], total: 0, page: 1, totalPages: 0 }
// * Includes: Poster images, total episodes/seasons, organized by seasons
```

#### 5. `getShowDetails(tmdbId)` ⭐ NEW
```typescript
// * Uses: GET /public/shows/{tmdb_id}
// * Returns: Full show details with all seasons and episodes
```

---

## 🔧 Integration Points

### Files Modified:
1. ✅ `src/services/filemoonIntegrationService.ts` - Updated API endpoints
2. ✅ `src/services/videoSourceService.ts` - Already integrated (no changes needed)
3. ✅ `src/pages/SeriesDetailPage.tsx` - Already uses videoSourceService (works automatically)
4. ✅ `src/pages/MovieDetailPage.tsx` - Already uses videoSourceService (works automatically)

### How It Works:

**Series Detail Page:**
```typescript
// * When user selects an episode, SeriesDetailPage calls:
const mmSource = await videoSourceService.getMonsterMunchersSeriesSource(
  tmdbId,
  selectedSeason,
  selectedEpisode
);

// * videoSourceService calls filemoonIntegrationService.getSeriesSource()
// * Which now uses: GET /api/embed/{tmdb_id}?type=tv&season=X&episode=Y
```

**Movie Detail Page:**
```typescript
// * When user clicks play, MovieDetailPage calls:
const mmSource = await videoSourceService.getMonsterMunchersSource(tmdbId);

// * videoSourceService calls filemoonIntegrationService.getMovieSource()
// * Which now uses: GET /api/embed/{tmdb_id}?type=movie
```

---

## ✅ Benefits

### Before:
- ❌ Fragmented API endpoints
- ❌ Inconsistent response formats
- ❌ No unified embed endpoint
- ❌ Complex fallback logic

### After:
- ✅ **Unified embed endpoint** for both movies and series
- ✅ **Consistent response format** across all endpoints
- ✅ **SeekStreaming priority** with FileMoon fallback
- ✅ **Paginated browse endpoints** for better performance
- ✅ **Rich metadata** (quality, file size, timestamps)
- ✅ **Automatic fallback** to external embeds if not available

---

## 🧪 Testing

### Test Movie Endpoint:
```bash
curl "https://monstermunchers.embedseek.xyz/api/embed/603?type=movie"

# Expected response:
{
  "embed_url": "https://monstermunchers.embedseek.xyz/#abc123",
  "quality": "1080p",
  "file_size_mb": 3072,
  "id": 123,
  "completed_at": "2025-10-15T10:00:00Z"
}
```

### Test Series Episode Endpoint:
```bash
curl "https://monstermunchers.embedseek.xyz/api/embed/69740?type=tv&season=1&episode=5"

# Expected response:
{
  "embed_url": "https://monstermunchers.embedseek.xyz/#mlr1",
  "quality": "1080p",
  "file_size_mb": 2048,
  "id": 456,
  "completed_at": "2025-10-15T11:00:00Z"
}
```

### Test Browse Shows:
```bash
curl "https://monstermunchers.embedseek.xyz/public/shows?page=1&limit=5"

# Expected response:
{
  "shows": [
    {
      "tmdb_id": 69740,
      "title": "Ozark",
      "poster": "https://...",
      "seasons": [...],
      "total_episodes": 44
    },
    ...
  ],
  "total": 150,
  "page": 1,
  "totalPages": 30
}
```

---

## 📈 Priority System

The video player now follows this priority:

```
1. MonsterMunchers Self-Hosted (via /api/embed) ⭐
   ├─ SeekStreaming (Priority)
   └─ FileMoon (Fallback)
   
2. External Embeds (if #1 not available)
   ├─ VidKing (HD)
   ├─ VidZee (HD)
   ├─ 111Movies
   ├─ VidLink
   └─ Mapple (4K)
```

---

## 🚀 Deployment

### Development:
- API Base: `http://91.98.78.170:3001`
- No changes needed to code
- Endpoints automatically use correct base URL

### Production:
- API Base: `https://monstermunchers.embedseek.xyz`
- Build the app: `npm run build`
- Deploy using: `deploy.bat` or `deploy.ps1`

---

## 📝 Notes

1. **HTTPS in Production:** The API uses `monstermunchers.embedseek.xyz` to avoid mixed content errors
2. **Automatic Fallback:** If FileMoon doesn't have the video, external embeds are used automatically
3. **Premium Badge:** Self-hosted videos show "PREMIUM HD" badge automatically
4. **Pagination:** Browse endpoints support pagination for better performance
5. **Backwards Compatible:** Old code continues to work without changes

---

## 🎉 Success!

Your MonsterMunchers streaming site now has a **unified API** for accessing self-hosted content with automatic fallback to external embeds!

**Key Improvements:**
- ✅ Unified `/api/embed` endpoint for movies and series
- ✅ SeekStreaming priority with FileMoon fallback
- ✅ Paginated browse endpoints (`/public/shows`, `/public/movies`)
- ✅ Rich metadata (quality, file size, timestamps)
- ✅ Automatic external embed fallback
- ✅ Production-ready HTTPS URLs

---

**Happy Streaming!** 🎬🍿


