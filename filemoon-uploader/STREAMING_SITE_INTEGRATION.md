# 🎬 Streaming Site Integration Guide

Complete guide for integrating FileMoon Uploader as a video source for your streaming website.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [API Authentication](#api-authentication)
3. [API Endpoints](#api-endpoints)
4. [Video Data Structure](#video-data-structure)
5. [Frontend Integration](#frontend-integration)
6. [Video Player Integration](#video-player-integration)
7. [Search & Filtering](#search--filtering)
8. [Real-time Updates](#real-time-updates)
9. [Error Handling](#error-handling)
10. [Performance Optimization](#performance-optimization)
11. [Example Implementations](#example-implementations)

---

## Architecture Overview

```
┌─────────────────────┐         ┌──────────────────────┐         ┌─────────────────┐
│  Your Streaming     │  HTTP   │  FileMoon Uploader   │  FTP    │   FileMoon.sx   │
│  Website            │ ◄─────► │  API Server          │ ◄─────► │   (Video Host)  │
│  (Frontend/Backend) │         │  (91.98.78.170:3001) │         │                 │
└─────────────────────┘         └──────────────────────┘         └─────────────────┘
                                          │
                                          │ Downloads
                                          ▼
                                ┌──────────────────────┐
                                │   Seedbox            │
                                │   (Ultra.cc)         │
                                └──────────────────────┘
```

**Base API URL:** `http://91.98.78.170:3001/api`

---

## API Authentication

All API requests require authentication using an API key in the header.

### Get Your API Key

```bash
# Your API key is stored in .env
ssh root@91.98.78.170 "grep API_KEY /root/filemoon-uploader/.env"
```

### Authentication Header

```javascript
headers: {
  'X-API-Key': 'YOUR_API_KEY_HERE',
  'Content-Type': 'application/json'
}
```

### Example: Basic Fetch Request

```javascript
const API_URL = 'http://91.98.78.170:3001/api';
const API_KEY = 'YOUR_API_KEY_HERE';

async function fetchVideos() {
  const response = await fetch(`${API_URL}/videos?status=completed`, {
    headers: {
      'X-API-Key': API_KEY,
      'Content-Type': 'application/json'
    }
  });
  
  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }
  
  return await response.json();
}
```

---

## API Endpoints

### 1. Get Videos (Main Endpoint)

Retrieve videos with filtering, pagination, and search.

**Endpoint:** `GET /api/videos`

**Query Parameters:**

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `status` | string | Filter by status: `completed`, `downloading`, `uploading`, `queued`, `failed` | `status=completed` |
| `type` | string | Filter by type: `movie`, `tv`, `series` | `type=movie` |
| `limit` | number | Max results per page (default: 50, max: 100) | `limit=20` |
| `offset` | number | Skip N results for pagination | `offset=40` |
| `search` | string | Search in title, description | `search=stranger things` |
| `season` | number | Filter TV shows by season | `season=2` |
| `sortBy` | string | Sort field: `created_at`, `title`, `priority` | `sortBy=created_at` |
| `sortOrder` | string | `asc` or `desc` (default: desc) | `sortOrder=desc` |

**Example Request:**

```javascript
// Get completed movies, 20 per page
GET /api/videos?status=completed&type=movie&limit=20&offset=0

// Search for "Stranger Things" episodes
GET /api/videos?search=stranger%20things&type=tv

// Get all Season 2 episodes
GET /api/videos?type=tv&season=2&search=stranger%20things
```

**Response:**

```json
[
  {
    "id": 123,
    "title": "The Batman",
    "type": "movie",
    "status": "completed",
    "tmdb_id": 414906,
    "year": 2022,
    "description": "When a sadistic serial killer begins murdering key political figures...",
    "poster_url": "https://image.tmdb.org/t/p/w500/74xTEgt7R36Fpooo50r9T25onhq.jpg",
    "backdrop_url": "https://image.tmdb.org/t/p/original/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg",
    "embed_url": "https://filemoon.sx/e/abc123xyz",
    "file_code": "abc123xyz",
    "download_link": "https://filemoon.sx/d/abc123xyz/The.Batman.2022.1080p.mkv",
    "file_size": 3221225472,
    "quality": "1080p",
    "runtime": 176,
    "genres": ["Crime", "Drama", "Mystery"],
    "cast": ["Robert Pattinson", "Zoë Kravitz"],
    "imdb_rating": 7.8,
    "created_at": "2025-10-12T10:30:00Z",
    "completed_at": "2025-10-12T12:45:00Z",
    "season": null,
    "episode": null
  },
  {
    "id": 175,
    "title": "Stranger Things",
    "type": "tv",
    "status": "completed",
    "tmdb_id": 66732,
    "season": 2,
    "episode": 1,
    "year": 2017,
    "description": "MADMAX - Max causes trouble at the arcade...",
    "poster_url": "https://image.tmdb.org/t/p/w500/x2LSRK2Cm7MZhjluni1msVJ3wDF.jpg",
    "embed_url": "https://filemoon.sx/e/def456uvw",
    "file_code": "def456uvw",
    "quality": "1080p",
    "runtime": 48,
    "created_at": "2025-10-13T00:15:00Z",
    "completed_at": "2025-10-13T01:20:00Z"
  }
]
```

---

### 2. Get Single Video

Get detailed information about a specific video.

**Endpoint:** `GET /api/videos/:id`

**Example:**

```javascript
GET /api/videos/123

// Response
{
  "id": 123,
  "title": "The Batman",
  "status": "completed",
  "embed_url": "https://filemoon.sx/e/abc123xyz",
  // ... (full video object)
  "logs": [
    {
      "timestamp": "2025-10-12T10:30:00Z",
      "type": "INFO",
      "message": "Video added to queue"
    },
    {
      "timestamp": "2025-10-12T12:45:00Z",
      "type": "SUCCESS",
      "message": "Upload completed"
    }
  ]
}
```

---

### 3. Get Video Statistics

Get overall statistics about your video library.

**Endpoint:** `GET /api/stats`

**Response:**

```json
{
  "total": 97,
  "completed": 91,
  "downloading": 3,
  "uploading": 0,
  "queued": 2,
  "failed": 1,
  "paused": 0,
  "totalSize": 185000000000,
  "totalSizeGB": 172.41,
  "byType": {
    "movie": 85,
    "tv": 12
  },
  "recentlyCompleted": [
    {
      "id": 175,
      "title": "Stranger Things S02E01",
      "completed_at": "2025-10-13T01:20:00Z"
    }
  ]
}
```

---

### 4. Search Videos

Advanced search endpoint with full-text search.

**Endpoint:** `GET /api/videos/search`

**Query Parameters:**

| Parameter | Description | Example |
|-----------|-------------|---------|
| `q` | Search query | `q=batman` |
| `type` | Filter by type | `type=movie` |
| `year` | Filter by year | `year=2022` |
| `genre` | Filter by genre | `genre=action` |
| `minRating` | Minimum IMDB rating | `minRating=7.0` |

**Example:**

```javascript
GET /api/videos/search?q=batman&type=movie&minRating=7.0

// Returns array of matching videos
```

---

### 5. Get TV Show Seasons

Get all available seasons for a TV show.

**Endpoint:** `GET /api/tv/:tmdb_id/seasons`

**Example:**

```javascript
GET /api/tv/66732/seasons  // Stranger Things

// Response
{
  "show": {
    "tmdb_id": 66732,
    "title": "Stranger Things",
    "poster_url": "...",
    "totalSeasons": 4
  },
  "seasons": [
    {
      "season": 1,
      "episodeCount": 8,
      "completed": 8,
      "episodes": [...]
    },
    {
      "season": 2,
      "episodeCount": 9,
      "completed": 4,
      "episodes": [...]
    }
  ]
}
```

---

### 6. Add Video to Queue (Optional)

Allow users to request videos through your site.

**Endpoint:** `POST /api/videos`

**Request Body:**

```json
{
  "title": "Inception",
  "tmdb_id": 27205,
  "type": "movie",
  "priority": 0
}
```

**For TV Episodes:**

```json
{
  "title": "Breaking Bad",
  "tmdb_id": 1396,
  "type": "tv",
  "season": 1,
  "episode": 1,
  "priority": 0
}
```

---

## Video Data Structure

### Video Object Schema

```typescript
interface Video {
  // Identifiers
  id: number;
  tmdb_id: number | null;
  file_code: string | null;
  
  // Basic Info
  title: string;
  type: 'movie' | 'tv' | 'series';
  status: 'queued' | 'downloading' | 'uploading' | 'completed' | 'failed' | 'paused';
  
  // TV Show Specific
  season: number | null;
  episode: number | null;
  
  // Metadata
  year: number | null;
  description: string | null;
  runtime: number | null;  // minutes
  quality: string | null;  // "1080p", "720p", "2160p"
  genres: string[] | null;
  cast: string[] | null;
  imdb_rating: number | null;
  
  // Media URLs
  poster_url: string | null;
  backdrop_url: string | null;
  trailer_url: string | null;
  
  // FileMoon URLs (only when status='completed')
  embed_url: string | null;          // For embedding player
  download_link: string | null;      // Direct download
  file_size: number | null;          // bytes
  
  // Progress Tracking
  download_progress: number | null;  // 0-1 (0% to 100%)
  upload_progress: number | null;    // 0-1
  
  // Timestamps
  created_at: string;      // ISO 8601
  started_at: string | null;
  completed_at: string | null;
  
  // Queue Info
  priority: number;        // Higher = processed first
  retry_count: number;
  error_message: string | null;
}
```

---

## Frontend Integration

### 1. React Example

```jsx
import React, { useState, useEffect } from 'react';

const API_URL = 'http://91.98.78.170:3001/api';
const API_KEY = 'YOUR_API_KEY';

function MovieBrowser() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  
  useEffect(() => {
    fetchMovies();
  }, [page, search]);
  
  async function fetchMovies() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: 'completed',
        type: 'movie',
        limit: 20,
        offset: page * 20,
        sortBy: 'created_at',
        sortOrder: 'desc'
      });
      
      if (search) {
        params.append('search', search);
      }
      
      const response = await fetch(`${API_URL}/videos?${params}`, {
        headers: {
          'X-API-Key': API_KEY
        }
      });
      
      if (!response.ok) throw new Error('Failed to fetch');
      
      const data = await response.json();
      setMovies(data);
    } catch (error) {
      console.error('Error fetching movies:', error);
    } finally {
      setLoading(false);
    }
  }
  
  return (
    <div className="movie-browser">
      <input
        type="search"
        placeholder="Search movies..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      
      {loading ? (
        <div>Loading...</div>
      ) : (
        <div className="movie-grid">
          {movies.map(movie => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      )}
      
      <div className="pagination">
        <button onClick={() => setPage(p => Math.max(0, p - 1))}>
          Previous
        </button>
        <span>Page {page + 1}</span>
        <button onClick={() => setPage(p => p + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

function MovieCard({ movie }) {
  return (
    <div className="movie-card">
      <img src={movie.poster_url} alt={movie.title} />
      <h3>{movie.title}</h3>
      <p>{movie.year} • {movie.quality}</p>
      <div className="rating">⭐ {movie.imdb_rating}</div>
      <a href={`/watch/${movie.id}`}>Watch Now</a>
    </div>
  );
}
```

### 2. Vue.js Example

```vue
<template>
  <div class="streaming-site">
    <h1>Latest Movies</h1>
    
    <div v-if="loading" class="loading">Loading...</div>
    
    <div v-else class="movie-grid">
      <div
        v-for="movie in movies"
        :key="movie.id"
        class="movie-card"
      >
        <img :src="movie.poster_url" :alt="movie.title" />
        <h3>{{ movie.title }}</h3>
        <p>{{ movie.year }} • {{ movie.quality }}</p>
        <router-link :to="`/watch/${movie.id}`">
          Watch Now
        </router-link>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  data() {
    return {
      movies: [],
      loading: true,
      apiUrl: 'http://91.98.78.170:3001/api',
      apiKey: 'YOUR_API_KEY'
    };
  },
  
  mounted() {
    this.fetchMovies();
  },
  
  methods: {
    async fetchMovies() {
      try {
        const response = await fetch(
          `${this.apiUrl}/videos?status=completed&type=movie&limit=20`,
          {
            headers: {
              'X-API-Key': this.apiKey
            }
          }
        );
        
        this.movies = await response.json();
      } catch (error) {
        console.error('Failed to fetch movies:', error);
      } finally {
        this.loading = false;
      }
    }
  }
};
</script>
```

### 3. Vanilla JavaScript Example

```javascript
class StreamingSite {
  constructor(apiUrl, apiKey) {
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
  }
  
  async fetchVideos(filters = {}) {
    const params = new URLSearchParams({
      status: 'completed',
      ...filters
    });
    
    const response = await fetch(`${this.apiUrl}/videos?${params}`, {
      headers: {
        'X-API-Key': this.apiKey
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return await response.json();
  }
  
  renderMovies(movies, container) {
    container.innerHTML = movies.map(movie => `
      <div class="movie-card" data-id="${movie.id}">
        <img src="${movie.poster_url}" alt="${movie.title}">
        <div class="movie-info">
          <h3>${movie.title}</h3>
          <p>${movie.year} • ${movie.quality}</p>
          ${movie.imdb_rating ? `<span class="rating">⭐ ${movie.imdb_rating}</span>` : ''}
          <a href="/watch/${movie.id}" class="watch-btn">Watch Now</a>
        </div>
      </div>
    `).join('');
  }
  
  async searchVideos(query) {
    return await this.fetchVideos({
      search: query,
      limit: 50
    });
  }
}

// Usage
const site = new StreamingSite(
  'http://91.98.78.170:3001/api',
  'YOUR_API_KEY'
);

// Fetch and display movies
site.fetchVideos({ type: 'movie', limit: 20 })
  .then(movies => {
    const container = document.getElementById('movies-container');
    site.renderMovies(movies, container);
  });
```

---

## Video Player Integration

### Using FileMoon Embed URL

```html
<!-- Movie Player Page -->
<!DOCTYPE html>
<html>
<head>
  <title>Watch Movie</title>
  <style>
    .player-container {
      position: relative;
      width: 100%;
      max-width: 1200px;
      margin: 0 auto;
      aspect-ratio: 16 / 9;
    }
    
    iframe {
      width: 100%;
      height: 100%;
      border: none;
    }
  </style>
</head>
<body>
  <div class="player-container">
    <iframe
      id="video-player"
      src=""
      allowfullscreen
      allow="autoplay; encrypted-media"
    ></iframe>
  </div>
  
  <script>
    // Get video ID from URL (e.g., /watch/123)
    const videoId = window.location.pathname.split('/').pop();
    
    async function loadVideo() {
      const response = await fetch(
        `http://91.98.78.170:3001/api/videos/${videoId}`,
        {
          headers: {
            'X-API-Key': 'YOUR_API_KEY'
          }
        }
      );
      
      const video = await response.json();
      
      if (video.status !== 'completed') {
        alert('Video is not ready yet. Status: ' + video.status);
        return;
      }
      
      // Load FileMoon embed
      document.getElementById('video-player').src = video.embed_url;
      
      // Update page info
      document.title = `Watch ${video.title}`;
    }
    
    loadVideo();
  </script>
</body>
</html>
```

### TV Show Episode Player

```javascript
async function loadTVEpisode(showId, season, episode) {
  const response = await fetch(
    `http://91.98.78.170:3001/api/videos?` +
    `tmdb_id=${showId}&season=${season}&episode=${episode}&status=completed`,
    {
      headers: { 'X-API-Key': 'YOUR_API_KEY' }
    }
  );
  
  const videos = await response.json();
  
  if (videos.length === 0) {
    alert('Episode not available');
    return;
  }
  
  const video = videos[0];
  document.getElementById('video-player').src = video.embed_url;
}

// Usage
loadTVEpisode(66732, 2, 1); // Stranger Things S02E01
```

---

## Search & Filtering

### Advanced Search Component

```javascript
class VideoSearch {
  constructor(apiUrl, apiKey) {
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
  }
  
  async search(options = {}) {
    const {
      query = '',
      type = null,
      year = null,
      genre = null,
      minRating = null,
      limit = 20,
      offset = 0
    } = options;
    
    const params = new URLSearchParams({
      status: 'completed',
      limit,
      offset
    });
    
    if (query) params.append('search', query);
    if (type) params.append('type', type);
    if (year) params.append('year', year);
    if (genre) params.append('genre', genre);
    if (minRating) params.append('minRating', minRating);
    
    const response = await fetch(`${this.apiUrl}/videos?${params}`, {
      headers: { 'X-API-Key': this.apiKey }
    });
    
    return await response.json();
  }
  
  async getGenres() {
    // Get all unique genres
    const response = await fetch(`${this.apiUrl}/videos?status=completed&limit=1000`, {
      headers: { 'X-API-Key': this.apiKey }
    });
    
    const videos = await response.json();
    const genres = new Set();
    
    videos.forEach(video => {
      if (video.genres) {
        video.genres.forEach(genre => genres.add(genre));
      }
    });
    
    return Array.from(genres).sort();
  }
}
```

---

## Real-time Updates

### Polling for New Videos

```javascript
class VideoUpdater {
  constructor(apiUrl, apiKey, intervalMs = 30000) {
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
    this.intervalMs = intervalMs;
    this.lastCheck = new Date();
    this.intervalId = null;
  }
  
  start(callback) {
    this.intervalId = setInterval(async () => {
      const newVideos = await this.checkForUpdates();
      if (newVideos.length > 0) {
        callback(newVideos);
      }
    }, this.intervalMs);
  }
  
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }
  
  async checkForUpdates() {
    const response = await fetch(
      `${this.apiUrl}/videos?status=completed&limit=50&sortBy=completed_at&sortOrder=desc`,
      {
        headers: { 'X-API-Key': this.apiKey }
      }
    );
    
    const videos = await response.json();
    
    // Filter videos completed since last check
    const newVideos = videos.filter(video => 
      new Date(video.completed_at) > this.lastCheck
    );
    
    this.lastCheck = new Date();
    return newVideos;
  }
}

// Usage
const updater = new VideoUpdater('http://91.98.78.170:3001/api', 'YOUR_API_KEY');

updater.start((newVideos) => {
  console.log(`${newVideos.length} new videos available!`);
  // Notify user or refresh display
  showNotification(`${newVideos.length} new movies added!`);
});
```

---

## Error Handling

### Robust API Client

```javascript
class FileMoonAPI {
  constructor(baseUrl, apiKey) {
    this.baseUrl = baseUrl;
    this.apiKey = apiKey;
    this.retryAttempts = 3;
    this.retryDelay = 1000;
  }
  
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'X-API-Key': this.apiKey,
      'Content-Type': 'application/json',
      ...options.headers
    };
    
    for (let attempt = 1; attempt <= this.retryAttempts; attempt++) {
      try {
        const response = await fetch(url, {
          ...options,
          headers
        });
        
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error('Resource not found');
          }
          if (response.status === 401) {
            throw new Error('Invalid API key');
          }
          if (response.status === 429) {
            throw new Error('Rate limit exceeded');
          }
          
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        return await response.json();
        
      } catch (error) {
        if (attempt === this.retryAttempts) {
          throw error;
        }
        
        // Exponential backoff
        await new Promise(resolve => 
          setTimeout(resolve, this.retryDelay * attempt)
        );
      }
    }
  }
  
  async getVideos(params = {}) {
    const queryString = new URLSearchParams(params).toString();
    return await this.request(`/videos?${queryString}`);
  }
  
  async getVideo(id) {
    return await this.request(`/videos/${id}`);
  }
  
  async getStats() {
    return await this.request('/stats');
  }
}

// Usage with error handling
const api = new FileMoonAPI('http://91.98.78.170:3001/api', 'YOUR_API_KEY');

try {
  const movies = await api.getVideos({
    status: 'completed',
    type: 'movie',
    limit: 20
  });
  
  displayMovies(movies);
  
} catch (error) {
  console.error('Failed to load movies:', error.message);
  showErrorMessage('Unable to load content. Please try again later.');
}
```

---

## Performance Optimization

### 1. Caching Strategy

```javascript
class CachedAPI {
  constructor(apiUrl, apiKey, cacheDuration = 300000) { // 5 min default
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
    this.cacheDuration = cacheDuration;
    this.cache = new Map();
  }
  
  getCacheKey(endpoint, params) {
    return `${endpoint}:${JSON.stringify(params)}`;
  }
  
  async fetch(endpoint, params = {}) {
    const cacheKey = this.getCacheKey(endpoint, params);
    const cached = this.cache.get(cacheKey);
    
    // Return cached data if still valid
    if (cached && Date.now() - cached.timestamp < this.cacheDuration) {
      return cached.data;
    }
    
    // Fetch fresh data
    const queryString = new URLSearchParams(params).toString();
    const response = await fetch(`${this.apiUrl}${endpoint}?${queryString}`, {
      headers: { 'X-API-Key': this.apiKey }
    });
    
    const data = await response.json();
    
    // Cache the result
    this.cache.set(cacheKey, {
      data,
      timestamp: Date.now()
    });
    
    return data;
  }
  
  clearCache() {
    this.cache.clear();
  }
}
```

### 2. Lazy Loading Images

```javascript
// Lazy load poster images
const imageObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const img = entry.target;
      img.src = img.dataset.src;
      img.classList.add('loaded');
      imageObserver.unobserve(img);
    }
  });
});

