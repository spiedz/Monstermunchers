# 🚀 Quick Start - FileMoon API Integration

**Updated:** October 15, 2025

---

## ✅ What Works Now

Your MonsterMunchers streaming site now uses the **new unified FileMoon API** for both movies and TV series!

### For Movies:
- ✅ Self-hosted FileMoon videos show with "PREMIUM HD" badge
- ✅ Automatic fallback to external embeds if not available
- ✅ Priority: FileMoon → VidKing → VidZee → Others

### For TV Series:
- ✅ Per-episode embed URLs
- ✅ SeekStreaming (priority) + FileMoon (fallback)
- ✅ Automatic external embed fallback
- ✅ Same priority system as movies

---

## 🔧 How It Works

### API Endpoints:

```bash
# Get movie embed
GET https://monstermunchers.embedseek.xyz/api/embed/603?type=movie

# Get series episode embed
GET https://monstermunchers.embedseek.xyz/api/embed/69740?type=tv&season=1&episode=5

# Browse available shows
GET https://monstermunchers.embedseek.xyz/public/shows?page=1&limit=20

# Browse available movies
GET https://monstermunchers.embedseek.xyz/public/movies?page=1&limit=20
```

### Flow Example (TV Series):

```
1. User visits: /series/69740 (Ozark)
   ↓
2. Page loads seasons and episodes from TMDB
   ↓
3. User clicks: Season 1, Episode 5
   ↓
4. System calls: videoSourceService.getMonsterMunchersSeriesSource(69740, 1, 5)
   ↓
5. Service checks: GET /api/embed/69740?type=tv&season=1&episode=5
   ↓
6. If found: Shows embed with "PREMIUM HD" badge
   If not found: Falls back to external embeds (VidKing, VidZee, etc.)
```

---

## 🧪 Test It

### Option 1: Use Test Page
```bash
# Open in browser:
streaming-app/test-filemoon-embed-api.html
```

### Option 2: Manual API Test
```bash
# Test movie
curl "https://monstermunchers.embedseek.xyz/api/embed/603?type=movie"

# Test series
curl "https://monstermunchers.embedseek.xyz/api/embed/69740?type=tv&season=1&episode=5"

# Browse shows
curl "https://monstermunchers.embedseek.xyz/public/shows?page=1&limit=5"
```

---

## 📋 No Configuration Needed!

The new API endpoints are **hardcoded** in the service files, so no `.env` configuration is required!

**Production URLs:**
- Embed API: `https://monstermunchers.embedseek.xyz/api/embed`
- Public API: `https://monstermunchers.embedseek.xyz/public`

**Development URLs:**
- Embed API: `http://91.98.78.170:3001/api/embed`
- Public API: `http://91.98.78.170:3001/public`

The code automatically uses the correct URL based on `NODE_ENV`.

---

## 🎯 What You See on the Site

### Movie Page - With Self-Hosted Video:
```
┌─────────────────────────────────────────────┐
│ The Matrix (1999)                            │
│ 👑 PREMIUM 1080P  │ 1080p │ 3.0 GB         │ ← Premium badge!
│                                              │
│ [FileMoon Player - Fast & HD]               │ ← Your server!
│                                              │
│ Sources:                                     │
│ • MonsterMunchers (Premium HD) ⭐           │
│ • VidKing (HD) - Backup                     │
│ • VidZee (HD) - Secondary                   │
└─────────────────────────────────────────────┘
```

### Movie Page - Without Self-Hosted Video:
```
┌─────────────────────────────────────────────┐
│ Some Movie (2024)                            │
│                                              │
│ [VidKing Player]                            │ ← External embed
│                                              │
│ Sources:                                     │
│ • VidKing (HD) - Primary                    │
│ • VidZee (HD) - Secondary                   │
│ • 111Movies - Tertiary                      │
└─────────────────────────────────────────────┘
```

---

## 🔥 Priority System

When a user plays content, the system checks sources in this order:

```
1. MonsterMunchers Self-Hosted (FileMoon/SeekStreaming) ⭐⭐⭐
   ├─ Fastest loading
   ├─ Best quality (1080p/4K)
   ├─ Shows "PREMIUM HD" badge
   └─ No ads
   
2. VidKing (External Embed) ⭐⭐
   ├─ Good quality
   └─ Reliable uptime
   
3. VidZee (External Embed) ⭐
   ├─ HD quality
   └─ Alternative source
   
4. 111Movies, VidLink, Mapple
   └─ Additional fallbacks
```

---

## 📊 Check What's Available

### See All Self-Hosted Movies:
```bash
curl "https://monstermunchers.embedseek.xyz/public/movies?page=1&limit=100"
```

### See All Self-Hosted Shows:
```bash
curl "https://monstermunchers.embedseek.xyz/public/shows?page=1&limit=100"
```

### Get Specific Show Details:
```bash
curl "https://monstermunchers.embedseek.xyz/public/shows/69740"
```

---

## 🚀 Deploy Your Changes

### Build and Deploy:
```bash
cd streaming-app
npm run build
deploy.bat    # Windows
# or
./deploy.sh   # Linux
```

### Verify:
1. Visit: `https://monstermunchers.club`
2. Go to any movie page (e.g., The Matrix)
3. Look for "PREMIUM HD" badge if video is self-hosted
4. Check browser console for FileMoon logs (in development mode)

---

## 🐛 Troubleshooting

### Issue: No "PREMIUM HD" badge showing

**Solution:**
```bash
# Check if video is actually uploaded to FileMoon
curl "https://monstermunchers.embedseek.xyz/api/embed/603?type=movie"

# Should return:
{
  "embed_url": "https://...",
  "quality": "1080p",
  ...
}

# If returns 404 or error:
# → Video not yet uploaded to FileMoon (this is normal)
# → Will use external embeds automatically
```

### Issue: API not responding

**Solution:**
```bash
# SSH to FileMoon server
ssh root@91.98.78.170

# Check service status
pm2 list

# Restart if needed
pm2 restart filemoon-uploader

# Check logs
pm2 logs filemoon-uploader
```

### Issue: Mixed content error (HTTP/HTTPS)

**Solution:**
The new API uses HTTPS domain (`monstermunchers.embedseek.xyz`) to avoid mixed content errors. No changes needed!

---

## 📚 Documentation

- **Full Guide:** `FILEMOON_API_UPDATE.md`
- **Original Integration:** `FILEMOON_INTEGRATION_SUMMARY.md`
- **Test Page:** `test-filemoon-embed-api.html`

---

## ✨ Summary

🎉 **It Just Works!**

- ✅ No configuration needed
- ✅ Automatic fallback to external embeds
- ✅ Premium badge for self-hosted content
- ✅ Works for both movies and TV series
- ✅ HTTPS to avoid mixed content errors

**Next Steps:**
1. Upload more movies/shows to FileMoon
2. Watch them show up with "PREMIUM HD" badges automatically!

---

**Happy Streaming!** 🎬🍿


