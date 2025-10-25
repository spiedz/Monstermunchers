# Torrent Search Bypass Workaround

## Problem Summary

The auto movie discovery feature was failing because torrent search is not working due to network connectivity issues between the VPS (91.98.78.170) and the seedbox (spiedz.moon.usbx.me:9696). The Prowlarr API calls are failing with "connect ECONNREFUSED" errors.

## Solution Overview

A workaround has been implemented that allows auto movie discovery to continue working by bypassing torrent search temporarily. Movies are added with a `pending_search` status and will be processed later when the torrent search connectivity is fixed.

## Implementation Details

### 1. Modified API Endpoint (`src/api.js`)

The POST `/api/videos` endpoint now accepts additional parameters:
- `status`: Can be set to `pending_search` to bypass torrent search
- `notes`: Optional notes field to store information about why torrent search was bypassed

**Key Changes:**
```javascript
// Preserve status and notes if they were set (for pending_search bypass)
const preserveStatus = status;
const preserveNotes = notes;

videoData = await enrichVideoMetadata(videoData);

// Check if we should bypass torrent search (pending_search status)
if (preserveStatus === 'pending_search') {
  console.log(`⏸️  Torrent search bypassed for: ${videoData.title}`);
  videoData.status = 'pending_search';
  videoData.notes = preserveNotes || 'Added via auto discovery - torrent search bypassed';
  // Skip torrent search logic
}
```

### 2. Enhanced Database Function (`src/database.js`)

The `addVideo` function now supports the `notes` field:
```javascript
export function addVideo(videoData) {
  // ... existing code ...
  error_message: videoData.notes || videoData.error_message || null
  // ... rest of function ...
}
```

### 3. Download Processing Bypass (`src/seedboxDownloader.js`)

The `performDownload` function now checks for `pending_search` status:
```javascript
// PENDING_SEARCH BYPASS: Skip download for movies with pending_search status
if (video.status === 'pending_search') {
  console.log(`⏸️  SKIPPING DOWNLOAD: Video ${video.title} has pending_search status`);

  updateVideoStatus(videoId, 'pending_search', {
    error_message: 'Torrent search bypassed - waiting for manual processing'
  });

  return { success: true, skipped: true, reason: 'pending_search' };
}
```

### 4. Auto Discovery Bypass Tool (`auto-movie-discovery-bypass.py`)

A modified version of the auto discovery tool that:
- Uses API calls instead of direct database access
- Sets `status: 'pending_search'` when adding movies
- Includes proper UTF-8 encoding for Windows
- Maintains the same configuration system as the original

## Usage

### Auto Discovery with Bypass

```bash
# Enable auto discovery with bypass
python auto-movie-discovery-bypass.py
```

The tool will:
1. Fetch popular movies from TMDB
2. Check if they already exist via API
3. Add new movies with `pending_search` status
4. Skip torrent search entirely

### Manual API Usage

```bash
curl -X POST 'http://91.98.78.170:3001/api/videos' \
  -H 'Content-Type: application/json' \
  -H 'X-API-Key: monstermunchers_secret_2025' \
  -d '{
    "title": "Movie Title",
    "tmdb_id": 123456,
    "type": "movie",
    "priority": 5,
    "status": "pending_search",
    "notes": "Added via auto discovery - torrent search bypassed"
  }'
```

## Current Status

- ✅ Auto discovery can add movies without failing
- ✅ Movies with `pending_search` status are preserved in database
- ✅ Download system skips processing for `pending_search` movies
- ✅ No more "No torrents found after 3 attempts" errors for bypassed movies
- ❌ The actual torrent search connectivity issue still needs to be resolved

## Next Steps

### To Fix the Root Cause:

1. **Network Connectivity**: Investigate why VPS cannot connect to seedbox Prowlarr
   ```bash
   # Test connectivity from VPS
   ssh root@91.98.78.170 "telnet spiedz.moon.usbx.me 9696"
   ```

2. **Firewall/Port Issues**: Check if ports are blocked on either VPS or seedbox

3. **Alternative Torrent Sources**: Consider using different indexers or public torrents

### To Process Pending Movies:

Once torrent search is fixed, movies with `pending_search` status can be processed by:
1. Updating their status to `queued`
2. Or manually adding torrent information
3. Or using the retry functionality

## Files Modified

- `src/api.js` - Enhanced POST /api/videos endpoint
- `src/database.js` - Added notes field support
- `src/seedboxDownloader.js` - Added pending_search bypass
- `auto-movie-discovery-bypass.py` - New bypass tool
- `auto-discovery-config.json` - Configuration file

## Configuration

The bypass behavior is controlled by the `bypass_torrent_search` option in the config file:
```json
{
  "enabled": true,
  "bypass_torrent_search": true,
  "movies_per_run": 10,
  "min_vote_average": 7.0,
  "min_vote_count": 1000
}
```

## Error Messages You'll See

Instead of:
```
❌ No torrents found after 3 attempts
```

You'll see:
```
⏸️  Torrent search bypassed for: Movie Title
📋 Status set to pending_search - will process later
```

This indicates the workaround is working correctly and the movie will be processed later when torrent search is fixed.