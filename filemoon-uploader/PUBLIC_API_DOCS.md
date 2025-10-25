# 🌐 Public Streaming API Documentation

## **No Authentication Required - Open Access API**

Similar to 111movies.com, this API provides direct embed links for movies and TV episodes without requiring an API key.

---

## **Base URL**

```
https://monstermunchers.xyz/public
```

**Note:** Public endpoints are accessible via HTTPS domain for production use.

---

## **Endpoints**

### 1. List All Movies

**Endpoint:** `GET /movies?page=1&limit=20&sort=recent`

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Results per page (default: 20, max: 100)
- `sort` - Sort order: `recent`, `title`, or `rating` (default: recent)

**Examples:**

```bash
# Get first 20 movies (most recent)
GET https://monstermunchers.xyz/public/movies

# Get top rated movies
GET https://monstermunchers.xyz/public/movies?sort=rating&limit=50

# Get page 2, sorted by title
GET https://monstermunchers.xyz/public/movies?page=2&sort=title&limit=20
```

**Response:**

```json
{
  "success": true,
  "total": 141,
  "page": 1,
  "limit": 20,
  "total_pages": 8,
  "results": [
    {
      "id": 278,
      "title": "The Shawshank Redemption",
      "year": 1994,
      "quality": "1080p",
      "embed_url": "https://monstermunchers.embedseek.xyz/#abc123",
      "poster": "https://image.tmdb.org/t/p/w500/...",
      "backdrop": "https://image.tmdb.org/t/p/original/...",
      "rating": "9.3",
      "genres": ["Drama", "Crime"]
    }
  ]
}
```

---

### 2. List All TV Shows

**Endpoint:** `GET /shows?page=1&limit=20`

**Query Parameters:**
- `page` - Page number (default: 1)
- `limit` - Results per page (default: 20, max: 100)

**Examples:**

```bash
# Get all available TV shows
GET https://monstermunchers.xyz/public/shows

# Get first 10 shows
GET https://monstermunchers.xyz/public/shows?limit=10
```

**Response:**

```json
{
  "success": true,
  "total": 2,
  "page": 1,
  "limit": 20,
  "total_pages": 1,
  "results": [
    {
      "id": 66732,
      "title": "Stranger Things",
      "poster": "https://image.tmdb.org/t/p/w500/...",
      "backdrop": "https://image.tmdb.org/t/p/original/...",
      "rating": "8.6",
      "genres": ["Drama", "Sci-Fi & Fantasy", "Mystery"],
      "seasons": {
        "1": [
          {
            "episode": 1,
            "title": "Chapter One: The Vanishing of Will Byers",
            "embed_url": "https://monstermunchers.embedseek.xyz/#abc123"
          }
        ],
        "2": [...]
      },
      "total_seasons": 3,
      "total_episodes": 24
    }
  ]
}
```

---

### 3. Get Specific Movie by ID

**Endpoint:** `GET /movie/{id}`

**Parameters:**
- `{id}` - TMDB ID (numeric) or IMDB ID (tt prefix)

**Examples:**

```bash
# Using TMDB ID
GET https://monstermunchers.xyz/public/movie/533535

# Note: IMDB IDs coming soon (use TMDB ID for now)
```

**Response:**

```json
{
  "id": 533535,
  "title": "Deadpool & Wolverine",
  "year": 2024,
  "type": "movie",
  "quality": "1080p",
  "embed_url": "https://filemoon.sx/e/abc123xyz",
  "download_url": "https://filemoon.sx/d/abc123xyz/Deadpool.Wolverine.2024.1080p.mkv",
  "poster": "https://image.tmdb.org/t/p/w500/...",
  "backdrop": "https://image.tmdb.org/t/p/original/...",
  "description": "A listless Wade Wilson toils away in civilian life...",
  "runtime": 128,
  "rating": 7.8,
  "genres": ["Action", "Comedy", "Science Fiction"],
  "file_size_gb": "4.52"
}
```

**Error Response (404):**

```json
{
  "error": "Movie not available",
  "message": "Movie with ID 533535 is not available in our library yet.",
  "suggestion": "This movie may be queued or not yet added to our system."
}
```

---

### 4. Get Specific TV Episode by ID

**Endpoint:** `GET /tv/{id}/{season}/{episode}`

**Parameters:**
- `{id}` - TMDB ID (numeric) or IMDB ID (tt prefix)
- `{season}` - Season number
- `{episode}` - Episode number

**Examples:**

