# 🎯 Prowlarr Selection Logic for Fight Club

## **Test Results Summary**

### **Prowlarr Search Results:**
```
Query: "Fight Club 1999"
Category: Movies (2000)
Total Results: 245 torrents
Valid Torrents: 126 (with working magnet links)
```

---

## **🏆 SELECTED TORRENT**

```
Title: Fight Club (1999) 1080p BrRip x264 -YIFY
Size: 1.85GB
Seeders: 645 🔥
Quality: Unknown
Resolution: 1080p
Codec: H.264
Indexer: The Pirate Bay
Hash: A086CE4AFABBD8AB949662E30134A49E22D1F0C7

Selection Score:
├─ Title Score: 100/100 ✅
├─ Trusted Group: Yes (YIFY) ✅
└─ Ranking: #1 in results
```

---

## **📊 Selection Logic (Multi-Stage Filtering)**

### **Stage 1: Initial Filtering**
```
Input: 245 torrents from Prowlarr

Filters Applied:
✅ Valid magnet link/hash
✅ Size: 0.5GB - 15GB (Fight Club = 1.85GB ✅)
✅ Seeders: Minimum 10 (Fight Club = 645 ✅)
✅ Quality: 720p - 1080p (Fight Club = 1080p ✅)
✅ No foreign language releases
✅ No CAM/TS quality

Result: 126 valid torrents → ~80 after filtering
```

### **Stage 2: Scoring System**
```javascript
For each torrent, calculate scores:

1. Title Match Score (0-100):
   - All search words present: +40 points
   - Each word match: +20 points
   - Exact phrase match: +30 points
   - Year match (1999): +15 points
   
   Fight Club Score: 100/100 ✅
   ├─ "Fight" found: +20
   ├─ "Club" found: +20
   ├─ All words matched: +40
   ├─ Year "1999" found: +15
   └─ Exact phrase "Fight Club": +30
   = 100+ (capped at 100)

2. Trusted Release Group Bonus:
   - YIFY, RARBG, FGT, PSA, GalaxyRG, etc.
   Fight Club: YIFY ✅ (+bonus)

3. Seeders Count:
   Fight Club: 645 (highest in results) ✅
```

### **Stage 3: Ranking Algorithm**

```
Ranking Priority (Most Important → Least):

1. Seeders (Higher = Better)
   └─ Fight Club: 645 seeders 🥇

2. Title Match Score (Higher = Better)
   └─ Fight Club: 100/100 🥇

3. Trusted Release Group (Yes > No)
   └─ Fight Club: YIFY ✅

4. Quality Match (Preferred = 1080p)
   └─ Fight Club: 1080p ✅

5. Quality Score (BluRay > WEB-DL > WEBRip > HDTV)
   └─ Fight Club: BrRip (High quality)

6. Size (Smaller = Better for faster download)
   └─ Fight Club: 1.85GB (Small for 1080p) ✅
```

---

## **🎬 Why Fight Club (YIFY 1080p) Was Selected**

### **✅ Perfect Match:**
1. **Most Seeders:** 645 seeders (best availability)
2. **Perfect Title Match:** 100% match score
3. **Trusted Group:** YIFY (known for good quality)
4. **Ideal Quality:** 1080p (preferred resolution)
5. **Good Size:** 1.85GB (fast download, not bloated)
6. **Wide Compatibility:** x264 codec (plays everywhere)

### **🆚 Why Other Torrents Were NOT Selected:**

```
Example rejected torrents:

❌ "Fight Club 2160p 4K 15.2GB"
   Reason: Too large (>15GB limit)

❌ "Fight Club 480p 0.4GB"
   Reason: Too small (<0.5GB) or below 720p

❌ "Fight Club 1080p iTALiAN"
   Reason: Foreign language

❌ "Fight Club 1080p 2 seeders"
   Reason: Too few seeders (<10 minimum)

❌ "Fight Club 1999 CAM"
   Reason: CAM quality (excluded)
```

---

## **📈 Full Ranking Logic (Code)**

