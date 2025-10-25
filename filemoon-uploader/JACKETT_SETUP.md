# 🔍 Jackett Integration Guide

Jackett is a **torrent indexer proxy** that searches across multiple torrent sites and provides a unified API. Integrating it makes finding torrents automatic!

**Source**: [Jackett on GitHub](https://github.com/Jackett/Jackett)

## Why Use Jackett?

### Without Jackett
1. Manually search torrent sites
2. Copy magnet link
3. Paste into service

### With Jackett
1. Search: "Inception 2024"
2. Get best torrent automatically
3. Auto-add to FileMoon queue

---

## 📥 Installation

### Windows

1. **Download Jackett**
   - Go to: https://github.com/Jackett/Jackett/releases
   - Download: `Jackett.Binaries.Windows.zip`
   - Extract to a folder (e.g., `C:\Jackett`)

2. **Run Jackett**
   - Double-click `JackettTray.exe`
   - Jackett will start and open in your browser
   - Default URL: http://localhost:9117

3. **Get API Key**
   - In Jackett web UI, top right corner
   - Copy your API key

### Linux/Docker

```bash
# Docker (recommended)
docker run -d \
  --name=jackett \
  -e PUID=1000 \
  -e PGID=1000 \
  -e TZ=Europe/London \
  -p 9117:9117 \
  -v /path/to/jackett/config:/config \
  --restart unless-stopped \
  linuxserver/jackett
```

---

## ⚙️ Configuration

### 1. Add Indexers in Jackett

1. Open Jackett: http://localhost:9117
2. Click **"Add indexer"**
3. Search for your favorite torrent sites:
   - **1337x**
   - **The Pirate Bay**
   - **RARBG**
   - **YTS** (for movies)
   - **EZTV** (for TV shows)
4. Click **"+"** to add each indexer
5. Configure if needed (some need credentials)

### 2. Configure FileMoon Uploader

Add to your `.env` file:

```env
# Jackett Configuration
JACKETT_URL=http://localhost:9117
JACKETT_API_KEY=your_api_key_from_jackett
```

### 3. Test Connection

```powershell
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/jackett/test
```

**Expected Response:**
```json
{
  "success": true,
  "url": "http://localhost:9117",
  "totalIndexers": 10,
  "configuredIndexers": 5,
  "indexers": ["1337x", "ThePirateBay", "RARBG", "YTS", "EZTV"]
}
```

---

## 🎬 Using Jackett

### Method 1: Search Torrents

```powershell
# Search for a movie
curl -H "X-API-Key: monstermunchers_secret_2025" "http://localhost:3001/api/jackett/search?title=Inception&year=2010&type=movie"

# Search for TV episode
curl -H "X-API-Key: monstermunchers_secret_2025" "http://localhost:3001/api/jackett/search?title=Breaking%20Bad&type=series&season=1&episode=1"
```

**Response:**
```json
{
  "query": {
    "title": "Inception",
    "year": "2010",
    "type": "movie"
  },
  "count": 45,
  "results": [
    {
      "title": "Inception (2010) 1080p BluRay x264",
      "size": 2147483648,
      "seeders": 150,
      "peers": 25,
      "magnetUrl": "magnet:?xt=urn:btih:...",
      "infoHash": "ABC123...",
      "indexer": "1337x",
      "quality": "BluRay",
      "resolution": "1080p",
      "codec": "H.264"
    }
  ]
}
```

### Method 2: Auto-Add Best Torrent (Recommended!)

```powershell
# Automatically find and add best torrent
curl -X POST http://localhost:3001/api/jackett/auto-add `
  -H "Content-Type: application/json" `
  -H "X-API-Key: monstermunchers_secret_2025" `
  -d '{
    \"title\": \"Inception\",
    \"year\": \"2010\",
    \"tmdb_id\": 27205,
    \"type\": \"movie\",
    \"preferences\": {
      \"minSeeders\": 10,
      \"preferredQuality\": \"1080p\",
      \"maxSizeGB\": 10
    }
  }'
```

**Response:**
```json
{
  "message": "Best torrent added automatically",
  "videoId": 1,
  "torrent": {
    "title": "Inception (2010) 1080p BluRay x264",
    "seeders": 150,
    "size": "2.00 GB",
    "quality": "BluRay",
    "resolution": "1080p",
    "indexer": "1337x"
  }
}
```

---

## 🚀 PowerShell Helper Script

Create `search-and-add.ps1`:

```powershell
param(
    [Parameter(Mandatory=$true)]
    [string]$Title,
    
    [Parameter(Mandatory=$false)]
    [string]$Year,
    
    [Parameter(Mandatory=$false)]
    [int]$TmdbId,
    
    [Parameter(Mandatory=$false)]
    [ValidateSet("movie", "series")]
    [string]$Type = "movie",
    
    [Parameter(Mandatory=$false)]
    [int]$Season,
    
    [Parameter(Mandatory=$false)]
    [int]$Episode,
    
    [Parameter(Mandatory=$false)]
    [int]$MinSeeders = 10,
    
    [Parameter(Mandatory=$false)]
    [string]$Quality = "1080p",
    
    [Parameter(Mandatory=$false)]
    [int]$MaxSizeGB = 10
)

