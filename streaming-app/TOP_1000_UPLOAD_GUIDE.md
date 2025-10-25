# 🎬 Top 1000 Movies Upload Guide

## **✅ Files Generated:**

1. **`TOP_1000_MOVIES_COMPLETE.json`** - All 1000 movies in one file
2. **`TOP_1000_MOVIES_BATCH_1.json`** - First 200 movies
3. **`TOP_1000_MOVIES_BATCH_2.json`** - Movies 201-400
4. **`TOP_1000_MOVIES_BATCH_3.json`** - Movies 401-600
5. **`TOP_1000_MOVIES_BATCH_4.json`** - Movies 601-800
6. **`TOP_1000_MOVIES_BATCH_5.json`** - Movies 801-1000

---

## **🚀 Quick Upload (Automated)**

### **Option 1: PowerShell Script (Easiest)**

```powershell
.\upload-top-1000-movies.ps1
```

This will:
- Upload all 5 batches automatically
- Wait between batches
- Show progress for each batch
- Save detailed results to files

---

## **📋 Manual Upload (Step by Step)**

### **Batch 1 (Movies 1-200):**

```powershell
$json = Get-Content TOP_1000_MOVIES_BATCH_1.json -Raw
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/queue/bulk" -Method Post -ContentType "application/json" -Body $json
```

### **Batch 2 (Movies 201-400):**

```powershell
$json = Get-Content TOP_1000_MOVIES_BATCH_2.json -Raw
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/queue/bulk" -Method Post -ContentType "application/json" -Body $json
```

### **Batch 3 (Movies 401-600):**

```powershell
$json = Get-Content TOP_1000_MOVIES_BATCH_3.json -Raw
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/queue/bulk" -Method Post -ContentType "application/json" -Body $json
```

### **Batch 4 (Movies 601-800):**

```powershell
$json = Get-Content TOP_1000_MOVIES_BATCH_4.json -Raw
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/queue/bulk" -Method Post -ContentType "application/json" -Body $json
```

### **Batch 5 (Movies 801-1000):**

```powershell
$json = Get-Content TOP_1000_MOVIES_BATCH_5.json -Raw
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/queue/bulk" -Method Post -ContentType "application/json" -Body $json
```

---

## **🎯 What Happens Next:**

### **1. Queue Processing**
- Movies added to download queue
- System fetches torrents automatically
- Downloads begin in priority order

### **2. Download Progress**
- Check queue: `http://91.98.78.170:3001`
- Status: queued → downloading → uploading → completed

### **3. Auto-Upload to FileMoon**
- Completed downloads upload to FileMoon automatically
- Embed URLs generated

### **4. Appear on MonsterMunchers**
- Public API updates immediately
- Movies appear on your streaming site with "MonsterMunchers (Premium HD)" source

---

## **⏱️ Timeline Estimate:**

| Stage | Time | Details |
|-------|------|---------|
| **Upload to Queue** | 2-3 min | Add 1000 movies to queue |
| **Find Torrents** | 5-10 min | Jackett searches for each movie |
| **Download** | 24-72 hours | Depends on seeders and disk space |
| **Upload to FileMoon** | Automatic | Happens during download |
| **Available on Site** | Immediate | As soon as uploaded |

---

## **📊 Priority System:**

Movies are prioritized based on:
- **Priority 1** - Highly rated (8.0+) with 1000+ votes
- **Priority 1** - Very popular (popularity > 100)
- **Priority 0** - Everything else

High priority movies download first!

---

## **🎬 Example Movies Included:**

**Classics:**
- The Shawshank Redemption
- The Godfather
- Pulp Fiction
- Fight Club

**Modern Blockbusters:**
- Avengers: Endgame
- Spider-Man: No Way Home
- Oppenheimer
- Barbie
- Dune Part Two

**Action:**
- John Wick 1-4
- Mission: Impossible 1-7
- Mad Max: Fury Road

**Sci-Fi:**
- Inception
- Interstellar
- The Matrix
- Blade Runner 2049

**Horror:**
- The Shining
- The Conjuring
- Hereditary
- A Quiet Place

And 900+ more!

---

## **💾 Storage Requirements:**

**Estimated:**
- Average movie size: ~4-6 GB
- 1000 movies: ~4-6 TB total
- Consider uploading in phases!

**Recommendation:**
- Start with Batch 1 (200 movies)
- Monitor disk space
- Upload next batch when ready

---

## **🔍 Check Upload Results:**

### **Via Web Interface:**
```
http://91.98.78.170:3001
```

### **Via API:**
```bash
# Check queue status
curl http://91.98.78.170:3001/api/videos

# Check completed count
curl http://91.98.78.170:3001/api/videos?status=completed

# Check downloading
curl http://91.98.78.170:3001/api/videos?status=downloading
```

---

## **📈 Monitor Progress:**

### **Real-time Queue Status:**
```powershell
# Check current queue
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos" | Select-Object -ExpandProperty videos | Group-Object status | Format-Table Count, Name
```

### **Completed Movies:**
```powershell
# See completed movies
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/videos?status=completed" | Select-Object -ExpandProperty videos | Format-Table id, title, quality
```

---

## **🎉 When Complete:**

After movies finish uploading, MonsterMunchers will automatically:
1. ✅ Detect them via public API
2. ✅ Show "MonsterMunchers (Premium HD)" as first source
3. ✅ Prioritize self-hosted over external sources
4. ✅ Display file size and quality info
5. ✅ Play with NO sandbox restrictions

---

## **📋 Upload Instructions:**

### **Recommended Approach:**

```powershell
# Run the automated script
.\upload-top-1000-movies.ps1
```

Or manually:

```powershell
# Upload batch 1 (recommended to start)
$json = Get-Content TOP_1000_MOVIES_BATCH_1.json -Raw
Invoke-RestMethod -Uri "http://91.98.78.170:3001/api/queue/bulk" -Method Post -ContentType "application/json" -Body $json

# Wait for batch 1 to process before uploading batch 2
```

---

## **⚠️ Important Notes:**

1. **Disk Space:** Ensure you have enough space (4-6 TB for all 1000)
2. **Bandwidth:** Downloads will use significant bandwidth
3. **Time:** Full completion may take 2-3 days
4. **Duplicates:** System automatically skips movies already in queue
5. **Failed:** Some movies may fail (no torrents, DMCA, etc.)

---

## **🎯 Expected Results:**

After uploading Batch 1 (200 movies):
- ~150-180 will successfully add to queue
- ~10-20 may fail (no torrents found)
- ~5-10 may be duplicates (already queued)
- Downloads begin immediately
- Completed movies appear on MonsterMunchers within hours!

---

**Ready to upload? Run the script and watch your library grow!** 🚀

```powershell
.\upload-top-1000-movies.ps1
```




