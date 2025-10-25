# 🎬 Streaming Site API Documentation

## Base URL

```
http://91.98.78.170:3001
```

---

## 🔓 Public Endpoints (No Authentication)

These endpoints are **public** and can be called directly from your streaming site's frontend or PHP backend.

---

### 1. Get Embed URL by TMDB ID (Recommended)

**Endpoint**: `GET /api/embed/:tmdb_id`

**Purpose**: Get embed URL for a specific movie/show by TMDB ID

**Parameters**:
- `:tmdb_id` (path) - TMDB ID of the movie/show
- `type` (query, optional) - `movie` or `series` (default: `movie`)
- `season` (query, optional) - Season number (for TV shows)
- `episode` (query, optional) - Episode number (for TV shows)

**Response** (200 OK):
```json
{
  "tmdb_id": 603,
  "title": "The Matrix",
  "type": "movie",
  "season": null,
  "episode": null,
  "embed_url": "https://monstermunchers.embedseek.xyz/#abc123",
  "stream_url": "https://seekstreaming.com/f/abc123",
  "file_size": 3258483058,
  "completed_at": "2025-10-10T02:19:45.324Z"
}
```

**Response** (404 Not Found):
```json
{
  "error": "Video not found",
  "tmdb_id": 603,
  "message": "This video has not been uploaded yet"
}
```

**Examples**:

```javascript
// Movie
fetch('http://91.98.78.170:3001/api/embed/603')
  .then(res => res.json())
  .then(data => console.log(data.embed_url));

// TV Show Episode
fetch('http://91.98.78.170:3001/api/embed/1396?type=series&season=1&episode=1')
  .then(res => res.json())
  .then(data => console.log(data.embed_url));
```

```php
// PHP Example
$tmdb_id = 603; // The Matrix
$url = "http://91.98.78.170:3001/api/embed/{$tmdb_id}";
$response = file_get_contents($url);
$data = json_decode($response, true);

if ($data && isset($data['embed_url'])) {
    $embed_url = $data['embed_url'];
    echo "<iframe src=\"{$embed_url}\" allowfullscreen></iframe>";
} else {
    echo "Video not available yet";
}
```

---

### 2. Get Multiple Completed Videos

**Endpoint**: `GET /api/completed`

**Purpose**: Get list of all completed videos (with optional filters)

**Parameters** (all optional):
- `tmdb_id` (query) - Filter by TMDB ID
- `type` (query) - Filter by type (`movie` or `series`)
- `season` (query) - Filter by season (for TV shows)
- `episode` (query) - Filter by episode (for TV shows)

**Response** (200 OK):
```json
[
  {
    "id": 1,
    "title": "The Matrix",
    "tmdb_id": 603,
    "type": "movie",
    "season": null,
    "episode": null,
    "status": "completed",
    "filemoon_embed_url": "https://monstermunchers.embedseek.xyz/#abc123",
    "filemoon_stream_url": "https://seekstreaming.com/f/abc123",
    "file_size": 3258483058,
    "completed_at": "2025-10-10T02:19:45.324Z"
  },
  ...more videos...
]
```

**Examples**:

```javascript
// Get all completed movies
fetch('http://91.98.78.170:3001/api/completed?type=movie')
  .then(res => res.json())
  .then(videos => console.log(`${videos.length} movies available`));

// Get specific movie by TMDB ID
fetch('http://91.98.78.170:3001/api/completed?tmdb_id=603')
  .then(res => res.json())
  .then(videos => {
    if (videos.length > 0) {
      console.log('Embed URL:', videos[0].filemoon_embed_url);
    }
  });
```

```php
// PHP Example - Get all completed movies
$url = "http://91.98.78.170:3001/api/completed?type=movie";
$response = file_get_contents($url);
$movies = json_decode($response, true);

foreach ($movies as $movie) {
    echo "<h3>{$movie['title']}</h3>";
    echo "<iframe src=\"{$movie['filemoon_embed_url']}\" allowfullscreen></iframe>";
}
```

---

## 🔒 Authenticated Endpoints

These endpoints require the `X-API-Key` header for authentication.

**Header**: `X-API-Key: monstermunchers_secret_2025`

---

### 3. Get System Stats

**Endpoint**: `GET /api/stats`

**Headers**: `X-API-Key: monstermunchers_secret_2025`

**Response**:
```json
{
  "total": 8,
  "queued": 3,
  "downloading": 1,
  "uploading": 0,
  "completed": 4,
  "failed": 0,
  "paused": 0
}
```

