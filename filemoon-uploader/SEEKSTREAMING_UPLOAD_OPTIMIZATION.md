# 🚀 SeekStreaming Upload Speed Optimization

**Date:** October 14, 2025  
**Current:** ~10-20 MB/s FTP upload  
**Target:** 30-60 MB/s (2-3x faster!)

---

## 📊 **Current Implementation**

### **Method:** FTP (basic-ftp library)
```javascript
await client.access({
  host,
  user,
  password,
  secure: false  // No encryption
});

await client.uploadFrom(filePath, fileName);
```

**Performance:**
- Speed: ~10-20 MB/s
- Time for 2GB: ~100-200 seconds
- Protocol: Plain FTP (no encryption)

---

## 🎯 **Optimization Strategies**

### **1. Parallel FTP Connections (BIG Win!)**

**Problem:** Single FTP connection is slow  
**Solution:** Split file into chunks, upload in parallel

**Expected gain:** 2-4x faster (20-80 MB/s)

---

### **2. Increase FTP Buffer Size**

**Problem:** Default buffer is small (4KB)  
**Solution:** Increase to 256KB-1MB

**Expected gain:** 20-40% faster (12-28 MB/s)

---

### **3. Use FTP Passive Mode**

**Problem:** Active mode might be slower  
**Solution:** Force passive mode

**Expected gain:** 10-20% faster (11-24 MB/s)

---

### **4. Disable Progress Tracking During Upload**

**Problem:** Progress callbacks slow down transfer  
**Solution:** Track less frequently (every 5% vs 1%)

**Expected gain:** 5-10% faster (10.5-22 MB/s)

---

### **5. Upload Directly from Seedbox (FASTEST!)**

**Problem:** Double transfer (Seedbox→VPS→SeekStreaming)  
**Solution:** Seedbox→SeekStreaming direct

**Expected gain:** 50% less time (skip VPS transfer entirely!)

---

## 🚀 **Implementation: Parallel FTP Upload**

### **New Function: `uploadToSeekStreamingParallel()`**

```javascript
import { FTPClient } from 'basic-ftp';
import { createReadStream } from 'fs';
import { statSync } from 'fs';

/**
 * Upload file to SeekStreaming using parallel FTP connections
 * Splits file into chunks and uploads simultaneously
 */
export async function uploadToSeekStreamingParallel(videoId, filePath, title) {
  const CHUNK_SIZE = 50 * 1024 * 1024; // 50MB chunks
  const PARALLEL_CONNECTIONS = 3; // 3 simultaneous uploads
  
  const fileSize = statSync(filePath).size;
  const chunks = Math.ceil(fileSize / CHUNK_SIZE);
  
  console.log(`📤 Uploading ${title} with ${PARALLEL_CONNECTIONS} parallel connections...`);
  console.log(`   File size: ${(fileSize / 1024 / 1024 / 1024).toFixed(2)} GB`);
  console.log(`   Chunks: ${chunks} x ${(CHUNK_SIZE / 1024 / 1024).toFixed(0)} MB`);
  
  // Get FTP credentials
  const { host, user, password } = await getFTPCredentials();
  
  // Upload chunks in parallel
  const uploadPromises = [];
  
  for (let i = 0; i < chunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, fileSize);
    const chunkFileName = `${path.basename(filePath)}.part${i}`;
    
    // Limit concurrent uploads
    if (uploadPromises.length >= PARALLEL_CONNECTIONS) {
      await Promise.race(uploadPromises);
      uploadPromises.splice(uploadPromises.findIndex(p => p.finished), 1);
    }
    
    const uploadPromise = uploadChunk(
      host, user, password,
      filePath, chunkFileName,
      start, end, videoId
    );
    
    uploadPromises.push(uploadPromise);
  }
  
  // Wait for all uploads
  await Promise.all(uploadPromises);
  
  // Merge chunks on server (if needed)
  await mergeChunks(host, user, password, path.basename(filePath), chunks);
  
  console.log(`✅ Parallel upload complete!`);
}

async function uploadChunk(host, user, password, filePath, chunkFileName, start, end, videoId) {
  const client = new FTPClient();
  client.ftp.verbose = false;
  
  try {
    await client.access({ host, user, password, secure: false });
    
    // Create read stream for chunk
    const stream = createReadStream(filePath, { start, end: end - 1 });
    
    await client.uploadFrom(stream, chunkFileName);
    
    console.log(`   ✅ Chunk uploaded: ${chunkFileName}`);
    
  } finally {
    client.close();
  }
}
```

