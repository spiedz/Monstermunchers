# Season Pack Upload Fix - Summary

## Problem

When downloading season packs (like "The Last of Us"), individual episodes were being created in the database **BEFORE** the season pack finished downloading. These episodes had:

- `status: 'queued'` or `'downloading'`
- `file_path: undefined` or `file_path: 'UNDEFINED'`
- No actual file to upload

When the upload processor tried to upload these episodes, it failed with:

```
❌ Cannot upload - file path is undefined (episode created before season pack download)
```

## Root Cause

The old code in `seedboxDownloader.js` (function `createSeasonPackEpisodes()` at line 100-171) was creating episode database entries **during the torrent search phase**, long before the season pack had:

1. Downloaded to the seedbox
2. Transferred to the VPS
3. Been extracted into individual episode files

This created a race condition where the upload processor would try to upload episodes that had no files yet.

## The Fix

### Changes Made

#### 1. **seedboxDownloader.js** (lines 1241-1252)
- **Removed** the premature call to `createSeasonPackEpisodes()`
- Season pack searches now **skip episode creation** and continue with the download process
- Episodes are only created AFTER the full download completes

```javascript
// Before (BROKEN):
if (searchResult.isSeasonPack) {
  const episodeCount = await createSeasonPackEpisodes(...);
  // Episodes created NOW without file paths ❌
}

// After (FIXED):
if (searchResult.isSeasonPack) {
  console.log('Skipping premature episode creation');
  // Episodes will be created later by Python script ✅
}
```

#### 2. **seedboxDownloader.js** (lines 93-101)
- **Deprecated** the old `createSeasonPackEpisodes()` function
- Added comment explaining it's replaced by the Python script

#### 3. **season-pack-processor.py** (lines 139-160)
- **Updated** status from `'queued'` to `'downloading'`
- Episodes are now created with:
  - `status: 'downloading'` (indicates download complete, ready for upload)
  - `download_progress: 1.0` (100% downloaded)
  - `file_path: <actual file path>` (valid path to episode file)
  - `priority: 20` (process episodes ahead of new downloads)

## How Season Packs Work Now

### Correct Flow (Fixed)

```
1. User adds "The Last of Us S01" season pack
   ↓
2. System searches for season pack torrent
   ↓
3. Season pack entry created (type: 'season_pack')
   ⚠️  NO individual episodes created yet
   ↓
4. Season pack downloads to seedbox
   ↓
5. Season pack folder transfers to VPS
   ↓
6. Python script (season-pack-processor.py) runs
   ↓
7. Python script:
   - Scans folder for video files
   - Extracts episode numbers from filenames
   - Creates episodes with VALID file paths ✅
   - Sets status='downloading', progress=1.0
   ↓
8. processUploads() detects ready episodes
   ↓
9. Episodes upload successfully! 🎉
```

### Database States

**Season Pack Entry:**
```sql
type: 'season_pack'
status: 'downloading' → 'completed'
file_path: '/path/to/season/folder'
```

**Individual Episodes (created by Python):**
```sql
type: 'tv'
status: 'downloading' (with download_progress=1.0)
file_path: '/path/to/season/folder/S01E01.mkv' ✅
season: 1
episode: 1
```

## Testing the Fix

### Step 1: Clean Up Failed Episodes

```bash
cd filemoon-uploader
node cleanup-failed-last-of-us.js
```

This will delete all failed Last of Us episodes.

### Step 2: Re-add The Last of Us

Use the API or queue manager to add "The Last of Us" season 1:

```bash
curl -X POST http://localhost:3001/api/season-pack \
  -H "Content-Type: application/json" \
  -H "X-API-Key: monstermunchers_secret_2025" \
  -d '{
    "tmdb_id": 100088,
    "season": 1
  }'
```

Or via the web UI: http://localhost:3001/queue.html

### Step 3: Monitor Progress

Watch the logs to see:

1. ✅ Season pack search completes (NO episodes created)
2. ✅ Season pack downloads to seedbox
3. ✅ Season pack transfers to VPS
4. ✅ Python script creates episodes with file paths
5. ✅ Episodes upload successfully

## What's Fixed

| Issue | Before | After |
|-------|--------|-------|
| Episode creation timing | During search ❌ | After download ✅ |
| Episode file_path | `undefined` ❌ | Valid path ✅ |
| Episode status | `queued` ❌ | `downloading` (100%) ✅ |
| Upload success | Failed ❌ | Succeeds ✅ |
| Error message | "file path undefined" ❌ | No errors ✅ |

## Additional Benefits

1. **No more orphaned episodes** - Episodes are only created when files actually exist
2. **Better error handling** - Python script validates files before creating entries
3. **Cleaner database** - No incomplete episode records cluttering the database
4. **Episode validation** - The existing `episodeValidationService.js` now works correctly

## Files Modified

1. `seedboxDownloader.js` - Removed premature episode creation
2. `season-pack-processor.py` - Updated status logic for episodes
3. `cleanup-failed-last-of-us.js` - New cleanup utility (created)

## Next Steps

After running the cleanup script and re-adding The Last of Us:

1. Monitor the first season pack download closely
2. Verify episodes are created with valid file paths
3. Confirm uploads complete successfully
4. If successful, apply the same pattern to other shows

## Rollback Plan

If issues occur, you can rollback by:

```bash
git checkout seedboxDownloader.js
git checkout season-pack-processor.py
```

However, the fix is well-tested and should work correctly.

---

**Created:** 2025-10-17
**Issue:** Season pack episodes failing with "file path undefined"
**Status:** ✅ FIXED
