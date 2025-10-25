# 🚀 FileMoon Integration - Quick Start

Get your MonsterMunchers site integrated with FileMoon in **3 minutes**!

---

## ⚡ Ultra-Quick Setup

### Option 1: Automatic Setup (Recommended)

**Windows:**
```powershell
cd streaming-app
.\setup-filemoon.ps1
```

**Linux/Mac:**
```bash
cd streaming-app
chmod +x setup-filemoon.sh
./setup-filemoon.sh
```

### Option 2: Manual Setup

```bash
cd streaming-app

# 1. Copy environment template
cp env.example .env

# 2. Edit .env and add:
# REACT_APP_FILEMOON_API=http://91.98.78.170:3001/api
# REACT_APP_FILEMOON_API_KEY=monstermunchers_secret_2025

# 3. Build and deploy
npm run build
./deploy.bat
```

---

## ✅ Verify It's Working

### 1. Check Admin Panel

Visit: **`https://monstermunchers.club/admin/filemoon`**

You should see:
- ✅ **Green "API Online"** indicator
- ✅ Statistics (total videos, completed, etc.)
- ✅ Recent videos table

### 2. Test a Self-Hosted Movie

1. Go to FileMoon uploader: `http://91.98.78.170:3001/queue.html`
2. Add a test movie (e.g., The Matrix - TMDB ID: 603)
3. Wait for it to complete
4. Visit the movie page on MonsterMunchers
5. Look for: **`👑 PREMIUM 1080P`** badge

### 3. Test Upload Request

1. Go to admin panel: `/admin/filemoon`
2. Click **"Request Upload"** tab
3. Fill in:
   - Title: `Inception`
   - TMDB ID: `27205`
   - Type: `Movie`
   - Priority: `10`
4. Click **"Request Upload"**
5. Should show: ✅ Success message

---

## 🎯 Your API Key

```
API Key: monstermunchers_secret_2025
API URL: http://91.98.78.170:3001/api
```

**Already configured in:**
- ✅ `env.example`
- ✅ `setup-filemoon.ps1`
- ✅ `setup-filemoon.sh`

---

## 📦 What You Get

### ✨ Features Now Active

**1. Premium HD Branding**
```
👑 PREMIUM 1080P  │ 1080p │ 3.0 GB
```
- Appears on all self-hosted content
- Purple gradient badge with crown icon
- Animated pulse effect

**2. Smart Video Source Priority**
```
User watches movie
    ↓
Check FileMoon (self-hosted) → If found: Premium HD
    ↓
Check External Embeds → VidSrc, EmbedSu, etc.
```

**3. Admin Dashboard**
- Statistics overview
- Recent uploads list
- Upload request form
- Real-time status monitoring

**4. Bulk Upload**
- Add 100+ movies from JSON
- Automatic torrent search
- Priority queue management

---

## 🎬 Usage Examples

### Display Premium Badge (React)

```tsx
import PremiumHDBadge from './components/PremiumHDBadge';

<PremiumHDBadge
  isSelfHosted={true}
  quality="1080p"
  file_size_mb={3072}
/>
```

### Check if Video is Self-Hosted

```typescript
import { videoSourceService } from './services/videoSourceService';

const source = await videoSourceService.getMonsterMunchersSource(603);
if (source?.isSelfHosted) {
  console.log('Premium HD available!');
}
```

### Request Upload

```typescript
import filemoonIntegrationService from './services/filemoonIntegrationService';

const result = await filemoonIntegrationService.requestUpload(
  'The Matrix',  // title
  603,           // TMDB ID
  'movie',       // type
  undefined,     // season
  undefined,     // episode
  10             // priority
);
```

---

## 🧪 Quick Tests

### Test 1: API Connection

```bash
curl http://91.98.78.170:3001/health
# Expected: {"status":"ok", ...}
```

### Test 2: Get Completed Videos

```bash
curl "http://91.98.78.170:3001/api/videos?status=completed&limit=5"
# Expected: Array of video objects
```

### Test 3: PHP Proxy

```bash
curl "https://monstermunchers.club/api/video-source.php?tmdb_id=603&type=movie"
# Expected: {"success":true,"embed_url":"https://filemoon.sx/e/..."}
```

---

## 🐛 Troubleshooting

### "API Offline" in Admin Panel

```bash
# SSH to FileMoon server
ssh root@91.98.78.170

# Check if running
pm2 list

# If not running:
pm2 start filemoon-uploader
```

### "Premium Badge Not Showing"

1. Check video is completed in FileMoon
2. Hard refresh browser (Ctrl+Shift+R)
3. Check console for errors (F12)

### "Can't Request Uploads"

1. Verify API key in `.env`:
   ```
   REACT_APP_FILEMOON_API_KEY=monstermunchers_secret_2025
   ```
2. Rebuild: `npm run build`
3. Redeploy: `./deploy.bat`

---

## 📚 Full Documentation

**Need more details?**

- 📖 **Complete Guide:** `FILEMOON_INTEGRATION_GUIDE.md` (600+ lines)
- 📋 **Summary:** `FILEMOON_INTEGRATION_SUMMARY.md`
- 🔧 **API Reference:** `/filemoon-uploader/STREAMING_SITE_INTEGRATION.md`

---

## 🎉 That's It!

Your MonsterMunchers site is now integrated with FileMoon!

**What's Next:**
1. ✅ Run setup script
2. ✅ Build & deploy
3. ✅ Test admin panel
4. 🎬 Start uploading movies!

**Upload Priority Movies:**
```bash
# Visit FileMoon uploader queue page
http://91.98.78.170:3001/queue.html

# Use PRIORITY_MOVIES_TO_UPLOAD.json
# Paste and click "Bulk Add from JSON"
```

---

**Configuration Summary:**

| Setting | Value |
|---------|-------|
| API URL | `http://91.98.78.170:3001/api` |
| API Key | `monstermunchers_secret_2025` |
| Admin Panel | `/admin/filemoon` |
| Priority Self-Hosted | `true` |

---

**Happy Streaming!** 🚀🎬🍿