**Example**:

```javascript
fetch('http://91.98.78.170:3001/api/stats', {
  headers: {
    'X-API-Key': 'monstermunchers_secret_2025'
  }
})
.then(res => res.json())
.then(stats => console.log(`Completed: ${stats.completed}`));
```

---

### 4. Add Movie to Queue

**Endpoint**: `POST /api/videos`

**Headers**: 
- `X-API-Key: monstermunchers_secret_2025`
- `Content-Type: application/json`

**Body** (with torrent):
```json
{
  "title": "The Matrix",
  "tmdb_id": 603,
  "type": "movie",
  "priority": 10,
  "torrent_magnet": "magnet:?xt=urn:btih:...",
  "torrent_hash": "ABC123..."
}
```

**Body** (auto-search):
```json
{
  "title": "The Matrix",
  "tmdb_id": 603,
  "priority": 10
}
```

**Response**:
```json
{
  "id": 5,
  "title": "The Matrix",
  "tmdb_id": 603,
  "status": "queued"
}
```

---

## 📋 Complete Integration Guide

### For Your Streaming Site (MonsterMunchers)

Here's how to integrate the embed URLs into your existing streaming site:

#### Option 1: Client-Side (JavaScript)

```javascript
// In your MovieDetailPage.tsx or similar
async function getVideoEmbed(tmdbId) {
  try {
    const response = await fetch(
      `http://91.98.78.170:3001/api/embed/${tmdbId}`
    );
    
    if (response.ok) {
      const data = await response.json();
      return data.embed_url;
    } else {
      return null; // Video not available yet
    }
  } catch (error) {
    console.error('Error fetching embed:', error);
    return null;
  }
}

// Usage in your React component
function MoviePlayer({ tmdbId }) {
  const [embedUrl, setEmbedUrl] = useState(null);
  
  useEffect(() => {
    getVideoEmbed(tmdbId).then(setEmbedUrl);
  }, [tmdbId]);
  
  if (!embedUrl) {
    return <div>Video not available yet. Check back later!</div>;
  }
  
  return (
    <iframe 
      src={embedUrl}
      width="100%"
      height="500"
      frameBorder="0"
      allowFullScreen
    />
  );
}
```

#### Option 2: Server-Side (PHP API)

Create a new PHP file: `streaming-app/public/api/get-embed.php`

```php
<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$tmdb_id = $_GET['tmdb_id'] ?? null;

if (!$tmdb_id) {
    http_response_code(400);
    echo json_encode(['error' => 'tmdb_id is required']);
    exit;
}

// Fetch from uploader service
$url = "http://91.98.78.170:3001/api/embed/{$tmdb_id}";

$context = stream_context_create([
    'http' => [
        'timeout' => 5 // 5 second timeout
    ]
]);

$response = @file_get_contents($url, false, $context);

if ($response === false) {
    http_response_code(404);
    echo json_encode([
        'error' => 'Video not found',
        'message' => 'This video has not been uploaded yet'
    ]);
    exit;
}

echo $response;
?>
```

Then from your frontend:

```javascript
// Fetch through your own API
fetch(`/api/get-embed.php?tmdb_id=603`)
  .then(res => res.json())
  .then(data => {
    if (data.embed_url) {
      // Display video player
      document.getElementById('player').src = data.embed_url;
    } else {
      // Show "not available" message
      console.log('Video not uploaded yet');
    }
  });
```

---

## 🎯 Complete Workflow Example

### Scenario: User clicks on "Avengers: Endgame" on your site

```javascript
// 1. User lands on movie page
const tmdbId = 299534; // Avengers: Endgame

// 2. Frontend fetches embed URL
fetch(`http://91.98.78.170:3001/api/embed/${tmdbId}`)
  .then(response => {
    if (response.status === 404) {
      // Movie not uploaded yet
      showFallbackPlayers(); // Show 111Movies, VidZee, etc.
    } else {
      return response.json();
    }
  })
  .then(data => {
    if (data && data.embed_url) {
      // We have it! Show our embed
      showPlayer(data.embed_url);
      hideOtherPlayers(); // Hide 111Movies, VidZee, etc.
    }
  })
  .catch(error => {
    // Network error - show fallback players
    showFallbackPlayers();
  });

function showPlayer(embedUrl) {
  const player = document.getElementById('video-player');
  player.innerHTML = `
    <iframe 
      src="${embedUrl}"
      width="100%"
      height="500"
      frameBorder="0"
      allowFullScreen
      style="border-radius: 8px;"
    ></iframe>
  `;
}