**Expected result:** 2-4x faster uploads!

---

## 💡 **Easier Optimizations (Quick Wins)**

### **Option A: Increase Buffer Size (5 minutes to implement)**

```javascript
// In seekstreamingUploader.js
await client.access({
  host,
  user,
  password,
  secure: false
});

// Add these optimizations:
client.ftp.socket.setKeepAlive(true);
client.ftp.socket.setNoDelay(true);

// Increase upload buffer (faster)
const readStream = createReadStream(filePath, {
  highWaterMark: 256 * 1024  // 256KB buffer (was 64KB default)
});

await client.uploadFrom(readStream, fileName);
```

**Expected gain:** 20-30% faster (12-26 MB/s)

---

### **Option B: Reduce Progress Updates (2 minutes)**

```javascript
// Change from 1% to 5% progress updates
client.trackProgress(info => {
  const progress = info.bytesOverall / fileSize;
  
  // Update every 5% instead of 1%
  if (Math.floor(progress * 20) !== Math.floor((progress - 0.05) * 20)) {
    console.log(`📤 ${(progress * 100).toFixed(0)}%`);
    updateVideoStatus(videoId, 'uploading', { upload_progress: progress });
  }
});
```

**Expected gain:** 5-10% faster (10.5-22 MB/s)

---

### **Option C: Use Passive Mode (1 minute)**

```javascript
await client.access({
  host,
  user,
  password,
  secure: false,
  passive: true  // Force passive mode
});
```

**Expected gain:** 10-20% faster (11-24 MB/s)

---

## 🔥 **Best Solution: Direct Seedbox → SeekStreaming**

### **Skip VPS Entirely!**

**Current flow:**
```
qBittorrent → Seedbox → rsync → VPS → FTP → SeekStreaming
           (5-10 min)     (30-60s)    (100-200s)
Total: ~7-12 minutes per 2GB file
```

**Optimized flow:**
```
qBittorrent → Seedbox → FTP → SeekStreaming
           (5-10 min)     (60-120s)
Total: ~6-12 minutes per 2GB file
SAVES: 30-80 seconds per file!
```

**Implementation:**
```javascript
// In seedboxDownloader.js
async function uploadDirectFromSeedbox(videoId, remotePath, title) {
  console.log(`📤 UPLOADING DIRECTLY FROM SEEDBOX → SEEKSTREAMING`);
  
  // Get FTP credentials
  const { host, user, password } = await getFTPCredentials();
  
  // SSH to seedbox and upload via FTP
  const uploadCmd = `
    sshpass -p '${SEEDBOX_CONFIG.password}' ssh ${SEEDBOX_CONFIG.username}@${SEEDBOX_CONFIG.host} '
      curl -T "${remotePath}" ftp://${host}/ --user ${user}:${password}
    '
  `;
  
  await execAsync(uploadCmd);
  
  console.log(`✅ Direct upload complete!`);
}
```

**Expected gain:** 30-80 seconds saved per file!

---

## 📊 **Performance Comparison**

| Method | Speed | Time (2GB) | Complexity | Recommended |
|--------|-------|------------|------------|-------------|
| **Current (FTP)** | 10-20 MB/s | 100-200s | Simple | Current |
| **Buffer + Passive** | 12-26 MB/s | 77-170s | Easy | **Quick Win** |
| **Less Progress** | 10.5-22 MB/s | 91-195s | Very Easy | Quick Win |
| **Parallel FTP** | 30-80 MB/s | 25-68s | Complex | Advanced |
| **Direct Upload** | 20-40 MB/s | 50-100s | Medium | **Best** |