Write-Host "🔍 Searching for: $Title" -ForegroundColor Cyan

$body = @{
    title = $Title
    type = $Type
    preferences = @{
        minSeeders = $MinSeeders
        preferredQuality = $Quality
        maxSizeGB = $MaxSizeGB
    }
}

if ($Year) { $body.year = $Year }
if ($TmdbId) { $body.tmdb_id = $TmdbId }
if ($Season) { $body.season = $Season }
if ($Episode) { $body.episode = $Episode }

$response = Invoke-RestMethod `
    -Uri "http://localhost:3001/api/jackett/auto-add" `
    -Method Post `
    -Headers @{
        "Content-Type" = "application/json"
        "X-API-Key" = "monstermunchers_secret_2025"
    } `
    -Body ($body | ConvertTo-Json)

Write-Host "`n✅ Added best torrent!" -ForegroundColor Green
Write-Host "Video ID: $($response.videoId)" -ForegroundColor White
Write-Host "`nTorrent Details:" -ForegroundColor Yellow
Write-Host "  Title: $($response.torrent.title)" -ForegroundColor White
Write-Host "  Quality: $($response.torrent.quality) $($response.torrent.resolution)" -ForegroundColor White
Write-Host "  Size: $($response.torrent.size)" -ForegroundColor White
Write-Host "  Seeders: $($response.torrent.seeders)" -ForegroundColor White
Write-Host "  Indexer: $($response.torrent.indexer)" -ForegroundColor White
Write-Host "`n📥 Download starting automatically..." -ForegroundColor Cyan
```

**Usage:**
```powershell
# Search and add a movie
.\search-and-add.ps1 -Title "Inception" -Year "2010" -TmdbId 27205

# Search and add a TV episode
.\search-and-add.ps1 -Title "Breaking Bad" -Type series -TmdbId 1396 -Season 1 -Episode 1

# With custom preferences
.\search-and-add.ps1 -Title "Interstellar" -TmdbId 157336 -MinSeeders 50 -Quality "2160p" -MaxSizeGB 20
```

---

## 🎯 Torrent Selection Preferences

When using `auto-add`, you can customize torrent selection:

```json
{
  "preferences": {
    "minSeeders": 10,        // Minimum seeders (default: 5)
    "preferredQuality": "1080p",  // Preferred resolution
    "maxSizeGB": 10,         // Maximum file size
    "minSizeGB": 0.5         // Minimum file size
  }
}
```

**Selection Priority:**
1. **Quality match** (1080p preferred)
2. **Seeders** (more is better)
3. **File size** (smaller preferred)

---

## 🔧 Advanced Configuration

### Custom Jackett Port

If Jackett runs on different port:
```env
JACKETT_URL=http://localhost:8080
```

### Remote Jackett

If Jackett is on another server:
```env
JACKETT_URL=http://192.168.1.100:9117
```

### Multiple Services

You can use Jackett for both FileMoon uploader and other services (Sonarr, Radarr, etc.)

---

## 📊 Categories

Jackett uses Torznab categories:

| Category | Description |
|----------|-------------|
| 2000     | Movies |
| 5000     | TV Shows |
| 2010     | Movies/Foreign |
| 2020     | Movies/Other |
| 2030     | Movies/SD |
| 2040     | Movies/HD |
| 2050     | Movies/UHD |
| 2060     | Movies/BluRay |
| 2070     | Movies/3D |

---

## 🚨 Troubleshooting

### "Jackett connection failed"
- Verify Jackett is running
- Check URL in `.env`
- Verify API key is correct

### "No torrents found"
- Add more indexers in Jackett
- Try different search terms
- Check indexers are working in Jackett UI

### "No suitable torrent found"
- Lower `minSeeders` requirement
- Increase `maxSizeGB` limit
- Try different quality preference

### Indexer not working
- Update indexers in Jackett UI
- Some indexers need login credentials
- Some sites may be blocked (use VPN)

---

## 🎬 Complete Workflow

### 1. Setup (Once)
```powershell
# Install Jackett
# Configure indexers
# Add API key to .env
npm run test-jackett  # Test connection
```

### 2. Add Content
```powershell
# One command to search, select best, and add!
.\search-and-add.ps1 -Title "The Matrix" -Year "1999" -TmdbId 603
```

### 3. Monitor
```powershell
curl -H "X-API-Key: monstermunchers_secret_2025" http://localhost:3001/api/stats
```

### 4. Enjoy
Video automatically:
- Downloads via torrent
- Uploads to FileMoon
- Available in your streaming app!

---

## 🌟 Benefits

✅ **Automated** - No manual torrent hunting  
✅ **Multi-site** - Searches across all your configured indexers  
✅ **Smart selection** - Picks best quality with good seeders  
✅ **Fast** - One command adds content  
✅ **Reliable** - Fallback to other indexers if one fails  

---

## 📖 Resources

- **Jackett GitHub**: https://github.com/Jackett/Jackett
- **Indexer List**: https://github.com/Jackett/Jackett/wiki/Jackett-Indexers
- **API Docs**: In Jackett UI → Manual Search

---

**Ready?** Install Jackett and add your API key to `.env`, then start searching! 🚀





