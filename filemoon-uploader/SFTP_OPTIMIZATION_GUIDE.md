# 🚀 SFTP Transfer Speed Optimization Guide

**Date:** October 14, 2025  
**Current Speed:** ~20-30 MB/s  
**Target Speed:** 50-100 MB/s (2-3x faster!)

---

## 📊 **Current SFTP Implementation**

Your current code uses `ssh2-sftp-client` with `fastGet()`:

```javascript
await sftp.fastGet(remotePath, localPath, {
  step: (transferred, chunk, total) => {
    // Progress tracking
  }
});
```

**Current performance:**
- Speed: ~20-30 MB/s
- Time for 2GB: ~1-2 minutes
- Bottleneck: SSH2 default settings

---

## 🎯 **Optimization Strategies**

### **1. Use Compression (Quick Win!)**

SSH compression can speed up transfers by 20-40%:

```javascript
await sftp.connect({
  host: SEEDBOX_CONFIG.host,
  port: SEEDBOX_CONFIG.port,
  username: SEEDBOX_CONFIG.username,
  password: SEEDBOX_CONFIG.password,
  readyTimeout: 20000,
  algorithms: {
    compress: ['zlib@openssh.com', 'zlib', 'none']  // Enable compression
  }
});
```

**Expected gain:** 20-40% faster (25-42 MB/s)

---

### **2. Increase SSH Buffer Sizes (Moderate Win)**

Larger buffers = fewer round trips:

```javascript
await sftp.connect({
  host: SEEDBOX_CONFIG.host,
  port: SEEDBOX_CONFIG.port,
  username: SEEDBOX_CONFIG.username,
  password: SEEDBOX_CONFIG.password,
  readyTimeout: 20000,
  algorithms: {
    compress: ['zlib@openssh.com', 'zlib', 'none']
  },
  // Increase buffer sizes for faster transfers
  readChunkSize: 65536 * 4,  // 256KB chunks (default: 32KB)
  writeChunkSize: 65536 * 4  // 256KB chunks
});
```

**Expected gain:** 10-20% faster on top of compression (30-50 MB/s)

---

### **3. Optimize Cipher Algorithm (Small Win)**

Use faster ciphers (AES-CTR is fastest):

```javascript
await sftp.connect({
  host: SEEDBOX_CONFIG.host,
  port: SEEDBOX_CONFIG.port,
  username: SEEDBOX_CONFIG.username,
  password: SEEDBOX_CONFIG.password,
  readyTimeout: 20000,
  algorithms: {
    cipher: [
      'aes128-ctr',  // Fastest AES cipher
      'aes192-ctr',
      'aes256-ctr',
      'aes128-gcm@openssh.com',
      'aes256-gcm@openssh.com'
    ],
    compress: ['zlib@openssh.com', 'zlib', 'none']
  },
  readChunkSize: 65536 * 4,
  writeChunkSize: 65536 * 4
});
```

**Expected gain:** 5-10% faster (32-55 MB/s)

---

### **4. Use Direct `rsync` via SSH (BIG Win!)**

`rsync` is **much faster** than SFTP for large files:

```javascript
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function downloadFromSeedboxRsync(videoId, remotePath, localPath) {
  const startTime = Date.now();
  
  console.log(`📥 TRANSFERRING FROM SEEDBOX → VPS (Video ${videoId})`);
  console.log(`   Using rsync (much faster!)...`);
  
  try {
    // Build rsync command
    const cmd = [
      'rsync',
      '-avz',  // archive, verbose, compress
      '--progress',
      '--partial',  // resume interrupted transfers
      '--bwlimit=0',  // no bandwidth limit
      `${SEEDBOX_CONFIG.username}@${SEEDBOX_CONFIG.host}:${remotePath}`,
      localPath
    ].join(' ');
    
    // Use sshpass for password authentication
    const rsyncCmd = `sshpass -p '${SEEDBOX_CONFIG.password}' ${cmd}`;
    
    const { stdout, stderr } = await execAsync(rsyncCmd, {
      maxBuffer: 1024 * 1024 * 10  // 10MB buffer for output
    });
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`✅ rsync transfer complete in ${duration}s`);
    
    return { success: true, path: localPath, duration };
    
  } catch (error) {
    console.error(`❌ rsync failed:`, error.message);
    throw error;
  }
}
```