// Usage
document.querySelectorAll('img[data-src]').forEach(img => {
  imageObserver.observe(img);
});
```

### 3. Pagination with Infinite Scroll

```javascript
class InfiniteScroll {
  constructor(apiClient, container, loadMoreCallback) {
    this.apiClient = apiClient;
    this.container = container;
    this.callback = loadMoreCallback;
    this.page = 0;
    this.loading = false;
    this.hasMore = true;
    
    this.setupScrollListener();
  }
  
  setupScrollListener() {
    window.addEventListener('scroll', () => {
      if (this.shouldLoadMore()) {
        this.loadMore();
      }
    });
  }
  
  shouldLoadMore() {
    if (this.loading || !this.hasMore) return false;
    
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const windowHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;
    
    return scrollTop + windowHeight >= docHeight - 500; // 500px threshold
  }
  
  async loadMore() {
    this.loading = true;
    
    try {
      const videos = await this.apiClient.getVideos({
        status: 'completed',
        limit: 20,
        offset: this.page * 20
      });
      
      if (videos.length < 20) {
        this.hasMore = false;
      }
      
      this.callback(videos);
      this.page++;
      
    } catch (error) {
      console.error('Failed to load more:', error);
    } finally {
      this.loading = false;
    }
  }
}
```

---

## Example Implementations

### Complete Movie Streaming Page

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Streaming Site</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #141414;
      color: #fff;
    }
    
    .header {
      padding: 20px;
      background: linear-gradient(180deg, #000 0%, transparent 100%);
      position: sticky;
      top: 0;
      z-index: 100;
    }
    
    .search-box {
      max-width: 600px;
      margin: 0 auto;
    }
    
    .search-box input {
      width: 100%;
      padding: 15px 20px;
      border-radius: 8px;
      border: none;
      background: rgba(255, 255, 255, 0.1);
      color: #fff;
      font-size: 16px;
    }
    
    .container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    
    .section-title {
      font-size: 24px;
      margin-bottom: 20px;
      font-weight: 600;
    }
    
    .movie-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 20px;
      margin-bottom: 60px;
    }
    
    .movie-card {
      cursor: pointer;
      transition: transform 0.2s;
    }
    
    .movie-card:hover {
      transform: scale(1.05);
    }
    
    .movie-poster {
      width: 100%;
      aspect-ratio: 2/3;
      object-fit: cover;
      border-radius: 8px;
      background: #2a2a2a;
    }
    
    .movie-title {
      margin-top: 10px;
      font-size: 14px;
      font-weight: 500;
    }
    
    .movie-meta {
      font-size: 12px;
      color: #999;
      margin-top: 4px;
    }
    
    .rating {
      display: inline-block;
      background: #e50914;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 12px;
      margin-left: 8px;
    }
    
    .loading {
      text-align: center;
      padding: 40px;
      font-size: 18px;
      color: #999;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="search-box">
      <input
        type="search"
        id="search-input"
        placeholder="Search movies and TV shows..."
      />
    </div>
  </div>
  
  <div class="container">
    <!-- Movies Section -->
    <h2 class="section-title">Latest Movies</h2>
    <div id="movies-grid" class="movie-grid"></div>
    
    <!-- TV Shows Section -->
    <h2 class="section-title">Latest TV Shows</h2>
    <div id="tv-grid" class="movie-grid"></div>
    
    <div id="loading" class="loading" style="display: none;">
      Loading...
    </div>
  </div>
  
  <script>
    const API_URL = 'http://91.98.78.170:3001/api';
    const API_KEY = 'YOUR_API_KEY_HERE';
    
    // Fetch and display movies
    async function loadMovies() {
      try {
        const response = await fetch(
          `${API_URL}/videos?status=completed&type=movie&limit=20&sortBy=completed_at&sortOrder=desc`,
          {
            headers: { 'X-API-Key': API_KEY }
          }
        );
        
        const movies = await response.json();
        displayVideos(movies, 'movies-grid');
        
      } catch (error) {
        console.error('Failed to load movies:', error);
      }
    }
    
    // Fetch and display TV shows
    async function loadTVShows() {
      try {
        const response = await fetch(
          `${API_URL}/videos?status=completed&type=tv&limit=20&sortBy=completed_at&sortOrder=desc`,
          {
            headers: { 'X-API-Key': API_KEY }
          }
        );
        
        const shows = await response.json();
        displayVideos(shows, 'tv-grid');
        
      } catch (error) {
        console.error('Failed to load TV shows:', error);
      }
    }
    
    // Display videos in grid
    function displayVideos(videos, containerId) {
      const container = document.getElementById(containerId);
      
      container.innerHTML = videos.map(video => {
        const title = video.season 
          ? `${video.title} S${String(video.season).padStart(2, '0')}E${String(video.episode).padStart(2, '0')}`
          : video.title;
        
        const meta = [
          video.year,
          video.quality
        ].filter(Boolean).join(' • ');
        
        return `
          <div class="movie-card" onclick="watchVideo(${video.id})">
            <img
              class="movie-poster"
              src="${video.poster_url || 'https://via.placeholder.com/200x300?text=No+Poster'}"
              alt="${title}"
            />
            <div class="movie-title">${title}</div>
            <div class="movie-meta">
              ${meta}
              ${video.imdb_rating ? `<span class="rating">⭐ ${video.imdb_rating}</span>` : ''}
            </div>
          </div>
        `;
      }).join('');
    }
    
    // Watch video
    function watchVideo(videoId) {
      window.location.href = `/watch.html?id=${videoId}`;
    }
    
    // Search functionality
    let searchTimeout;
    document.getElementById('search-input').addEventListener('input', (e) => {
      clearTimeout(searchTimeout);
      
      const query = e.target.value.trim();
      
      if (query.length === 0) {
        loadMovies();
        loadTVShows();
        return;
      }
      
      searchTimeout = setTimeout(async () => {
        try {
          const response = await fetch(
            `${API_URL}/videos?status=completed&search=${encodeURIComponent(query)}&limit=50`,
            {
              headers: { 'X-API-Key': API_KEY }
            }
          );
          
          const results = await response.json();
          
          // Separate movies and TV shows
          const movies = results.filter(v => v.type === 'movie');
          const tvShows = results.filter(v => v.type === 'tv' || v.type === 'series');
          
          displayVideos(movies, 'movies-grid');
          displayVideos(tvShows, 'tv-grid');
          
        } catch (error) {
          console.error('Search failed:', error);
        }
      }, 500);
    });
    
    // Load initial content
    loadMovies();
    loadTVShows();
  </script>
</body>
</html>
```