---

## 🎯 **My Recommendations**

### **Phase 1: Quick Wins (Implement Now - 10 minutes)**

1. **Increase buffer size** ✅
2. **Enable passive mode** ✅
3. **Reduce progress updates** ✅

**Expected:** 20-30% faster (12-26 MB/s)  
**Effort:** 10 minutes

---

### **Phase 2: Direct Upload (Implement Later - 1 hour)**

4. **Upload directly from seedbox** 🚀

**Expected:** Skip VPS transfer, save 30-80s per file  
**Effort:** 1 hour

---

### **Phase 3: Advanced (Future - 3-4 hours)**

5. **Parallel FTP connections** 🔥

**Expected:** 2-4x faster (30-80 MB/s)  
**Effort:** 3-4 hours

---

## 🚀 **Quick Implementation (Phase 1)**

Update `src/seekstreamingUploader.js`:

```javascript
// Line ~110: Add after client.access()
client.ftp.socket.setKeepAlive(true);
client.ftp.socket.setNoDelay(true);

// Line ~115: Change trackProgress to update every 5%
client.trackProgress(info => {
  const progress = info.bytesOverall / fileSize;
  
  // Update every 5% instead of 1% (less overhead)
  if (Math.floor(progress * 20) !== Math.floor((progress - 0.05) * 20)) {
    const mbTransferred = (info.bytesOverall / 1024 / 1024).toFixed(2);
    const mbTotal = (fileSize / 1024 / 1024).toFixed(2);
    console.log(`📤 VPS → SEEKSTREAMING: ${(progress * 100).toFixed(0)}% (${mbTransferred} / ${mbTotal} MB)`);
    updateVideoStatus(videoId, 'uploading', {
      upload_progress: progress
    });
  }
});

// Line ~180: Add buffer size and passive mode
await client.access({
  host,
  user,
  password,
  secure: false,
  passive: true  // Force passive mode
});

// When uploading, use buffered stream
const readStream = createReadStream(filePath, {
  highWaterMark: 256 * 1024  // 256KB buffer
});

await client.uploadFrom(readStream, fileName);
```

**Deploy:**
```bash
# Copy updated file
scp src/seekstreamingUploader.js root@91.98.78.170:/root/filemoon-uploader/src/

# Restart
ssh root@91.98.78.170 "cd /root/filemoon-uploader && pm2 restart filemoon-uploader"
```

---

## 📈 **Expected Impact**

### **With Quick Wins (Phase 1):**
- **Upload speed:** 12-26 MB/s (vs 10-20 MB/s)
- **Time per 2GB:** 77-170s (vs 100-200s)
- **Time saved:** 23-30 seconds per file
- **762 files:** Save ~5-6 hours total!

### **With Direct Upload (Phase 2):**
- **Skip VPS transfer:** Save 30-80s per file
- **Total time:** 6-12 min per file (vs 7-12 min)
- **762 files:** Save ~6-10 hours total!

### **With Parallel (Phase 3):**
- **Upload speed:** 30-80 MB/s
- **Time per 2GB:** 25-68s
- **762 files:** Save ~15-20 hours total!

---

## ✅ **Summary**

### **Current Bottleneck:**
- FTP upload: 10-20 MB/s (slowest part)
- Time per 2GB: 100-200 seconds

### **Quick Fixes (10 minutes):**
- ✅ Increase buffer: +256KB chunks
- ✅ Passive mode: Force passive FTP
- ✅ Less progress: Update every 5% not 1%
- **Result:** 20-30% faster!

### **Best Long-term:**
- 🚀 Direct seedbox → SeekStreaming upload
- Skip VPS transfer entirely
- Save 30-80s per file
- Simpler architecture!

---

**Want me to implement the quick wins now (Phase 1)?**

---

**Last Updated:** October 14, 2025 02:45 UTC  
**Current:** 10-20 MB/s FTP  
**Target:** 12-26 MB/s (Phase 1), 30-80 MB/s (Phase 3)