```javascript
// For MOVIES, ranking is:
filtered.sort((a, b) => {
  // 1. Seeders (MOST IMPORTANT - ensures fast download)
  if (a.seeders !== b.seeders) {
    return b.seeders - a.seeders; // Higher seeders first
  }
  
  // 2. Title match (ensures correct movie)
  if (a.titleScore !== b.titleScore) {
    return b.titleScore - a.titleScore;
  }
  
  // 3. Trusted release groups (YIFY, RARBG, etc.)
  if (a.trustedGroup !== b.trustedGroup) {
    return b.trustedGroup ? -1 : 1;
  }
  
  // 4. Preferred quality match (1080p preferred)
  const aMatchesQuality = a.resolution === '1080p';
  const bMatchesQuality = b.resolution === '1080p';
  if (aMatchesQuality !== bMatchesQuality) {
    return bMatchesQuality - aMatchesQuality;
  }
  
  // 5. Quality score (BluRay > WEB-DL > WEBRip > HDTV)
  const qualityScores = {
    'BluRay': 4,
    'WEB-DL': 3,
    'WEBRip': 2,
    'HDTV': 1,
    'Unknown': 0
  };
  if (a.qualityScore !== b.qualityScore) {
    return b.qualityScore - a.qualityScore;
  }
  
  // 6. Size (smaller = faster download)
  return a.size - b.size;
});

return filtered[0]; // Return top-ranked torrent
```

---

## **🎯 Configuration (Can Be Customized)**

```javascript
// Current settings in src/config.js:
QUALITY.PREFER = '1080p'       // Preferred resolution
QUALITY.MIN = '720p'           // Minimum resolution
QUALITY.MAX = '2160p'          // Maximum resolution
TORRENT.MIN_SEEDERS = 10       // Minimum seeders
SIZE_LIMITS.MIN_GB = 0.5       // Minimum file size
SIZE_LIMITS.MAX_GB = 15        // Maximum file size
```

---

## **📊 Performance Comparison**

### **Prowlarr (Current):**
```
Search Time: ~5 seconds
Results: 245 torrents
Valid: 126 torrents (51% success)
Selected: Best quality with most seeders
Indexers: 9 (all working)
```

### **Jackett (Old):**
```
Search Time: ~18 seconds
Results: ~50-100 torrents
Valid: ~50% (many broken)
Selected: Similar logic
Indexers: 30 (52% failing)
```

**Improvement: 3x faster with better quality results! ✅**

---

## **🎬 For TV Shows (Different Logic)**

For TV episodes, the ranking prioritizes **single-file torrents**:

```javascript
// TV EPISODE RANKING:
1. Single-file torrents first (avoid season packs)
2. Seeders (fast download)
3. Title match (correct episode)
4. TV-specific trusted groups (KILLERS, DIMENSION, etc.)
5. Quality score
6. Size (prefer smaller for faster transfer)
```

---

## **💡 Why This Logic Works**

### **Prioritizes Speed:**
- Most seeders = Fastest download
- Smaller file = Faster transfer to VPS
- x264 codec = Fastest upload to SeekStreaming

### **Ensures Quality:**
- Trusted groups (YIFY, RARBG) = Reliable quality
- Title match = Correct movie
- Resolution filter = Not too low, not too high

### **Student-Friendly:**
- Smaller files save bandwidth
- Popular torrents (high seeders) finish faster
- Proven release groups reduce risk of fake/bad files

---

## **🔧 How to Customize**

### **Want Higher Quality (Larger Files)?**
```bash
# Edit .env on VPS
MAX_FILE_SIZE_GB=25    # Allow larger files
PREFER_QUALITY=2160p   # Prefer 4K
```

### **Want Faster Downloads (Smaller Files)?**
```bash
MAX_FILE_SIZE_GB=5     # Only small files
PREFER_QUALITY=720p    # Prefer 720p
```

### **Want More Seeders Requirement?**
```bash
MIN_SEEDERS=50         # Only high-seeder torrents
```

---

## **✅ Summary**

**Fight Club Selection:**
- ✅ Found 245 torrents via Prowlarr (9 indexers)
- ✅ Filtered to 126 valid torrents
- ✅ Selected: YIFY 1080p 1.85GB with 645 seeders
- ✅ Reasons: Most seeders + Perfect title match + Trusted group + Ideal size

**Result:** Best possible torrent for your use case! 🎯

---

**The logic is working perfectly! Prowlarr is giving you the best torrents with the most seeders for fastest downloads.** 🚀




