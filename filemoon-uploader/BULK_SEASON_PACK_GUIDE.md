# 📺 Bulk Add Complete Season Packs - Guide

**Created:** October 15, 2025  
**Status:** ✅ Ready to Use

---

## 🎯 Overview

You can now **bulk add complete TV show seasons** using JSON format! Just provide the show title, TMDB ID, and season number, and the system will:

✅ Fetch episode count from TMDB  
✅ Create entries for ALL episodes in the season  
✅ Search for complete season packs (S01 style)  
✅ Download once and upload all episodes

---

## 📝 JSON Format

```json
[
  {
    "title": "Breaking Bad",
    "tmdb_id": 1396,
    "season": 1,
    "priority": 10
  },
  {
    "title": "Breaking Bad",
    "tmdb_id": 1396,
    "season": 2,
    "priority": 10
  },
  {
    "title": "The Walking Dead",
    "tmdb_id": 1402,
    "season": 1,
    "priority": 8
  }
]
```

---

## 🔧 Fields

### **Required:**
- **`title`** (string) - TV show name (e.g., "Breaking Bad")
- **`season`** (number) - Season number (e.g., 1, 2, 3...)

### **Optional:**
- **`tmdb_id`** (number) - TMDB ID for accurate matching (recommended!)
- **`priority`** (number) - Download priority 0-100 (default: 0, higher = sooner)

---

## 💡 How It Works

### **Step 1: Submit JSON**
```json
[
  {
    "title": "Breaking Bad",
    "tmdb_id": 1396,
    "season": 1,
    "priority": 10
  }
]
```

### **Step 2: System Processes**
```
1. Validates input ✅
2. Searches TMDB for series (if ID not provided) 🔍
3. Fetches season details (episode count) 📊
4. Creates entry for EACH episode 📝
5. Searches for complete season pack torrent 🔎
6. Downloads season pack once ⬇️
7. Extracts and uploads all episodes ⬆️
```

### **Step 3: Result**
```
✅ Successfully added: Breaking Bad Season 1 (13 episodes)
📦 Total episodes queued: 13

Details:
✅ Breaking Bad S1 (13 episodes) - Successfully queued 13 episodes
```

---

## 🚀 Usage

### **Method 1: Web Interface**

1. Open queue manager: `http://91.98.78.170:3001/queue.html`
2. Scroll to "📺 Bulk Add Complete Season Packs (JSON)"
3. Paste your JSON
4. Click "📺 Bulk Add Season Packs"
5. Wait for results

### **Method 2: API Endpoint**

```bash
curl -X POST http://91.98.78.170:3001/api/bulk-add-seasons \
  -H "Content-Type: application/json" \
  -H "X-API-Key: monstermunchers_secret_2025" \
  -d '{
    "seasons": [
      {
        "title": "Breaking Bad",
        "tmdb_id": 1396,
        "season": 1,
        "priority": 10
      }
    ]
  }'
```

---

## 📊 Examples

### **Example 1: Single Season**
```json
[
  {
    "title": "Game of Thrones",
    "tmdb_id": 1399,
    "season": 1,
    "priority": 10
  }
]
```

### **Example 2: Multiple Seasons of Same Show**
```json
[
  {
    "title": "The Walking Dead",
    "tmdb_id": 1402,
    "season": 1,
    "priority": 10
  },
  {
    "title": "The Walking Dead",
    "tmdb_id": 1402,
    "season": 2,
    "priority": 10
  },
  {
    "title": "The Walking Dead",
    "tmdb_id": 1402,
    "season": 3,
    "priority": 10
  }
]
```

### **Example 3: Multiple Shows**
```json
[
  {
    "title": "Breaking Bad",
    "tmdb_id": 1396,
    "season": 1,
    "priority": 10
  },
  {
    "title": "Better Call Saul",
    "tmdb_id": 60059,
    "season": 1,
    "priority": 9
  },
  {
    "title": "Ozark",
    "tmdb_id": 69740,
    "season": 1,
    "priority": 8
  }
]
```

### **Example 4: Without TMDB ID (System will search)**
```json
[
  {
    "title": "Stranger Things",
    "season": 1,
    "priority": 10
  },
  {
    "title": "Stranger Things",
    "season": 2,
    "priority": 10
  }
]
```

---

## 🎨 Response Format

### **Success Response:**
```json
{
  "success": true,
  "added": 3,
  "duplicates": 0,
  "failed": 0,
  "total_episodes": 39,
  "duration_seconds": 12.45,
  "details": [
    {
      "success": true,
      "title": "Breaking Bad",
      "season": 1,
      "episode_count": 13,
      "message": "Successfully queued 13 episodes"
    },
    {
      "success": true,
      "title": "Breaking Bad",
      "season": 2,
      "episode_count": 13,
      "message": "Successfully queued 13 episodes"
    },
    {
      "success": true,
      "title": "Breaking Bad",
      "season": 3,
      "episode_count": 13,
      "message": "Successfully queued 13 episodes"
    }
  ]
}
```

