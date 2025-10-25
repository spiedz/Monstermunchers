# 🧪 Testing FileMoon Integration on Localhost

## Step 1: Start Local Development Server

```bash
cd streaming-app
npm start
```

This will start the React app on `http://localhost:3000`

---

## Step 2: Test PHP Backend Locally

The PHP file needs a local PHP server to test. Let's set it up:

### Option A: Use PHP Built-in Server

```bash
cd streaming-app/public
php -S localhost:8080
```

Then test: `http://localhost:8080/api/video-source.php?tmdb_id=603&type=movie`

### Option B: Use XAMPP/WAMP (if installed)

Copy `streaming-app/public/api/video-source.php` to your XAMPP/WAMP `htdocs` folder.

---

## Step 3: Configure Local Environment

Create `.env` file in `streaming-app/`:

```bash
# Create .env from example
cp env.example .env
```

Edit `.env`:
```bash
REACT_APP_FILEMOON_API=http://91.98.78.170:3001/api
REACT_APP_FILEMOON_API_KEY=monstermunchers_secret_2025
NODE_ENV=development
```

---

## Step 4: Test FileMoon API Connection

```bash
curl "http://91.98.78.170:3001/health"
```

**Expected:** `{"status":"ok"}`

If not working, FileMoon uploader needs to be started.

---

## Step 5: Test Movie Lookup

```bash
# Check if The Matrix (603) is uploaded
curl "http://91.98.78.170:3001/api/videos?tmdb_id=603&status=completed"
```

**Expected:**
- If uploaded: Array with video object
- If not: Empty array `[]`

---

## Step 6: Check Browser Console

1. Start dev server: `npm start`
2. Open browser: `http://localhost:3000`
3. Navigate to a movie (e.g., The Matrix)
4. Open console (F12)
5. Look for logs:

```
🔍 Checking self-hosted source for movie 603...
✅ Self-hosted FileMoon source found (PREMIUM)
```

OR

```
🔍 Checking self-hosted source for movie 603...
⚠️ No self-hosted source, checking external sources...
```

---

## 🐛 Expected Behavior:

### If Movie IS Uploaded to FileMoon:

**Console:**
```
🔍 Checking self-hosted source for movie 603...
✅ Self-hosted FileMoon source found (PREMIUM)
✅ MonsterMunchers source available as PRIMARY: https://filemoon.sx/e/...
```

**Page Shows:**
```
👑 PREMIUM 1080P  │ 1080p │ 3.0 GB
⭐ MonsterMunchers (Premium HD) - Self-hosted
Vidking (HD) - Backup
...
```

### If Movie NOT Uploaded:

**Console:**
```
🔍 Checking self-hosted source for movie 603...
⚠️ No self-hosted source, checking external sources...
```

**Page Shows:**
```
⭐ Vidking (HD) - Primary
VidZee (HD) - Secondary
...
```

**This is CORRECT - it falls back to external sources!**

---

## ✅ Quick Test Steps:

```bash
# 1. Ensure .env exists
cd streaming-app
cat .env | grep FILEMOON
# Should show: REACT_APP_FILEMOON_API_KEY=monstermunchers_secret_2025

# 2. Start dev server
npm start

# 3. Open browser and check console
# Navigate to: http://localhost:3000/movie/603
# Open console (F12) and look for FileMoon logs
```

---

## 📋 Troubleshooting Localhost:

### Issue: CORS errors in console

**Solution:** The PHP proxy handles CORS, but on localhost the frontend calls it directly. The videoSourceService uses `/api/video-source.php` which won't work on localhost without a proxy.

**Quick Fix:** Test with external sources first. CORS won't be an issue in production.

### Issue: No logs in console

**Solution:** Make sure `NODE_ENV=development` in `.env`

### Issue: Can't reach 91.98.78.170:3001

**Solution:** FileMoon uploader needs to be accessible. Check:
```bash
curl http://91.98.78.170:3001/health
```

---

## 🎯 What to Expect on Localhost:

1. **If FileMoon API is reachable** → Integration will try to fetch sources
2. **If movies are uploaded** → Premium badge will appear
3. **If movies NOT uploaded** → Falls back to external sources (CORRECT!)

The integration is designed to **gracefully fail** - if FileMoon isn't available, it just uses external embeds.

---

## 🚀 Ready for Testing!

```bash
cd streaming-app
npm start
# Visit: http://localhost:3000/movie/603
# Check console (F12) for FileMoon logs
```




