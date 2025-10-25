# 🔥 FlareSolverr Setup Guide for Prowlarr

## **What is FlareSolverr?**

FlareSolverr is a proxy server that bypasses **Cloudflare protection** on torrent indexers.

### **When Do You Need It?**

You need FlareSolverr when indexers show errors like:
- ❌ "Cloudflare challenge detected"
- ❌ "Access denied" (Error 1020)
- ❌ "Checking your browser"
- ❌ Indexer tests fail with 403/503 errors

### **Do You Currently Need It?**

Based on your test, **your 4 indexers are working fine without it**:
- ✅ EZTV
- ✅ The Pirate Bay
- ✅ SkTorrent.org
- ✅ TorrentDownload

**Recommendation:** Only install FlareSolverr if you add indexers that fail due to Cloudflare.

---

## **Option 1: Install on Your Seedbox (Ultra.cc)**

Ultra.cc seedboxes have FlareSolverr available as an app.

### **Check if FlareSolverr is Available:**

1. Login to Ultra.cc control panel
2. Go to **Applications**
3. Look for **FlareSolverr** in available apps
4. Click **Install**

### **After Installation:**

You'll get an endpoint like:
```
http://localhost:8191
```

---

## **Option 2: Install on Your VPS (Docker - Recommended)**

### **Step 1: Install FlareSolverr via Docker**

```bash
# SSH to your VPS
ssh root@91.98.78.170

# Create FlareSolverr container
docker run -d \
  --name=flaresolverr \
  -p 8191:8191 \
  -e LOG_LEVEL=info \
  -e CAPTCHA_SOLVER=none \
  --restart unless-stopped \
  ghcr.io/flaresolverr/flaresolverr:latest
```

### **Step 2: Verify FlareSolverr is Running**

```bash
# Check if container is running
docker ps | grep flaresolverr

# Test FlareSolverr endpoint
curl http://localhost:8191/health
```

Expected response:
```json
{"status":"ok"}
```

---

## **Option 3: Install on Your VPS (Native - Alternative)**

If you don't want to use Docker:

```bash
# Install dependencies
apt-get update
apt-get install -y python3 python3-pip chromium chromium-driver

# Install FlareSolverr
pip3 install flaresolverr

# Run FlareSolverr (use PM2 to keep it running)
pm2 start "python3 -m flaresolverr" --name flaresolverr
pm2 save
```

---

## **Configure Prowlarr to Use FlareSolverr**

### **Step 1: Add FlareSolverr to Prowlarr**

1. Login to Prowlarr: https://spiedz.moon.usbx.me/prowlarr

2. Go to **Settings → Indexers**

3. Scroll to **"FlareSolverr"** section

4. Add FlareSolverr settings:
   ```
   Host: http://localhost:8191  (if on seedbox)
   OR
   Host: http://91.98.78.170:8191  (if on VPS)
   
   Tags: (leave empty to apply to all indexers)
   ```

5. Click **Test** → Should show "✅ Success"

6. Click **Save**

### **Step 2: Apply to Specific Indexers (Optional)**

If only certain indexers need FlareSolverr:

1. Go to **Indexers** tab
2. Edit the indexer (e.g., "1337x")
3. Scroll to **"Tags"**
4. Add tag: `flaresolverr`
5. Go back to **Settings → FlareSolverr**
6. Add the same tag: `flaresolverr`
7. Save both

Now only indexers with that tag will use FlareSolverr.

---

## **Quick Docker Setup Script**

Run this on your VPS to install FlareSolverr:

```bash
#!/bin/bash

echo "🔥 Installing FlareSolverr..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker not found. Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
fi

# Install FlareSolverr
docker run -d \
  --name=flaresolverr \
  -p 8191:8191 \
  -e LOG_LEVEL=info \
  -e CAPTCHA_SOLVER=none \
  --restart unless-stopped \
  ghcr.io/flaresolverr/flaresolverr:latest

echo "✅ FlareSolverr installed!"
echo ""
echo "Test it with:"
echo "  curl http://localhost:8191/health"
echo ""
echo "Add to Prowlarr:"
echo "  Settings → Indexers → FlareSolverr"
echo "  Host: http://localhost:8191"
```

---

## **Testing FlareSolverr**

### **Test from VPS:**

```bash
curl -X POST http://localhost:8191/v1 \
  -H "Content-Type: application/json" \
  -d '{
    "cmd": "request.get",
    "url": "https://1337x.to",
    "maxTimeout": 60000
  }'
```

Expected: Returns HTML content (bypassed Cloudflare)

---

## **Performance Impact**

| Scenario | Without FlareSolverr | With FlareSolverr |
|----------|---------------------|-------------------|
| **Speed** | Fast (1-3s) | Slower (5-10s) |
| **Success Rate** | 70-80% | 95%+ |
| **Resource Usage** | Low | Medium (uses Chromium) |

**Recommendation:** Only use FlareSolverr for indexers that need it (via tags).

---

## **🎯 My Recommendation for You**

### **Right Now: DON'T Install It**

Your 4 indexers are working perfectly without FlareSolverr:
- ✅ 154 results found
- ✅ Fast searches (<5s)
- ✅ No Cloudflare errors

### **Install Later If:**

1. You add new indexers that fail with Cloudflare errors
2. Your current indexers start showing "Access denied" errors
3. Success rate drops below 70%

---

## **Quick Decision Matrix**

| Symptom | Need FlareSolverr? |
|---------|-------------------|
| Indexers working fine | ❌ No |
| Getting 403/503 errors | ✅ Yes |
| "Cloudflare challenge" errors | ✅ Yes |
| Slow searches but working | ❌ No |
| Some indexers failing | ✅ Maybe (only for those) |

---

## **If You Want to Install Anyway**

**Easiest Method (Docker on VPS):**

```bash
# 1. SSH to VPS
ssh root@91.98.78.170

# 2. Install FlareSolverr
docker run -d --name=flaresolverr -p 8191:8191 \
  -e LOG_LEVEL=info --restart unless-stopped \
  ghcr.io/flaresolverr/flaresolverr:latest

# 3. Test
curl http://localhost:8191/health

# 4. Add to Prowlarr
# Settings → Indexers → FlareSolverr
# Host: http://localhost:8191
```

**Time:** 2 minutes
**Cost:** €0
**Benefit:** Better success rate for protected indexers

---

## **🆘 Troubleshooting**

### **FlareSolverr not starting:**
```bash
docker logs flaresolverr
```

### **Prowlarr can't connect to FlareSolverr:**
- Check if port 8191 is open
- Use `http://localhost:8191` not `https://`
- Check Docker logs

### **Slower searches:**
- FlareSolverr adds 3-5 seconds per request
- Only apply to indexers that need it (use tags)

---

## **✅ Summary**

**Current Status:** You **DON'T need** FlareSolverr right now.

**Install if:** You add indexers like 1337x, RARBG clones, or other Cloudflare-protected sites.

**Installation:** Use Docker on VPS (2 minutes setup).

---

**Want me to install it anyway, or wait until you need it?** 🎯




