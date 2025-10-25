# 📦 Bulk Add Movies - JSON Format Guide

## **Endpoint**

```
POST http://91.98.78.170:3001/api/queue/bulk
```

---

## **Request Format**

### Basic Format:

```json
{
  "movies": [
    {
      "title": "The Shawshank Redemption",
      "tmdb_id": 278,
      "priority": 1
    },
    {
      "title": "The Godfather",
      "tmdb_id": 238,
      "priority": 1
    },
    {
      "title": "The Dark Knight",
      "tmdb_id": 155
    }
  ]
}
```

### Field Descriptions:

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `title` | string | ✅ Yes | Movie title |
| `tmdb_id` | number | ⚠️ Optional | TMDB ID (recommended for accuracy) |
| `year` | number | ⚠️ Optional | Release year (helps if no TMDB ID) |
| `priority` | number | ❌ No | 0=normal, 1=high (default: 0) |

---

## **Examples**

### Example 1: With TMDB IDs (Recommended)

```json
{
  "movies": [
    { "title": "Inception", "tmdb_id": 27205, "priority": 1 },
    { "title": "Interstellar", "tmdb_id": 157336 },
    { "title": "The Matrix", "tmdb_id": 603 },
    { "title": "Pulp Fiction", "tmdb_id": 680 },
    { "title": "Forrest Gump", "tmdb_id": 13 }
  ]
}
```

### Example 2: Without TMDB IDs (Uses Title + Year)

```json
{
  "movies": [
    { "title": "Oppenheimer", "year": 2023 },
    { "title": "Barbie", "year": 2023 },
    { "title": "Deadpool & Wolverine", "year": 2024 }
  ]
}
```

### Example 3: Mixed (Some with IDs, some without)

```json
{
  "movies": [
    { "title": "Avatar: The Way of Water", "tmdb_id": 76600, "priority": 1 },
    { "title": "Top Gun: Maverick", "year": 2022 },
    { "title": "Everything Everywhere All at Once", "tmdb_id": 545611 }
  ]
}
```

---

## **Limits & Validation**

- ✅ **Max:** 200 movies per request
- ✅ **Min:** 1 movie
- ⚠️ If `tmdb_id` not provided, system searches TMDB by title + year
- ⚠️ If TMDB match not found, movie is skipped

---

## **Response Format**

```json
{
  "results": [
    {
      "success": true,
      "title": "Inception",
      "id": 123
    },
    {
      "success": false,
      "title": "Unknown Movie",
      "reason": "TMDB not found"
    }
  ],
  "total": 5,
  "added": 4,
  "failed": 1,
  "stats": {
    "duplicates": 0,
    "tmdbNotFound": 1,
    "noTorrents": 0,
    "errors": 0,
    "duration": 45.2,
    "avgTimePerMovie": "9.04"
  }
}
```

---

## **Using cURL**

```bash
curl -X POST http://91.98.78.170:3001/api/queue/bulk \
  -H "Content-Type: application/json" \
  -d '{
    "movies": [
      {"title": "The Matrix", "tmdb_id": 603},
      {"title": "Inception", "tmdb_id": 27205}
    ]
  }'
```

---

## **Using JavaScript/Fetch**

```javascript
const movies = [
  { title: "Inception", tmdb_id: 27205, priority: 1 },
  { title: "The Matrix", tmdb_id: 603 },
  { title: "Interstellar", tmdb_id: 157336 }
];

fetch('http://91.98.78.170:3001/api/queue/bulk', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ movies })
})
.then(res => res.json())
.then(data => {
  console.log(`✅ Added: ${data.added}/${data.total}`);
  console.log(`❌ Failed: ${data.failed}`);
  console.log(`⏱️ Time: ${data.stats.duration}s`);
});
```

---

## **Using Python**

```python
import requests
import json

movies = [
    {"title": "Inception", "tmdb_id": 27205, "priority": 1},
    {"title": "The Matrix", "tmdb_id": 603},
    {"title": "Interstellar", "tmdb_id": 157336}
]

response = requests.post(
    'http://91.98.78.170:3001/api/queue/bulk',
    json={'movies': movies}
)

data = response.json()
print(f"✅ Added: {data['added']}/{data['total']}")
print(f"❌ Failed: {data['failed']}")
print(f"⏱️ Time: {data['stats']['duration']}s")
```

---

## **From JSON File**

### Step 1: Create `movies.json`

```json
{
  "movies": [
    { "title": "Inception", "tmdb_id": 27205 },
    { "title": "The Matrix", "tmdb_id": 603 },
    { "title": "Interstellar", "tmdb_id": 157336 },
    { "title": "The Dark Knight", "tmdb_id": 155 },
    { "title": "Pulp Fiction", "tmdb_id": 680 }
  ]
}
```

### Step 2: Upload

```bash
curl -X POST http://91.98.78.170:3001/api/queue/bulk \
  -H "Content-Type: application/json" \
  -d @movies.json
```

---

## **PowerShell Example**

```powershell
$movies = @(
    @{ title = "Inception"; tmdb_id = 27205 }
    @{ title = "The Matrix"; tmdb_id = 603 }
    @{ title = "Interstellar"; tmdb_id = 157336 }
)

$body = @{ movies = $movies } | ConvertTo-Json -Depth 3

Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/queue/bulk" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

---

## **Tips for Best Results**

### ✅ **DO:**
- Include `tmdb_id` whenever possible (most accurate)
- Include `year` if no TMDB ID available
- Use `priority: 1` for urgent downloads
- Keep batches under 200 movies
- Verify TMDB IDs on themoviedb.org first

### ❌ **DON'T:**
- Send more than 200 movies at once
- Use incorrect TMDB IDs (will download wrong movie!)
- Omit both `tmdb_id` AND `year` (lower accuracy)

---

## **Common Issues**

### Issue: "TMDB not found"
**Solution:** Check the title spelling or provide correct `tmdb_id`

### Issue: "No torrents available"
**Solution:** Movie is too new/rare. Try again later or search manually

### Issue: "Duplicate"
**Solution:** Movie already in queue. Check `/api/videos` endpoint

---

## **Get TMDB IDs**

### Method 1: TMDB Website
1. Go to https://www.themoviedb.org
2. Search for your movie
3. Look at the URL: `https://www.themoviedb.org/movie/603` → ID is **603**

### Method 2: TMDB API
```bash
curl "https://api.themoviedb.org/3/search/movie?api_key=YOUR_KEY&query=Inception"
```

---

**Ready to bulk add! 🚀**






