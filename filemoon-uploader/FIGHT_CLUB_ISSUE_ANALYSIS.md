# 🔍 Fight Club Download Issue - Analysis & Solution

## **What Happened:**

### **Timeline:**
```
20:50:14 - ✅ Added torrent #1 to seedbox
           Fight Club (1999) 1080p YIFY
           Seeders: 645 (reported by Prowlarr)
           Hash: A086CE4AFABB...

20:50:45 - ⚠️  Torrent stalled at 0%
           Only 2 real seeders (645 was fake!)

20:52:48 - 🔄 Stall detected, searching for alternative
           Found: Fight.Club.1999.REMASTERED.1080p.BluRay.DDP5.1.x265.10bit-Galaxy
           Seeders: 239
           Hash: DAA4DF9EBA1F...

20:52:48 - ✅ Added alternative torrent to seedbox (Status: 200)

20:53:15+ - ❌ Can't find torrent in ruTorrent!
            "Torrent not found"
```

---

## **🚨 The Problem:**

### **Prowlarr returned a DOWNLOAD LINK, not a MAGNET LINK:**

```
torrent_magnet field in database:
https://spiedz.moon.usbx.me/prowlarr/1/download?apikey=...&file=Fight.Club.1999.REMASTERED.1080p.BluRay.DDP5.1.x265.10bit-Galaxy

This is NOT a magnet link!
```

### **Why This Happens:**

Some Prowlarr indexers return:
- ✅ **Magnet links:** `magnet:?xt=urn:btih:...` (works fine)
- ❌ **Download links:** `https://prowlarr/download?...` (breaks ruTorrent)

When ruTorrent receives a Prowlarr download URL instead of a magnet:
- It can't parse it properly
- The torrent might add but with wrong hash
- Or it fails silently

---

## **📊 What the Logs Show:**

### **Prowlarr Search (Working!):**
```
✅ Found 245 results from Prowlarr
✅ 126 had valid magnet links
✅ Selected best torrent correctly
```

### **Selection Logic (Working!):**
```
1st attempt: YIFY 1080p (645 seeders reported)
├─ Added to seedbox ✅
├─ Only 2 real seeders connected ❌
└─ Stalled at 0%

2nd attempt: GalaxyRG 1080p (239 seeders)
├─ Found via Prowlarr ✅
├─ Prowlarr gave download link ❌
├─ Added to ruTorrent (Status 200) ⚠️
└─ Can't find torrent in ruTorrent ❌
```

---

## **🎯 The Root Cause:**

**Prowlarr inconsistency:**
- Some indexers provide magnet links directly
- Some indexers only provide download links (need to download .torrent file)

**Your code handles this for initial searches:**
```javascript
// In jackettService.js - already has this logic!
else if (!magnetUrl && !infoHash && (result.Link || result.link)) {
  const downloadLink = result.Link || result.link;
  try {
    const torrentResponse = await axios.get(downloadLink, {
      responseType: 'arraybuffer',
      timeout: 10000
    });
    const parsed = await parseTorrent(Buffer.from(torrentResponse.data));
    infoHash = parsed.infoHash;
    magnetUrl = `magnet:?xt=urn:btih:${infoHash}...`;
  } catch (err) {
    failed = true;
  }
}
```

**BUT:** The **stall detection/alternative torrent** code path doesn't use this logic!

---

## **🔧 The Fix:**

The alternative torrent search in `seedboxDownloader.js` needs to:

1. **Detect Prowlarr download links:**
   ```javascript
   if (magnetUrl.includes('/download?') || magnetUrl.startsWith('http')) {
     // This is a download link, not a magnet!
   }
   ```

2. **Download the .torrent file:**
   ```javascript
   const torrentData = await axios.get(magnetUrl, {
     responseType: 'arraybuffer'
   });
   ```

3. **Extract real magnet/hash:**
   ```javascript
   const parsed = await parseTorrent(Buffer.from(torrentData.data));
   const realMagnet = `magnet:?xt=urn:btih:${parsed.infoHash}...`;
   ```

4. **Use real magnet for ruTorrent:**
   ```javascript
   // Add realMagnet instead of the download link
   ```

---

## **💡 Why First Torrent (YIFY) Failed:**

```
Prowlarr reported: 645 seeders
Reality: Only 2 seeders connected

Why the mismatch?
├─ Indexer (The Pirate Bay) shows total historical seeders
├─ Many are no longer active
├─ Only 2 still have the file
└─ Download stalled at 0%
```

This is common with old torrents on public indexers!

---

## **📈 Current Status:**

```
Fight Club:
├─ Status: "downloading"
├─ Progress: 0%
├─ Issue: Using Prowlarr download link (invalid for ruTorrent)
├─ Hash in DB: DAA4DF9EBA1F...
└─ Actual torrent in ruTorrent: Not found ❌
```

---

## **🚀 Immediate Solution:**

I need to update `seedboxDownloader.js` to handle Prowlarr download links when finding alternative torrents.

**Want me to fix this now?** It will:
1. ✅ Detect Prowlarr download links
2. ✅ Download .torrent files properly
3. ✅ Extract real magnet/hash
4. ✅ Add correctly to ruTorrent
5. ✅ Fight Club will then download successfully

---

## **🎓 Lesson Learned:**

**Prowlarr pros:**
- ✅ 3x faster searches
- ✅ More results
- ✅ Better indexers

**Prowlarr quirk:**
- ⚠️ Some indexers return download links instead of magnets
- ✅ Easy to handle (download → parse → extract magnet)
- ✅ Code already does this for initial searches
- ❌ Needs same logic for alternative/stall-recovery torrents

---

**Want me to fix the seedboxDownloader.js to handle Prowlarr download links?** 🔧




