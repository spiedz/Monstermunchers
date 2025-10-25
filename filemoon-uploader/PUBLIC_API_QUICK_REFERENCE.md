# 🚀 Public API Quick Reference

## **All Available Endpoints**

### 📋 **Browse Content**

```bash
# List all movies (paginated)
GET http://91.98.78.170:3001/public/movies?page=1&limit=20&sort=recent

# Sort options: recent, title, rating
GET http://91.98.78.170:3001/public/movies?sort=rating&limit=50

# List all TV shows with episodes
GET http://91.98.78.170:3001/public/shows?page=1&limit=20
```

### 🎬 **Get Specific Content**

```bash
# Get specific movie by TMDB ID
GET http://91.98.78.170:3001/public/movie/{tmdb_id}

# Get specific TV episode
GET http://91.98.78.170:3001/public/tv/{tmdb_id}/{season}/{episode}
```

### 🔍 **Search**

```bash
# Search movies
GET http://91.98.78.170:3001/public/search/movie?query=inception

# Search TV shows
GET http://91.98.78.170:3001/public/search/tv?query=stranger+things
```

---

## **Response Format**

### Movies List Response:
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
      "rating": "9.3",
      "genres": ["Drama", "Crime"]
    }
  ]
}
```

### TV Shows List Response:
```json
{
  "success": true,
  "total": 2,
  "page": 1,
  "limit": 20,
  "results": [
    {
      "id": 66732,
      "title": "Stranger Things",
      "poster": "https://image.tmdb.org/t/p/w500/...",
      "rating": "8.6",
      "genres": ["Drama", "Sci-Fi & Fantasy"],
      "seasons": {
        "1": [
          { "episode": 1, "title": "Chapter One", "embed_url": "..." }
        ]
      },
      "total_seasons": 3,
      "total_episodes": 24
    }
  ]
}
```

---

## **Quick Test Commands**

```bash
# Test with curl
curl "http://91.98.78.170:3001/public/movies?limit=5"
curl "http://91.98.78.170:3001/public/shows"
curl "http://91.98.78.170:3001/public/movie/278"

# Test with JavaScript
fetch('http://91.98.78.170:3001/public/movies?limit=10')
  .then(res => res.json())
  .then(data => console.log(data));
```

---

## **Integration Examples**

### React Component:

```jsx
import { useState, useEffect } from 'react';

function MovieBrowser() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://91.98.78.170:3001/public/movies?limit=50&sort=rating')
      .then(res => res.json())
      .then(data => {
        setMovies(data.results);
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div className="movie-grid">
      {movies.map(movie => (
        <div key={movie.id} className="movie-card">
          <img src={movie.poster} alt={movie.title} />
          <h3>{movie.title} ({movie.year})</h3>
          <p>⭐ {movie.rating} • {movie.quality}</p>
          <a href={movie.embed_url} target="_blank">Watch Now</a>
        </div>
      ))}
    </div>
  );
}
```

### Next.js Server Component:

```jsx
async function getMovies() {
  const res = await fetch('http://91.98.78.170:3001/public/movies?limit=100', {
    cache: 'no-store' // or use revalidate: 60 for ISR
  });
  return res.json();
}

export default async function MoviesPage() {
  const data = await getMovies();
  
  return (
    <div>
      <h1>All Movies ({data.total})</h1>
      <div className="grid">
        {data.results.map(movie => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
      </div>
    </div>
  );
}
```

---

## **Current Status**

- ✅ **141 movies** with embed URLs
- ✅ **2 TV shows** (Stranger Things, Rick & Morty)
- ✅ **24 Stranger Things episodes** (S1-S3)
- ✅ **16 Rick & Morty episodes** (S1, S5)
- ✅ All embed URLs point to SeekStreaming
- ✅ Auto-sync runs every 3 minutes

---

## **API Features**

- ✅ **No Authentication** - Public access for your streaming site
- ✅ **CORS Enabled** - Works from any domain
- ✅ **Pagination** - Handle large libraries efficiently
- ✅ **Sorting** - Recent, title, or rating
- ✅ **Search** - Find specific content
- ✅ **Real-time Updates** - New uploads appear automatically
- ✅ **SeekStreaming Integration** - Direct embed links

---

**Ready to integrate! 🎉**

Use these endpoints in your streaming site to display all available content!