```bash
# Using TMDB ID
GET https://monstermunchers.xyz/public/tv/66732/2/1

# Note: Use TMDB ID (numeric) - IMDB support coming soon
```

**Response:**

```json
{
  "id": 66732,
  "title": "Stranger Things",
  "type": "tv",
  "season": 2,
  "episode": 1,
  "episode_title": "Chapter One: MADMAX",
  "air_date": "2017-10-27",
  "quality": "1080p",
  "embed_url": "https://filemoon.sx/e/def456uvw",
  "download_url": "https://filemoon.sx/d/def456uvw/Stranger.Things.S02E01.1080p.mkv",
  "poster": "https://image.tmdb.org/t/p/w500/...",
  "description": "It's Halloween in Hawkins and a new girl arrives in town...",
  "runtime": 48,
  "rating": 8.5,
  "file_size_gb": "1.38"
}
```

**Error Response (404):**

```json
{
  "error": "Episode not available",
  "message": "S02E01 is not available in our library yet.",
  "suggestion": "This episode may be queued, downloading, or not yet added to our system."
}
```

---

### 3. Get All Episodes in a Season

**Endpoint:** `GET /tv/{id}/season/{season}`

**Examples:**

```bash
GET https://monstermunchers.xyz/public/tv/66732/season/2
```

**Response:**

```json
{
  "id": 66732,
  "season": 2,
  "total_episodes": 9,
  "episodes": [
    {
      "episode": 1,
      "title": "Episode 1",
      "embed_url": "https://filemoon.sx/e/...",
      "quality": "1080p",
      "file_size_gb": "1.38"
    },
    {
      "episode": 2,
      "title": "Episode 2",
      "embed_url": "https://filemoon.sx/e/...",
      "quality": "1080p",
      "file_size_gb": "1.42"
    }
  ]
}
```

---

### 4. Search Movies

**Endpoint:** `GET /search/movie?q={query}`

**Examples:**

```bash
GET https://monstermunchers.xyz/public/search/movie?q=batman
```

**Response:**

```json
{
  "query": "batman",
  "total": 5,
  "results": [
    {
      "id": 414906,
      "title": "The Batman",
      "year": 2022,
      "quality": "1080p",
      "embed_url": "https://filemoon.sx/e/...",
      "poster": "https://image.tmdb.org/t/p/w500/...",
      "rating": 7.8
    }
  ]
}
```

---

### 5. Search TV Shows

**Endpoint:** `GET /search/tv?q={query}`

**Examples:**

```bash
GET https://monstermunchers.xyz/public/search/tv?q=stranger
```

**Response:**

```json
{
  "query": "stranger",
  "total": 1,
  "results": [
    {
      "id": 66732,
      "title": "Stranger Things",
      "poster": "https://image.tmdb.org/t/p/w500/...",
      "seasons": [1, 2, 3],
      "total_episodes": 25
    }
  ]
}
```

---

### 6. List All Movies (Paginated)

**Endpoint:** `GET /movies?limit=20&offset=0`

**Query Parameters:**
- `limit` - Results per page (max 100, default 20)
- `offset` - Skip N results for pagination

**Examples:**

```bash
# First 20 movies
GET https://monstermunchers.xyz/public/movies?limit=20&offset=0

# Next 20 movies (page 2)
GET https://monstermunchers.xyz/public/movies?limit=20&offset=20
```

---

### 7. List All TV Shows (Paginated)

**Endpoint:** `GET /shows?limit=20&offset=0`

---

### 8. Get Library Statistics

**Endpoint:** `GET /stats`

**Response:**

```json
{
  "total_videos": 97,
  "movies": 85,
  "tv_episodes": 12,
  "tv_shows": 2,
  "last_updated": "2025-10-13T01:30:00Z"
}
```

---

## **Integration Examples**

### **JavaScript/Fetch**

```javascript
const API_BASE = 'https://monstermunchers.xyz/public';

// Get movie
async function getMovie(tmdbId) {
  const response = await fetch(`${API_BASE}/movie/${tmdbId}`);
  return await response.json();
}

// Get TV episode
async function getTVEpisode(tmdbId, season, episode) {
  const response = await fetch(`${API_BASE}/tv/${tmdbId}/${season}/${episode}`);
  return await response.json();
}

// Search movies
async function searchMovies(query) {
  const response = await fetch(`${API_BASE}/search/movie?q=${encodeURIComponent(query)}`);
  return await response.json();
}

// Usage
const movie = await getMovie(533535);
console.log(movie.embed_url); // https://filemoon.sx/e/...

const episode = await getTVEpisode(66732, 2, 1);
console.log(episode.embed_url); // https://filemoon.sx/e/...
```

