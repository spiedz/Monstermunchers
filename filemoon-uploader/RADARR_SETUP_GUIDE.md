m # Radarr Setup Guide for Seedbox Integration

## Step 1: Access Radarr
After installation, access Radarr at: `https://spiedz.moon.usbx.me/radarr/`

## Step 2: Add Download Client (ruTorrent)
1. Go to **Settings** → **Download Clients**
2. Click the **+** button
3. Select **rTorrent**
4. Configure:
   - **Name**: ruTorrent
   - **Host**: `localhost` (or `127.0.0.1`)
   - **Port**: `443` (HTTPS) or check your ruTorrent port
   - **URL Path**: `/RPC2` or `/rutorrent/plugins/httprpc/action.php`
   - **Username**: `spiedz`
   - **Password**: Your seedbox password
   - **Category**: `radarr` (optional, for organization)
   - **Use SSL**: Yes (if using HTTPS)
5. Click **Test** then **Save**

## Step 3: Add Indexer (Jackett)
1. Go to **Settings** → **Indexers**
2. Click the **+** button
3. Select **Torznab** → **Custom**
4. Configure:
   - **Name**: Jackett - All
   - **URL**: `https://spiedz.moon.usbx.me/jackett/api/v2.0/indexers/all/results/torznab/`
   - **API Key**: `9qfjrf26vvbv3mhjttoqutnqmp4x0vf7`
   - **Categories**: 2000,2010,2020,2030,2040,2045,2050,2060 (movies)
   - **Download Client**: ruTorrent
5. Click **Test** then **Save**

## Step 4: Configure Media Management
1. Go to **Settings** → **Media Management**
2. Configure:
   - **Rename Movies**: Yes (optional, for clean filenames)
   - **Replace Illegal Characters**: Yes
   - **Standard Movie Format**: `{Movie Title} ({Release Year})`
   - **Root Folder**: `/home/spiedz/downloads/rtorrent/completed/` (or your download path)

## Step 5: Add Movies
1. Go to **Movies** → **Add New**
2. Search for a movie
3. Select quality profile (1080p recommended)
4. Click **Add Movie**

Radarr will now:
- Search Jackett for torrents
- Download via ruTorrent
- Monitor for completion

## Integration with VPS Uploader

### Option A: VPS Monitors Radarr (Recommended)
Have the VPS check Radarr's API for completed movies and upload them.

### Option B: Manual Trigger
After Radarr downloads complete, manually trigger upload via VPS web UI.

### Option C: Bulk Import JSON
Export movie list from Radarr and bulk-add to VPS uploader.

---

## Bulk Import Your 100 Movies
1. In Radarr, go to **Movies** → **Import**
2. Or use the **"Add Movies"** → **"Import List"** feature
3. Or I can create a script to bulk-add from your `PRIORITY_MOVIES_TO_UPLOAD.json`

