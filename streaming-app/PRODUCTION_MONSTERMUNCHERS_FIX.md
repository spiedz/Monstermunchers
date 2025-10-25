# 🔧 MonsterMunchers Source Not Appearing on Production - FIX

## **🔍 Problem:**
MonsterMunchers source works locally but doesn't appear on production site.

---

## **🎯 Most Likely Cause: CORS (Cross-Origin Resource Sharing)**

Your production site (e.g., `https://monstermunchers.com`) is trying to access:
```
http://91.98.78.170:3001/api/public/movies
```

But the browser blocks it because:
1. Different origin (domain)
2. Mixed content (HTTPS → HTTP)
3. CORS not configured on FileMoon uploader

---

## **✅ Solution 1: Configure CORS on FileMoon Uploader (Recommended)**

### **On your VPS (SSH into 91.98.78.170):**

```bash
# 1. SSH to VPS
ssh root@91.98.78.170

# 2. Go to FileMoon uploader
cd ~/filemoon-uploader

# 3. Edit public-api.js
nano src/public-api.js
```

### **Find this line (around line 29):**
```javascript
app.use(cors());
```

### **Replace with:**
```javascript
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://91.98.78.170',
    'https://monstermunchers.com',  // Replace with YOUR domain
    'https://www.monstermunchers.com',  // Replace with YOUR domain
    '*'  // Allow all (for testing - remove in production)
  ],
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

### **Save and restart:**
```bash
# Save file (Ctrl+X, Y, Enter)

# Restart public API
pm2 restart public-api

# Or if not using pm2:
pm2 restart all

# Check logs
pm2 logs public-api
```

---

## **✅ Solution 2: Use Server-Side Proxy (If CORS doesn't work)**

### **Create API proxy in your streaming app:**

#### **1. Create proxy file:**
`streaming-app/src/services/apiProxy.ts`

```typescript
/**
 * API Proxy to avoid CORS issues
 * Requests go through your server instead of directly to FileMoon API
 */

const USE_PROXY = process.env.NODE_ENV === 'production';
const PROXY_BASE = '/api-proxy';  // Your server proxy endpoint
const DIRECT_API = 'http://91.98.78.170:3001/api/public';

export const apiProxy = {
  getApiUrl: (endpoint: string): string => {
    if (USE_PROXY) {
      return `${PROXY_BASE}${endpoint}`;
    }
    return `${DIRECT_API}${endpoint}`;
  }
};
```

#### **2. Update filemoonIntegrationService.ts:**

Replace:
```typescript
const PUBLIC_API_BASE = 'http://91.98.78.170:3001/api/public';
```

With:
```typescript
import { apiProxy } from './apiProxy';

const PUBLIC_API_BASE = apiProxy.getApiUrl('');
```

#### **3. Configure Nginx reverse proxy:**

In your `/etc/nginx/sites-available/monstermunchers.conf`:

```nginx
server {
    listen 80;
    server_name monstermunchers.com www.monstermunchers.com;
    
    # Existing config...
    
    # Add proxy for FileMoon API
    location /api-proxy/ {
        proxy_pass http://91.98.78.170:3001/api/public/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # CORS headers
        add_header 'Access-Control-Allow-Origin' '*';
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS';
        add_header 'Access-Control-Allow-Headers' 'Content-Type';
    }
}
```

Then restart Nginx:
```bash
sudo nginx -t
sudo systemctl restart nginx
```

---

## **✅ Solution 3: Quick Test - Allow All Origins (TEMPORARY)**

### **For testing only, on VPS:**

```bash
cd ~/filemoon-uploader
nano src/public-api.js
```

Change line 29 to:
```javascript
app.use(cors({
  origin: '*',  // Allow ALL origins (NOT SECURE - testing only!)
  credentials: true
}));
```

Restart:
```bash
pm2 restart all
```

**⚠️ WARNING:** This allows ANY website to access your API. Only use for testing!

---

## **🔍 Diagnosis Steps:**

### **1. Check if it's CORS:**

Open browser console on your production site and look for:
```
Access to fetch at 'http://91.98.78.170:3001/api/public/movies' from origin 
'https://monstermunchers.com' has been blocked by CORS policy
```

If you see this → **It's CORS!** Use Solution 1 or 2.

### **2. Check if API is accessible:**

From your browser console on production:
```javascript
fetch('http://91.98.78.170:3001/api/public/movies')
  .then(r => r.json())
  .then(d => console.log('Movies:', d.total))
  .catch(e => console.error('Error:', e));
```

If error mentions CORS → Use Solution 1 or 2.

### **3. Check browser Network tab:**

1. Open Developer Tools (F12)
2. Go to Network tab
3. Filter by "Fetch/XHR"
4. Look for requests to `91.98.78.170:3001`
5. Check the response status:
   - **Status 0** or **CORS error** → CORS issue
   - **Status 404** → API not found
   - **Status 200** → API works, check JavaScript

---

## **🎯 Quick Fix Commands (SSH to VPS):**

```bash
# Connect to VPS
ssh root@91.98.78.170

# Go to FileMoon uploader
cd ~/filemoon-uploader

# Backup current file
cp src/public-api.js src/public-api.js.backup

# Edit CORS settings
nano src/public-api.js

# Find line with: app.use(cors());
# Replace with:
# app.use(cors({ origin: '*' }));

# Save (Ctrl+X, Y, Enter)

# Restart
pm2 restart all

# Check logs
pm2 logs
```

---

## **🧪 Test After Fix:**

### **On production site:**

1. Open browser console (F12)
2. Paste:
```javascript
fetch('http://91.98.78.170:3001/api/public/movies')
  .then(r => r.json())
  .then(d => console.log('✅ API accessible! Movies:', d.total))
  .catch(e => console.error('❌ Still blocked:', e));
```

3. If you see `✅ API accessible!` → CORS fixed!
4. Reload your movie page → MonsterMunchers source should appear!

---

## **📋 Summary:**

### **Problem:**
CORS blocking API requests from production site

### **Solution (Pick One):**

1. ✅ **Best:** Configure CORS on FileMoon uploader (add your domain)
2. ✅ **Good:** Use Nginx reverse proxy
3. ⚠️ **Testing:** Allow all origins (not secure)

### **Quick Steps:**
1. SSH to VPS
2. Edit `~/filemoon-uploader/src/public-api.js`
3. Change `app.use(cors())` to `app.use(cors({ origin: '*' }))`
4. Run `pm2 restart all`
5. Test on production site

---

**After fixing CORS, MonsterMunchers source will appear immediately!** 🎉

No need to rebuild or redeploy your streaming app - the fix is on the API side.