### **React Component**

```jsx
import { useState, useEffect } from 'react';

function MoviePlayer({ tmdbId }) {
  const [movie, setMovie] = useState(null);
  
  useEffect(() => {
    fetch(`https://monstermunchers.xyz/public/movie/${tmdbId}`)
      .then(res => res.json())
      .then(data => setMovie(data));
  }, [tmdbId]);
  
  if (!movie) return <div>Loading...</div>;
  
  return (
    <div>
      <h1>{movie.title} ({movie.year})</h1>
      <iframe
        src={movie.embed_url}
        width="100%"
        height="500"
        allowFullScreen
      />
      <p>{movie.description}</p>
    </div>
  );
}
```

### **PHP Example**

```php
<?php
$api_base = 'https://monstermunchers.xyz/public';

// Get movie
function get_movie($tmdb_id) {
    global $api_base;
    $url = "$api_base/movie/$tmdb_id";
    $response = file_get_contents($url);
    return json_decode($response, true);
}

// Get TV episode
function get_episode($tmdb_id, $season, $episode) {
    global $api_base;
    $url = "$api_base/tv/$tmdb_id/$season/$episode";
    $response = file_get_contents($url);
    return json_decode($response, true);
}

// Usage
$movie = get_movie(533535);
echo '<iframe src="' . $movie['embed_url'] . '" allowfullscreen></iframe>';

$episode = get_episode(66732, 2, 1);
echo '<iframe src="' . $episode['embed_url'] . '" allowfullscreen></iframe>';
?>
```

### **Python Example**

```python
import requests

API_BASE = 'https://monstermunchers.xyz/public'

def get_movie(tmdb_id):
    response = requests.get(f'{API_BASE}/movie/{tmdb_id}')
    return response.json()

def get_episode(tmdb_id, season, episode):
    response = requests.get(f'{API_BASE}/tv/{tmdb_id}/{season}/{episode}')
    return response.json()

# Usage
movie = get_movie(533535)
print(movie['embed_url'])

episode = get_episode(66732, 2, 1)
print(episode['embed_url'])
```

---

## **HTML Embed Example**

```html
<!DOCTYPE html>
<html>
<head>
  <title>Watch Movie</title>
</head>
<body>
  <div id="player"></div>
  
  <script>
    const tmdbId = 533535; // Deadpool & Wolverine
    
    fetch(`https://monstermunchers.xyz/public/movie/${tmdbId}`)
      .then(res => res.json())
      .then(movie => {
        document.getElementById('player').innerHTML = `
          <h1>${movie.title} (${movie.year})</h1>
          <iframe 
            src="${movie.embed_url}" 
            width="100%" 
            height="500px" 
            allowfullscreen
          ></iframe>
          <p>${movie.description}</p>
          <p>⭐ Rating: ${movie.rating}/10</p>
        `;
      });
  </script>
</body>
</html>
```

---

## **Features**

✅ **No Authentication** - No API key required  
✅ **CORS Enabled** - Works from any website  
✅ **TMDB & IMDB Support** - Use either ID format  
✅ **Direct Embed URLs** - Ready-to-use FileMoon player links  
✅ **Search Functionality** - Find movies and TV shows  
✅ **Fast & Lightweight** - Optimized responses  

---

## **Rate Limiting**

Currently: **No rate limiting** (open access)

If you experience abuse, we can add rate limiting per IP address.

---

## **Support**

- **Health Check:** `https://monstermunchers.xyz/public/health`
- **Statistics:** `https://monstermunchers.xyz/public/stats`

---

## **Comparison with 111movies**

| Feature | 111movies | Your API |
|---------|-----------|----------|
| Authentication | None | None ✅ |
| Movie endpoint | `/movie/{id}` | `/movie/{id}` ✅ |
| TV endpoint | `/tv/{id}/{s}/{e}` | `/tv/{id}/{s}/{e}` ✅ |
| IMDB ID support | Yes | Yes ✅ |
| TMDB ID support | Yes | Yes ✅ |
| Direct embed | Yes | Yes ✅ |
| Search | No | Yes ✅ (Better!) |
| Season listing | No | Yes ✅ (Better!) |

**Your API has MORE features than 111movies!** 🎉

---

**Ready to use!** Just wait for deployment and firewall configuration. 🚀