**Expected gain:** 50-100% faster (40-100 MB/s!)

---

### **5. Parallel Transfers (For Multiple Files)**

If downloading multiple files, transfer them in parallel:

```javascript
// Instead of sequential:
for (const file of files) {
  await downloadFromSeedbox(file);
}

// Do parallel:
await Promise.all(files.map(file => downloadFromSeedbox(file)));
```

**Expected gain:** Near-linear scaling with file count

---

### **6. Direct qBittorrent Web Download (FASTEST!)**

Ultra.cc seedboxes expose files via HTTPS. You could download directly from qBittorrent's web interface:

```javascript
async function downloadFromSeedboxDirect(videoId, torrentHash, localPath) {
  console.log(`📥 DIRECT DOWNLOAD FROM QBITTORRENT WEB UI`);
  
  try {
    // 1. Get torrent files from qBittorrent API
    const files = await getQBitTorrentFiles(torrentHash);
    const mainFile = files[0];  // Largest file
    
    // 2. Download via HTTPS (much faster than SFTP!)
    const downloadUrl = `https://spiedz.moon.usbx.me/qbittorrent/api/v2/torrents/files?hash=${torrentHash}`;
    
    const response = await axios({
      method: 'get',
      url: downloadUrl,
      responseType: 'stream',
      headers: {
        'Cookie': qbitAuthCookie
      }
    });
    
    const writer = fs.createWriteStream(localPath);
    response.data.pipe(writer);
    
    return new Promise((resolve, reject) => {
      writer.on('finish', () => resolve({ success: true, path: localPath }));
      writer.on('error', reject);
    });
    
  } catch (error) {
    console.error(`❌ Direct download failed:`, error.message);
    throw error;
  }
}
```

**Expected gain:** 100-200% faster (60-150 MB/s!) - No SSH overhead!

---

## 🎯 **Recommended Implementation**

### **Quick Wins (Implement Now):**

1. **Enable compression** ✅ Easy
2. **Increase buffer sizes** ✅ Easy
3. **Optimize cipher** ✅ Easy

These 3 changes combined: **30-60% faster** with ~10 lines of code!

---

### **Medium Effort (Implement Soon):**

4. **Use rsync instead of SFTP** ⚠️ Requires `rsync` + `sshpass` on VPS
   - Install: `apt-get install rsync sshpass`
   - Gain: **50-100% faster**

---

### **Advanced (For Later):**

5. **Direct qBittorrent download** 🔧 Requires API research
   - Most complex
   - Gain: **100-200% faster**
   - Best long-term solution

---

## 📝 **Implementation Code**

### **Option A: Quick SFTP Optimization (Easiest)**

Update `createSFTPConnection()` in `src/seedboxDownloader.js`:

```javascript
async function createSFTPConnection() {
  const sftp = new SFTPClientPkg();
  
  await sftp.connect({
    host: SEEDBOX_CONFIG.host,
    port: SEEDBOX_CONFIG.port,
    username: SEEDBOX_CONFIG.username,
    password: SEEDBOX_CONFIG.password,
    readyTimeout: 20000,
    
    // 🚀 OPTIMIZATIONS:
    algorithms: {
      // Fastest ciphers first
      cipher: [
        'aes128-ctr',
        'aes192-ctr',
        'aes256-ctr',
        'aes128-gcm@openssh.com',
        'aes256-gcm@openssh.com'
      ],
      // Enable compression
      compress: ['zlib@openssh.com', 'zlib', 'none']
    },
    
    // Larger buffers for faster transfers
    readChunkSize: 65536 * 4,  // 256KB (was 32KB)
    writeChunkSize: 65536 * 4  // 256KB (was 32KB)
  });
  
  return sftp;
}
```

**Expected result:** 30-60% faster SFTP transfers!

---

### **Option B: Use rsync (Fastest, Requires Install)**

Add new function to `src/seedboxDownloader.js`:

```javascript
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Download file from seedbox using rsync (much faster than SFTP)
 */