function showFallbackPlayers() {
  // Show your existing 111Movies, VidZee, MappleTV, VidLink players
  document.getElementById('fallback-players').style.display = 'block';
}
```

---

## 🔄 Checking if Video is Available

### Before requesting from user

```javascript
async function isVideoAvailable(tmdbId) {
  try {
    const response = await fetch(
      `http://91.98.78.170:3001/api/embed/${tmdbId}`
    );
    return response.ok;
  } catch {
    return false;
  }
}

// Usage
const available = await isVideoAvailable(603);
if (available) {
  console.log('We have this movie!');
} else {
  console.log('Not uploaded yet');
}
```

---

## 📊 Get All Available Movies

```javascript
async function getAllAvailableMovies() {
  const response = await fetch(
    'http://91.98.78.170:3001/api/completed?type=movie'
  );
  const movies = await response.json();
  
  // Build a lookup map
  const availableMovies = {};
  movies.forEach(movie => {
    if (movie.tmdb_id) {
      availableMovies[movie.tmdb_id] = movie.filemoon_embed_url;
    }
  });
  
  return availableMovies;
}

// Usage
const available = await getAllAvailableMovies();
console.log(`${Object.keys(available).length} movies available`);

// Check if specific movie is available
if (available[603]) {
  console.log('The Matrix embed:', available[603]);
}
```

---

## 🎬 TV Shows Support

### Get specific episode

```javascript
// Breaking Bad Season 1 Episode 1
const tmdbId = 1396; // Breaking Bad TMDB ID
const season = 1;
const episode = 1;

fetch(`http://91.98.78.170:3001/api/embed/${tmdbId}?type=series&season=${season}&episode=${episode}`)
  .then(res => res.json())
  .then(data => {
    console.log('Episode embed:', data.embed_url);
  });
```

---

## 🚀 Performance Tips

### 1. Cache Results

```javascript
const embedCache = {};

async function getVideoEmbedCached(tmdbId) {
  if (embedCache[tmdbId]) {
    return embedCache[tmdbId];
  }
  
  const response = await fetch(
    `http://91.98.78.170:3001/api/embed/${tmdbId}`
  );
  
  if (response.ok) {
    const data = await response.json();
    embedCache[tmdbId] = data.embed_url;
    return data.embed_url;
  }
  
  return null;
}
```

### 2. Prefetch on Page Load

```javascript
// When loading movie page, prefetch embed URL
window.addEventListener('DOMContentLoaded', async () => {
  const tmdbId = getMovieTmdbId(); // Your function
  const embedUrl = await getVideoEmbed(tmdbId);
  
  if (embedUrl) {
    // Prefetch iframe
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = embedUrl;
    document.head.appendChild(link);
  }
});
```

---

## 🔍 CORS Note

The API has CORS enabled for all origins (`*`), so you can call it directly from your frontend without issues.

---

## 📝 Summary

### Best Endpoint for Your Site

```
GET http://91.98.78.170:3001/api/embed/:tmdb_id
```

**Why?**
- ✅ Simple - Just TMDB ID needed
- ✅ Fast - Returns single video
- ✅ Clean - Only returns what you need
- ✅ Public - No authentication required
- ✅ 404 handling - Clear when video not available

**Example Usage**:
```javascript
// Avengers: Endgame (TMDB ID: 299534)
const url = 'http://91.98.78.170:3001/api/embed/299534';
const response = await fetch(url);
const data = await response.json();
// data.embed_url = "https://monstermunchers.embedseek.xyz/#abc123"
```

---

## ❓ FAQ

**Q: What if the movie hasn't been uploaded yet?**  
A: The endpoint returns 404 with `{"error": "Video not found"}`. Show your fallback players (111Movies, VidZee, etc.).

**Q: Can I use this from my React frontend directly?**  
A: Yes! The API has CORS enabled. Just fetch directly.

**Q: Do I need an API key?**  
A: No! The `/api/embed/:tmdb_id` and `/api/completed` endpoints are public.

**Q: How do I know when a new movie is available?**  
A: Either poll `/api/embed/:tmdb_id` periodically, or cache the 404 response and retry later.

**Q: Can I get all 120 completed movies at once?**  
A: Yes! Use `/api/completed?type=movie` to get them all in one request.

---

**Ready to integrate! Start with `/api/embed/:tmdb_id` - it's the simplest way to get embed URLs!** 🚀



