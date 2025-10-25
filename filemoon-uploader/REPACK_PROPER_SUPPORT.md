# 📺 REPACK/PROPER Episode Support - Implemented

**Date:** October 14, 2025  
**Status:** ✅ Active

---

## 🎯 **What is REPACK/PROPER?**

### **REPACK:**
- A **fixed version** of a release that had technical issues
- Common reasons:
  - Audio sync problems
  - Missing/corrupted subtitles
  - Incomplete video segments
  - Encoding errors
  - Wrong audio tracks

### **PROPER:**
- A **better quality release** that replaces an earlier one
- Common reasons:
  - First release was from inferior source (HDTV vs WEB-DL)
  - Better encoding settings
  - Higher bitrate
  - Better audio quality

### **Why Prefer Them:**
✅ **Fixed bugs** from original release  
✅ **Better quality** than original  
✅ **More complete** (all audio/subtitle tracks)  
✅ **Industry standard** - scene groups follow strict rules

---

## 🏆 **New TV Episode Priority Ranking**

### **Before (Old System):**
1. Single-file torrents
2. Seeders
3. Title match
4. Trusted groups
5. Quality
6. Size

### **After (New System):**
1. **Single-file torrents** (avoid season packs)
2. **REPACK/PROPER** ⭐ **NEW!**
3. **TorrentLeech** (private tracker)
4. **Seeders** (download speed)
5. **Title match** (correct episode)
6. **TV-specific groups** (KILLERS, DIMENSION, etc.)
7. **General trusted groups** (RARBG, PSA, etc.)
8. **Proper naming** (x264, x265, mkv)
9. **Quality** (WEB-DL > BluRay > WEBRip)
10. **Size** (smaller = faster)

---

## 📊 **Selection Examples**

### **Example 1: REPACK vs Regular**

**Torrent A:**
```
Breaking.Bad.S01E01.REPACK.1080p.WEB-DL.DD5.1.H264-NTb
- TorrentLeech: ✅
- REPACK: ✅
- Seeders: 15
- Quality: WEB-DL
```

**Torrent B:**
```
Breaking.Bad.S01E01.1080p.WEB-DL.DD5.1.H264-KILLERS
- TorrentLeech: ✅
- REPACK: ❌
- Seeders: 50
- Quality: WEB-DL
```

**Winner:** Torrent A (REPACK takes priority over seeders!)

---

### **Example 2: PROPER Beats Public Tracker**

**Torrent A:**
```
Stranger.Things.S03E07.PROPER.1080p.WEB.H264-STRiFE
- TorrentLeech: ✅
- PROPER: ✅
- Seeders: 10
- Quality: WEB-DL
```

**Torrent B:**
```
Stranger.Things.S03E07.1080p.WEB.X264-AMRAP
- TorrentLeech: ❌ (Public)
- PROPER: ❌
- Seeders: 500
- Quality: WEB-DL
```

**Winner:** Torrent A (PROPER + TorrentLeech > Public with more seeders)

---

### **Example 3: Regular Wins (No REPACK/PROPER Available)**

**Torrent A:**
```
Wednesday.S01E04.1080p.WEB-DL.DDP5.1.H264-NTb
- TorrentLeech: ✅
- REPACK/PROPER: ❌
- Seeders: 50
- Quality: WEB-DL
```

**Torrent B:**
```
Wednesday.S01E04.1080p.WEB.H264-CAKES
- TorrentLeech: ✅
- REPACK/PROPER: ❌
- Seeders: 20
- Quality: WEB-DL
```

**Winner:** Torrent A (More seeders when everything else equal)

---

## 🔍 **Detection Logic**

### **Code Implementation:**

```javascript
// * Detect REPACK/PROPER in title
r.isRepack = /REPACK/i.test(r.title);
r.isProper = /PROPER/i.test(r.title);
r.hasQualityTag = r.isRepack || r.isProper;

// * During sorting (TV episodes only)
// * 2. REPACK/PROPER episodes (fixed versions of problematic releases)
if (a.hasQualityTag !== b.hasQualityTag) {
  return b.hasQualityTag ? 1 : -1;  // Prefer the one with REPACK/PROPER
}
```

### **Supported Formats:**
- `Show.S01E01.REPACK.1080p.WEB-DL.mkv` ✅
- `Show.S01E01.repack.720p.HDTV.x264` ✅
- `Show.S01E01.PROPER.1080p.BluRay.x265` ✅
- `Show.S01E01.proper.WEBRip.AAC2.0.H264` ✅
- `Show.S01E01.REPACK2.1080p` ✅ (even REPACK2/REPACK3)
- `Show.S01E01.PROPER.REPACK.1080p` ✅ (both tags!)