export async function downloadFromSeedboxRsync(videoId, remotePath, localPath) {
  const video = getVideo(videoId);
  console.log(`📥 TRANSFERRING FROM SEEDBOX → VPS (Video ${videoId}: ${video.title})`);
  console.log(`   Using rsync for maximum speed...`);
  console.log(`   Remote: ${remotePath}`);
  console.log(`   Local: ${localPath}`);
  
  const startTime = Date.now();
  
  try {
    // Build rsync command with optimizations
    const cmd = `sshpass -p '${SEEDBOX_CONFIG.password}' rsync -avz --progress --partial --compress-level=1 '${SEEDBOX_CONFIG.username}@${SEEDBOX_CONFIG.host}:${remotePath}' '${localPath}'`;
    
    addLog(videoId, 'SEEDBOX_DOWNLOAD', 'Starting rsync transfer from seedbox to VPS');
    
    // Execute rsync
    const { stdout, stderr } = await execAsync(cmd, {
      maxBuffer: 1024 * 1024 * 10  // 10MB buffer
    });
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    // Get file size
    const stat = await fs.promises.stat(localPath);
    const totalBytes = stat.size;
    const totalGB = (totalBytes / 1024 / 1024 / 1024).toFixed(2);
    const avgSpeed = (totalBytes / 1024 / 1024 / duration).toFixed(2);
    
    console.log(`✅ rsync transfer complete!`);
    console.log(`   Size: ${totalGB} GB`);
    console.log(`   Time: ${duration}s`);
    console.log(`   Avg Speed: ${avgSpeed} MB/s`);
    
    addLog(videoId, 'SEEDBOX_DOWNLOAD', `rsync transfer complete (${avgSpeed} MB/s avg)`);
    
    return {
      success: true,
      path: localPath,
      size: totalBytes,
      duration,
      avgSpeed
    };
    
  } catch (error) {
    console.error(`❌ rsync transfer failed:`, error.message);
    addLog(videoId, 'SEEDBOX_ERROR', `rsync transfer failed: ${error.message}`);
    throw error;
  }
}
```

**Installation:**
```bash
ssh root@91.98.78.170 "apt-get update && apt-get install -y rsync sshpass"
```

**Then replace calls to `downloadFromSeedbox()` with `downloadFromSeedboxRsync()`**

**Expected result:** 50-100% faster transfers! (40-100 MB/s)

---

## 📊 **Performance Comparison**

| Method | Speed | Time (2GB) | Complexity | Recommended |
|--------|-------|------------|------------|-------------|
| **Current SFTP** | 20-30 MB/s | 67-102s | ✅ Working | Current |
| **Optimized SFTP** | 30-50 MB/s | 40-68s | ✅ Easy | **Quick Win** |
| **rsync** | 40-100 MB/s | 20-51s | ⚠️ Requires install | **Best** |
| **Direct qBit** | 60-150 MB/s | 13-34s | 🔧 Complex | Future |

---

## 🚀 **My Recommendation: Optimized SFTP First**

### **Step 1: Apply Quick SFTP Optimizations (Now)**
- Takes 5 minutes
- No dependencies
- 30-60% faster
- Zero risk

### **Step 2: Install rsync (After testing)**
- Takes 10 minutes
- Requires `apt-get install`
- 50-100% faster
- Well-tested tool

### **Step 3: Consider Direct Download (Future)**
- Research qBittorrent Web API
- Most complex
- Best performance
- Long-term project

---

## ✅ **Implementation Plan**

### **Phase 1: Quick SFTP Optimization (5 minutes)**

1. Update `createSFTPConnection()` with optimizations
2. Deploy to VPS
3. Test with a few downloads
4. Monitor speed improvements

**Expected:** 30-60% faster (30-50 MB/s)

---

### **Phase 2: Install rsync (10 minutes)**

1. Install rsync and sshpass on VPS
2. Add `downloadFromSeedboxRsync()` function
3. Replace SFTP calls with rsync calls
4. Test and monitor

**Expected:** 50-100% faster (40-100 MB/s)

---

### **Phase 3: Test Combined with Higher Concurrency**

With faster transfers:
- 10 concurrent → no bottleneck!
- Could even try 12-15 concurrent
- 792 movies in ~8-12 hours (vs 16-26 hours)

---

## 🎯 **Final Recommendation**

**Start with Optimized SFTP (Option A):**
1. Easy to implement (5 minutes)
2. No dependencies
3. 30-60% faster immediately
4. Can always add rsync later

**Want me to implement it now?**

---

**Last Updated:** October 14, 2025 01:50 UTC  
**Current:** 20-30 MB/s SFTP  
**Target:** 40-100 MB/s with optimizations




