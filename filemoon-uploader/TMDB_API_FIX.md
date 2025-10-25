# 🎬 TMDB API Fixed - TV Show Lookup Now Working

**Date:** October 14, 2025  
**Status:** ✅ Fixed

---

## 🐛 **Issue**

The queue dashboard was showing 404 errors when trying to look up TV shows:

```
GET http://91.98.78.170:3001/api/tmdb/tv/search?title=Wednesday 404 (Not Found)
GET http://91.98.78.170:3001/api/tmdb/tv/search?title=The%20Simpsons 404 (Not Found)
GET http://91.98.78.170:3001/api/tmdb/tv/search?title=Money%20Heist 404 (Not Found)
```

---

## 🔍 **Root Cause**

The TMDB API key was **missing from the VPS `.env` file**.

- ✅ The API endpoints existed in `src/api.js`
- ✅ The `searchTVShow()` function existed in `src/tmdbService.js`
- ❌ But `TMDB_API_KEY` was not set in `/root/filemoon-uploader/.env`

When the TMDB API key is missing, the service returns:
```javascript
if (!TMDB.API_KEY) {
  return null;  // * TMDB not configured
}
```

This caused the API to return 404 with:
```json
{"error":"TV show not found on TMDB","title":"Wednesday"}
```

---

## ✅ **Fix Applied**

### **1. Added TMDB API Key to VPS:**
```bash
echo 'TMDB_API_KEY=87c9faf23ab25ddb9721b7f23f0c2579' >> /root/filemoon-uploader/.env
```

### **2. Restarted PM2 with Updated Environment:**
```bash
pm2 restart filemoon-uploader --update-env
```

### **3. Updated Local `.env-vps` for Future Deployments:**
```bash
# * TMDB Integration (Movie/TV metadata)
TMDB_API_KEY=87c9faf23ab25ddb9721b7f23f0c2579
```

---

## ✅ **Verification**

All TMDB TV endpoints now working:

### **TV Show Search:**
```bash
curl 'http://localhost:3001/api/tmdb/tv/search?title=Wednesday'
```

**Response:**
```json
{
  "tmdb_id": 119051,
  "name": "Wednesday",
  "first_air_date": "2022-11-23",
  "overview": "Smart, sarcastic and a little dead inside, Wednesday Addams investigates twisted mysteries while making new friends — and foes — at Nevermore Academy."
}
```

### **The Simpsons:**
```json
{
  "tmdb_id": 456,
  "name": "The Simpsons",
  "first_air_date": "1989-12-17",
  "overview": "Set in Springfield, the average American town..."
}
```

### **Money Heist:**
```json
{
  "tmdb_id": 71446,
  "name": "Money Heist",
  "first_air_date": "2017-05-02",
  "overview": "To carry out the biggest heist in history..."
}
```

### **Season Details:**
```bash
curl 'http://localhost:3001/api/tmdb/tv/119051/season/1'
```

**Response:**
```json
{
  "season_number": 1,
  "episode_count": 8,
  "name": "Season 1",
  "air_date": "2022-11-23",
  "episodes": [
    {"episode_number": 1, "name": "Wednesday's Child Is Full of Woe", "air_date": "2022-11-23"},
    {"episode_number": 2, "name": "Woe Is the Loneliest Number", "air_date": "2022-11-23"},
    ...
  ]
}
```

---

## 🎯 **Available TMDB Endpoints**

### **1. Search TV Show:**
```
GET /api/tmdb/tv/search?title=<show_name>
```

**Returns:**
- `tmdb_id`: The Movie Database ID
- `name`: Show name
- `first_air_date`: Premiere date
- `overview`: Description
- `number_of_seasons`: Total seasons (if available)
- `number_of_episodes`: Total episodes (if available)

---

### **2. Get Season Details:**
```
GET /api/tmdb/tv/:tmdb_id/season/:season
```

**Returns:**
- `season_number`: Season number
- `episode_count`: Number of episodes
- `name`: Season name
- `air_date`: Season premiere date
- `overview`: Season description
- `episodes`: Array of episode objects
  - `episode_number`: Episode number
  - `name`: Episode title
  - `air_date`: Air date

---

### **3. Get Video Embed by TMDB ID:**
```
GET /api/embed/:tmdb_id?type=tv&season=1&episode=5
```

**Returns:**
- `embed_url`: SeekStreaming embed URL
- `title`: Video title
- `status`: Video status
- Or `null` if not available

---

## 📊 **Dashboard Integration**

### **TV Show Lookup Feature:**

When users type a TV show name in the queue dashboard:
1. **onblur** event triggers `lookupTVShow()`
2. Calls `/api/tmdb/tv/search?title=<query>`
3. Returns TMDB ID and metadata
4. Auto-fills the TMDB ID field
5. Shows show info (seasons, episodes, etc.)

### **Season/Episode Selection:**

After TMDB ID is populated:
1. Fetches season details from `/api/tmdb/tv/:tmdb_id/season/:season`
2. Displays episode list
3. User selects specific episodes to queue

---

## 🔧 **Configuration**

### **Environment Variable:**
```bash
TMDB_API_KEY=87c9faf23ab25ddb9721b7f23f0c2579
```

### **Config File (`src/config.js`):**
```javascript
export const TMDB = {
  API_KEY: process.env.TMDB_API_KEY || null
};
```

### **Service File (`src/tmdbService.js`):**
```javascript
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export async function searchTVShow(title, year = null) {
  if (!TMDB.API_KEY) {
    return null;  // * TMDB not configured
  }
  
  const params = {
    api_key: TMDB.API_KEY,
    query: title,
    language: 'en-US'
  };
  
  const response = await axios.get(`${TMDB_BASE_URL}/search/tv`, { params });
  return response.data.results[0];
}
```

---

## ✅ **Summary**

### **What Was Fixed:**
- ✅ Added `TMDB_API_KEY` to VPS `.env` file
- ✅ Restarted PM2 with `--update-env`
- ✅ Updated local `.env-vps` for sync
- ✅ Verified all TMDB TV endpoints working

### **Now Working:**
- ✅ TV show search (Wednesday, Simpsons, Money Heist, etc.)
- ✅ Season details lookup
- ✅ Episode list retrieval
- ✅ Dashboard TV show lookup feature
- ✅ Auto-fill TMDB ID

### **User Experience:**
- ✅ Users can search TV shows by name
- ✅ TMDB ID auto-fills
- ✅ Season/episode metadata loads
- ✅ Smooth TV show queueing

---

**Last Updated:** October 14, 2025 01:25 UTC  
**System:** qBittorrent + Prowlarr + TorrentLeech + REPACK/PROPER + TMDB Integration