---

## 🎬 **Real-World Impact**

### **Breaking Bad Example:**
- Original: `Breaking.Bad.S01E01.1080p.WEB-DL` (has audio sync issue)
- REPACK: `Breaking.Bad.S01E01.REPACK.1080p.WEB-DL` (fixed audio)
- **Old system:** Would pick whichever has more seeders
- **New system:** Always picks REPACK ✅

### **Wednesday Example:**
- HDTV: `Wednesday.S01E04.1080p.HDTV.x264` (TV broadcast, commercials cut)
- PROPER: `Wednesday.S01E04.PROPER.1080p.WEB-DL` (Netflix source, better)
- **Old system:** Might pick HDTV if more seeders
- **New system:** Always picks PROPER ✅

---

## 📈 **Expected Benefits**

### **Quality:**
✅ **Fewer playback issues** (fixed audio/video)  
✅ **Better encoding** (PROPER releases)  
✅ **Complete subtitles** (REPACKs fix missing subs)  
✅ **Correct audio tracks** (REPACKs fix wrong language)

### **User Experience:**
✅ **Less user complaints** about quality  
✅ **Smoother playback** (no sync issues)  
✅ **Better first impression** (avoid buggy releases)

### **Reliability:**
✅ **Scene group reputation** (they fix their mistakes)  
✅ **Community verified** (REPACKs are acknowledged as better)

---

## 🛠️ **qBittorrent Native Support**

### **qBittorrent Has Built-in REPACK/PROPER Support:**

**RSS Settings (Already Enabled):**
```json
{
  "rss_download_repack_proper_episodes": true,
  "rss_smart_episode_filters": "s(\\d+)e(\\d+)\n(\\d+)x(\\d+)\n..."
}
```

**However:**
- This only works with **RSS feeds**
- We add torrents **manually via API** (not RSS)
- So we implemented our own REPACK/PROPER logic ✅

---

## 🔄 **Combined with TorrentLeech Priority**

### **Full Priority Stack (TV Episodes):**

1. **Single-file** (avoid season packs)
   - ⚠️ **CRITICAL** - prevents downloading wrong content

2. **REPACK/PROPER** ⭐
   - 🎯 **HIGH PRIORITY** - ensures fixed/better releases

3. **TorrentLeech** 🌟
   - 🎯 **HIGH PRIORITY** - private tracker reliability

4. **Seeders**
   - ⚡ Speed consideration

5. **Title match**
   - ✅ Correct episode verification

6-10. **Other factors** (groups, quality, size)

---

## 📊 **Success Scenarios**

### **Best Case (All Factors Aligned):**
```
Breaking.Bad.S01E01.REPACK.1080p.WEB-DL.DD5.1.H264-NTb
- TorrentLeech: ✅
- Single-file: ✅
- REPACK: ✅
- Seeders: 30+
- Quality: WEB-DL
- Size: 1.2GB

Score: PERFECT ⭐⭐⭐⭐⭐
```

### **Good Case (REPACK from TorrentLeech):**
```
Show.S01E01.PROPER.720p.HDTV.x264-KILLERS
- TorrentLeech: ✅
- Single-file: ✅
- PROPER: ✅
- Seeders: 10
- Quality: HDTV
- Size: 800MB

Score: EXCELLENT ⭐⭐⭐⭐
```

### **Acceptable Case (Public Tracker, No REPACK):**
```
Show.S01E01.1080p.WEB-DL.H264-CAKES
- TorrentLeech: ❌
- Single-file: ✅
- REPACK/PROPER: ❌
- Seeders: 100
- Quality: WEB-DL
- Size: 1.5GB

Score: GOOD ⭐⭐⭐
```

---

## ✅ **Summary**

### **What Changed:**
- ✅ Added REPACK/PROPER detection
- ✅ Prioritized REPACK/PROPER above seeders for TV shows
- ✅ Combined with existing TorrentLeech priority
- ✅ Maintained single-file as top priority (avoid season packs)

### **Impact:**
- ✅ **Better quality** TV episodes
- ✅ **Fewer bugs** (audio sync, subtitles, etc.)
- ✅ **Scene-compliant** releases preferred
- ✅ **Professional standards** maintained

### **Movies:**
- ❌ Movies **not affected** - they don't use REPACK/PROPER system
- ✅ Movies still use **TorrentLeech + quality scoring**

---

**Last Updated:** October 14, 2025 01:08 UTC  
**System:** qBittorrent + Prowlarr + TorrentLeech + REPACK/PROPER Priority




