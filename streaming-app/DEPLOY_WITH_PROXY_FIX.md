# 🚀 Deploy MonsterMunchers with Proxy Fix

## **Problem Identified:**
Your production site is using an OLD build that doesn't have the proxy configuration.

The console shows:
```
🔍 Checking self-hosted source for movie 238...
⚠️ No self-hosted source, checking external sources...
```

This means it's trying to use HTTP API directly (blocked by browser).

---

## **✅ SOLUTION: Rebuild & Deploy**

### **Step 1: Rebuild the App**

```powershell
cd C:\Users\marci\Desktop\MonsterMunchers\streaming-app
npm run build
```

This will create a new build with:
- ✅ Proxy configuration (`/filemoon-api/` for production)
- ✅ Episode overlay feature
- ✅ Player API integration

---

### **Step 2: Add Nginx Proxy on Streaming Server**

SSH to streaming server:
```bash
ssh root@46.62.199.210
```

Edit nginx config:
```bash
nano /etc/nginx/sites-available/default
```

Find the `server` block for your HTTPS site and add this **BEFORE** the last `}`:

```nginx
    # FileMoon API Proxy
    location /filemoon-api/ {
        proxy_pass http://91.98.78.170:3001/api/public/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        # CORS headers
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_read_timeout 60s;
    }
```

Save (Ctrl+X, Y, Enter) and reload:
```bash
nginx -t
systemctl reload nginx
```

---

### **Step 3: Deploy the New Build**

On your local machine:
```powershell
cd C:\Users\marci\Desktop\MonsterMunchers\streaming-app
.\deploy-simple.ps1
```

Or manually:
```powershell
scp -r build/* root@46.62.199.210:/var/www/html/
```

---

### **Step 4: Clear Browser Cache & Test**

1. Open your production site: `https://monstermunchers.club`
2. Hard refresh: **Ctrl+F5** or **Ctrl+Shift+R**
3. Go to a movie page: `https://monstermunchers.club/movie/238`
4. Open console (F12)
5. Look for: `✅ FileMoon: Found The Godfather`

---

## **🧪 Quick Test After Deploy:**

In browser console on production:
```javascript
fetch('/filemoon-api/movies')
  .then(r => r.json())
  .then(d => console.log('✅ Proxy works! Movies:', d.total))
  .catch(e => console.error('❌ Error:', e));
```

Should show: `✅ Proxy works! Movies: 235`

---

## **📋 Complete Commands:**

### **On Local Machine:**
```powershell
# 1. Rebuild
cd C:\Users\marci\Desktop\MonsterMunchers\streaming-app
npm run build

# 2. Deploy
.\deploy-simple.ps1
```

### **On Streaming Server (46.62.199.210):**
```bash
# 1. Add nginx proxy
nano /etc/nginx/sites-available/default
# (add the location block shown above)

# 2. Test & reload
nginx -t
systemctl reload nginx

# 3. Test proxy works
curl https://monstermunchers.club/filemoon-api/movies
# Should return JSON
```

---

## **✅ What Will Happen:**

After rebuild & deploy:
1. ✅ App uses `/filemoon-api/` in production (HTTPS)
2. ✅ Nginx proxies to `http://91.98.78.170:3001/api/public/` (HTTP)
3. ✅ Browser only sees HTTPS - no mixed content error
4. ✅ MonsterMunchers source appears on 235+ movies!
5. ✅ Console shows: `✅ FileMoon: Found...`

---

## **⏱️ Timeline:**
- Build: 2-3 minutes
- Nginx config: 1 minute
- Deploy: 2-3 minutes
- **Total: ~5-7 minutes**

---

**Run the commands now and MonsterMunchers source will appear!** 🚀