### Watch Page with FileMoon Player

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Watch</title>
  <style>
    body {
      margin: 0;
      background: #000;
      color: #fff;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    
    .player-wrapper {
      position: relative;
      width: 100%;
      max-width: 1400px;
      margin: 0 auto;
      aspect-ratio: 16 / 9;
      background: #000;
    }
    
    iframe {
      width: 100%;
      height: 100%;
      border: none;
    }
    
    .info {
      max-width: 1400px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    
    .title {
      font-size: 32px;
      font-weight: 700;
      margin-bottom: 12px;
    }
    
    .meta {
      font-size: 16px;
      color: #999;
      margin-bottom: 20px;
    }
    
    .description {
      font-size: 16px;
      line-height: 1.6;
      color: #ccc;
    }
    
    .loading {
      text-align: center;
      padding: 100px 20px;
      font-size: 18px;
    }
  </style>
</head>
<body>
  <div id="loading" class="loading">Loading video...</div>
  
  <div id="player-container" style="display: none;">
    <div class="player-wrapper">
      <iframe id="player" allowfullscreen allow="autoplay; encrypted-media"></iframe>
    </div>
    
    <div class="info">
      <h1 id="title" class="title"></h1>
      <div id="meta" class="meta"></div>
      <p id="description" class="description"></p>
    </div>
  </div>
  
  <script>
    const API_URL = 'http://91.98.78.170:3001/api';
    const API_KEY = 'YOUR_API_KEY_HERE';
    
    // Get video ID from URL
    const params = new URLSearchParams(window.location.search);
    const videoId = params.get('id');
    
    async function loadVideo() {
      if (!videoId) {
        alert('No video ID provided');
        return;
      }
      
      try {
        const response = await fetch(
          `${API_URL}/videos/${videoId}`,
          {
            headers: { 'X-API-Key': API_KEY }
          }
        );
        
        if (!response.ok) {
          throw new Error('Video not found');
        }
        
        const video = await response.json();
        
        if (video.status !== 'completed') {
          alert(`Video is not ready yet. Status: ${video.status}`);
          return;
        }
        
        if (!video.embed_url) {
          alert('Video embed URL not available');
          return;
        }
        
        // Load player
        document.getElementById('player').src = video.embed_url;
        
        // Display info
        const title = video.season
          ? `${video.title} - Season ${video.season} Episode ${video.episode}`
          : video.title;
        
        document.getElementById('title').textContent = title;
        document.title = `Watch ${title}`;
        
        const meta = [
          video.year,
          video.quality,
          video.runtime ? `${video.runtime} min` : null,
          video.imdb_rating ? `⭐ ${video.imdb_rating}` : null
        ].filter(Boolean).join(' • ');
        
        document.getElementById('meta').textContent = meta;
        document.getElementById('description').textContent = 
          video.description || 'No description available.';
        
        // Show player
        document.getElementById('loading').style.display = 'none';
        document.getElementById('player-container').style.display = 'block';
        
      } catch (error) {
        console.error('Failed to load video:', error);
        alert('Failed to load video: ' + error.message);
      }
    }
    
    loadVideo();
  </script>
</body>
</html>
```

---

## Security Best Practices

### 1. Protect API Key

**❌ DON'T expose API key in frontend:**
```javascript
// BAD: Never do this!
const API_KEY = 'your-secret-api-key-12345';
```

**✅ DO use a backend proxy:**

```javascript
// Backend (Node.js/Express example)
app.get('/api/movies', async (req, res) => {
  const response = await fetch(
    'http://91.98.78.170:3001/api/videos?status=completed',
    {
      headers: {
        'X-API-Key': process.env.FILEMOON_API_KEY  // From environment
      }
    }
  );
  
  const data = await response.json();
  res.json(data);
});

// Frontend calls your backend
fetch('/api/movies')  // No API key exposed
  .then(res => res.json())
  .then(movies => displayMovies(movies));
```

### 2. Rate Limiting

Implement rate limiting on your backend to prevent abuse.

### 3. CORS Configuration

If accessing directly from frontend, ensure CORS is configured on the FileMoon API server.

---

## Troubleshooting

### Common Issues

**1. `ERR_PROXY_CONNECTION_FAILED`**
- Check if port 3001 is accessible
- Disable proxy in browser settings
- Use VPN if ISP blocks the port

**2. `401 Unauthorized`**
- Verify API key is correct
- Check `X-API-Key` header is set

**3. Empty `embed_url`**
- Video status must be `completed`
- Check FileMoon upload completed successfully

**4. CORS errors**
- Use backend proxy instead of direct frontend calls
- Or configure CORS on API server

---

## Next Steps

1. **Test the API** - Try fetching videos using curl or Postman
2. **Build Your Frontend** - Use the examples above as a starting point
3. **Implement Backend Proxy** - Secure your API key
4. **Add Features** - Search, filters, user favorites, etc.
5. **Optimize** - Implement caching and lazy loading

---

## Support

For issues or questions:
- Check API health: `http://91.98.78.170:3001/health`
- View logs: `ssh root@91.98.78.170 "pm2 logs filemoon-uploader"`
- Restart API: `ssh root@91.98.78.170 "pm2 restart filemoon-uploader"`

---

**Happy Streaming! 🎬🍿**






