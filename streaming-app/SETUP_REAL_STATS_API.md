# 📊 Setup Real Stats API for Admin Panel

## What This Does
Makes the admin panel read **real stats** from `/var/www/stats/` instead of showing mock data.

---

## 📋 Files Changed

1. **`public/api/stats.php`** - New API endpoint that reads from `/var/www/stats/`
2. **`src/services/nginxStatsService.ts`** - Updated to fetch from API (with fallback to mock data)

---

## 🚀 Deployment Steps

### **Step 1: Build the App**

```powershell
# On your local machine
cd C:\Users\marci\Desktop\MonsterMunchers\streaming-app
npm run build
```

### **Step 2: Deploy to VPS**

```powershell
# Upload the new build
scp -r build/* root@YOUR_VPS_IP:/var/www/monster-munchers/
```

Or use your existing deployment script:
```powershell
npm run deploy
```

### **Step 3: Set Permissions on VPS**

SSH into your VPS and run:

```bash
# Make sure the API file is accessible
chmod 644 /var/www/monster-munchers/api/stats.php

# Ensure stats directory is readable by web server
chmod 755 /var/www/stats
chmod 644 /var/www/stats/*.json

# Set proper ownership
chown -R www-data:www-data /var/www/monster-munchers/api/
```

### **Step 4: Test the API**

```bash
# Test the API directly
curl "http://YOUR_DOMAIN/api/stats.php?date=2025-10-05"

# Should return real stats like:
# {
#   "date": "2025-10-05",
#   "totalRequests": 7973,
#   "uniqueVisitors": 2636,
#   ...
# }
```

---

## ✅ Verification

### **1. Check Admin Panel**

1. Go to `https://yourdomain.com/admin`
2. Navigate to **"Server Stats"** tab
3. Select **October 5, 2025** from the date picker
4. You should see:
   - ✅ **7,973 total requests** (not mock data)
   - ✅ **2,636 unique visitors**
   - ✅ **7,463 page views**

### **2. Check Browser Console**

Open DevTools (F12) and check the Console:
- ✅ No errors about failed API calls
- ✅ Should see successful fetch to `/api/stats.php`

### **3. Test Different Dates**

- **Oct 5**: Should show real data (7,973 requests)
- **Oct 4 and earlier**: Will show mock data (no real stats saved yet)
- **Oct 6 (today)**: Will show mock data until tonight's backup runs

---

## 🔧 How It Works

### **Production Flow:**
1. Admin panel requests stats for a date
2. `nginxStatsService.ts` calls `/api/stats.php?date=2025-10-05`
3. PHP reads `/var/www/stats/2025-10-05.json`
4. Returns real data to admin panel

### **Fallback Behavior:**
- If API fails → Shows mock data
- If no stats file exists → Shows mock data
- If stats file has 0 requests → Shows mock data

This ensures the admin panel **always works**, even if real data isn't available yet.

---

## 📊 What You'll See

### **Before (Mock Data):**
```json
{
  "date": "2025-10-05",
  "totalRequests": 1234,  // ❌ Fake
  "uniqueVisitors": 456,  // ❌ Fake
  ...
}
```

### **After (Real Data):**
```json
{
  "date": "2025-10-05",
  "totalRequests": 7973,  // ✅ Real
  "uniqueVisitors": 2636, // ✅ Real
  "pageViews": 7463,      // ✅ Real
  "moviePages": 311,      // ✅ Real
  "seriesPages": 351,     // ✅ Real
  "homepageViews": 1012,  // ✅ Real
  "searchQueries": 22,    // ✅ Real
  ...
}
```

---

## 🐛 Troubleshooting

### **API Returns 404**
```bash
# Check if file exists
ls -la /var/www/monster-munchers/api/stats.php

# If missing, re-upload build
scp -r build/* root@YOUR_VPS_IP:/var/www/monster-munchers/
```

### **API Returns Empty Data**
```bash
# Check if stats files exist
ls -la /var/www/stats/

# Check permissions
chmod 644 /var/www/stats/*.json
```

### **Still Showing Mock Data**
```bash
# Check browser console for errors
# Open DevTools (F12) → Console tab

# Test API manually
curl "http://YOUR_DOMAIN/api/stats.php?date=2025-10-05"
```

### **PHP Errors**
```bash
# Check PHP error log
tail -50 /var/log/php-fpm.log
# or
tail -50 /var/log/nginx/error.log
```

---

## 🎯 Expected Behavior

| Date | What You'll See |
|------|----------------|
| **Oct 5** | ✅ Real data (7,973 requests) |
| **Oct 4 and earlier** | ⚠️ Mock data (old backups were broken) |
| **Oct 6 (today)** | ⚠️ Mock data (until tonight's backup) |
| **Oct 7+** | ✅ Real data (from fixed backup script) |

---

## 📅 Timeline

- **Now**: Deploy and see Oct 5 real data
- **Tonight (11:59 PM)**: Oct 6 stats will be saved
- **Tomorrow**: Oct 6 will show real data in admin panel
- **Going forward**: All dates will have real data

---

## ✅ Success Checklist

- [ ] Built app with `npm run build`
- [ ] Deployed to VPS
- [ ] Set permissions on `/var/www/stats/`
- [ ] Tested API with `curl`
- [ ] Checked admin panel shows real data for Oct 5
- [ ] Verified browser console has no errors

---

**Created:** October 6, 2025  
**Status:** Ready to Deploy ✅