### **Duplicate Response:**
```json
{
  "success": false,
  "skipped": true,
  "title": "Breaking Bad",
  "season": 1,
  "episode_count": 13,
  "message": "Season already in database (13 episodes)"
}
```

---

## ⚠️ Limits & Validation

### **Limits:**
- Maximum **50 seasons** per batch
- Each season can have unlimited episodes

### **Validation:**
- ✅ `title` must be a non-empty string
- ✅ `season` must be a number ≥ 1
- ✅ `tmdb_id` must be a number (if provided)
- ✅ `priority` must be 0-100 (if provided)

### **Duplicate Detection:**
- System checks if season already exists
- If found, skips and reports as duplicate
- No duplicate entries created

---

## 🔍 Finding TMDB IDs

### **Method 1: TMDB Website**
1. Go to https://www.themoviedb.org/
2. Search for your show
3. URL will show ID: `https://www.themoviedb.org/tv/1396-breaking-bad`
4. ID = `1396`

### **Method 2: Skip TMDB ID (System Searches)**
- Just provide title
- System will search TMDB automatically
- May be less accurate for shows with similar names

---

## 💪 Benefits

### **vs. Manual Episode-by-Episode:**
- ✅ **10x Faster** - Add entire season in one go
- ✅ **Single Download** - Downloads season pack once
- ✅ **Auto Episode Count** - Fetches from TMDB
- ✅ **Bulk Processing** - Handle multiple seasons at once
- ✅ **Less Bandwidth** - One download for all episodes

### **vs. Complete Series Feature:**
- ✅ **More Control** - Choose specific seasons
- ✅ **Flexible Priority** - Set different priorities per season
- ✅ **Mix Shows** - Add seasons from multiple shows
- ✅ **Partial Series** - Don't need all seasons at once

---

## 📈 Use Cases

### **Use Case 1: New Show Launch**
Add all available seasons when a new show releases:
```json
[
  {"title": "New Show", "tmdb_id": 12345, "season": 1, "priority": 10},
  {"title": "New Show", "tmdb_id": 12345, "season": 2, "priority": 10},
  {"title": "New Show", "tmdb_id": 12345, "season": 3, "priority": 10}
]
```

### **Use Case 2: Building Content Library**
Bulk add popular shows:
```json
[
  {"title": "Breaking Bad", "tmdb_id": 1396, "season": 1, "priority": 9},
  {"title": "Game of Thrones", "tmdb_id": 1399, "season": 1, "priority": 9},
  {"title": "The Office", "tmdb_id": 2316, "season": 1, "priority": 8},
  {"title": "Friends", "tmdb_id": 1668, "season": 1, "priority": 8}
]
```

### **Use Case 3: Seasonal Updates**
Add new seasons as they release:
```json
[
  {"title": "Stranger Things", "tmdb_id": 66732, "season": 5, "priority": 10},
  {"title": "The Mandalorian", "tmdb_id": 82856, "season": 4, "priority": 10}
]
```

---

## 🐛 Troubleshooting

### **Error: "Season not found or has no episodes"**
**Cause:** Invalid season number or TMDB data unavailable  
**Solution:** Check TMDB website to confirm season exists

### **Error: "Could not find series in TMDB database"**
**Cause:** Title doesn't match TMDB exactly  
**Solution:** Provide TMDB ID manually or adjust title spelling

### **Error: "Season already in database"**
**Cause:** Season was previously added  
**Solution:** This is normal - season won't be duplicated

### **Error: "Maximum 50 seasons per batch"**
**Cause:** Too many seasons in one request  
**Solution:** Split into multiple batches of 50 or less

---

## 🎯 Tips & Best Practices

1. **Always Include TMDB ID** - More accurate, faster processing
2. **Start with Season 1** - Logical order for series
3. **Set Higher Priority** - For shows you want processed first
4. **Check Duplicates** - Review existing queue before adding
5. **Use Batches** - Don't add too many at once (30-40 seasons max)
6. **Monitor Progress** - Check queue manager for status

---

## 📚 API Reference

### **Endpoint:**
```
POST /api/bulk-add-seasons
```

### **Headers:**
```
Content-Type: application/json
X-API-Key: monstermunchers_secret_2025
```

### **Request Body:**
```json
{
  "seasons": [
    {
      "title": "string (required)",
      "tmdb_id": "number (optional)",
      "season": "number (required, >= 1)",
      "priority": "number (optional, 0-100, default: 0)"
    }
  ]
}
```

### **Response:**
```json
{
  "success": "boolean",
  "added": "number",
  "duplicates": "number",
  "failed": "number",
  "total_episodes": "number",
  "duration_seconds": "number",
  "details": [
    {
      "success": "boolean",
      "title": "string",
      "season": "number",
      "episode_count": "number",
      "message": "string"
    }
  ]
}
```

---

## 🎉 Success!

You can now bulk add complete TV show seasons with ease! This feature makes building your streaming library **10x faster** and **much more efficient**.

**Happy Streaming!** 📺🍿

---

**Need Help?** Check the console logs for detailed processing information!


