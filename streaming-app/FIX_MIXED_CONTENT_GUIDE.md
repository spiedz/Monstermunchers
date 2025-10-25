# 🔒 Fix Mixed Content Error - Complete Guide

## **Problem:**
```
Mixed Content: The page at 'https://monstermunchers.club' was loaded over HTTPS, 
but requested an insecure resource 'http://91.98.78.170:3001/api/public/movies'. 
This request has been blocked.
```

Your site uses HTTPS, but the FileMoon API uses HTTP. Browsers block this for security.

---

## **✅ Solution: Nginx Proxy**

Proxy the API requests through your streaming server so everything uses HTTPS.

---

## **📋 Step-by-Step Fix:**

### **Step 1: Update Nginx Configuration (Streaming Server)**

SSH to your streaming server:
```bash
ssh root@46.62.199.210
```

Edit your nginx config:
```bash
nano /etc/nginx/sites-available/monstermunchers
```

Find the `server` block for your site and add this **before** the closing `}`:

```nginx
    # FileMoon API Proxy (fixes HTTPS mixed content)
    location /filemoon-api/ {
        proxy_pass http://91.98.78.170:3001/api/public/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # CORS headers
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Content-Type' always;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
```

Save and exit (Ctrl+X, Y, Enter)

Test the configuration:
```bash
nginx -t
```

If OK, reload nginx:
```bash
systemctl reload nginx
```

---

### **Step 2: Rebuild Streaming App**

The code is already updated to use the proxy in production!

On your local machine:
```powershell
cd streaming-app
npm run build
```

---

### **Step 3: Deploy**

Use your existing deploy script:
```powershell
.\deploy-simple.ps1
# or
.\deploy-auto.ps1
```

---

### **Step 4: Test**

Visit your production site and open browser console:
```javascript
fetch('https://monstermunchers.club/filemoon-api/movies')
  .then(r => r.json())
  .then(d => console.log('✅ Proxy works! Movies:', d.total))
  .catch(e => console.error('❌ Error:', e));
```

If you see `✅ Proxy works!`, then reload a movie page - MonsterMunchers source should appear!

---

## **🎯 Quick Commands:**

### **On Streaming Server (46.62.199.210):**

```bash
# 1. Edit nginx config
sudo nano /etc/nginx/sites-available/monstermunchers

# Add the proxy location block (see above)

# 2. Test config
sudo nginx -t

# 3. Reload nginx
sudo systemctl reload nginx

# 4. Test proxy works
curl https://monstermunchers.club/filemoon-api/movies
# Should return JSON with movies
```

### **On Your Local Machine:**

```powershell
# 1. Code is already updated, just rebuild
cd streaming-app
npm run build

# 2. Deploy
.\deploy-simple.ps1

# 3. Test on production
# Visit: https://monstermunchers.club/movie/414906
# Check: MonsterMunchers source should appear!
```

---

## **📊 How It Works:**

### **Before (Broken):**
```
HTTPS Site → HTTP API ❌ BLOCKED by browser
https://monstermunchers.club → http://91.98.78.170:3001/api/public/movies
```

### **After (Fixed):**
```
HTTPS Site → HTTPS Proxy → HTTP API ✅ WORKS
https://monstermunchers.club → https://monstermunchers.club/filemoon-api/movies 
                                → http://91.98.78.170:3001/api/public/movies
```

The browser only sees HTTPS requests!

---

## **✅ Summary:**

1. **Nginx proxy** on streaming server forwards `/filemoon-api/*` to FileMoon API
2. **Streaming app** uses `/filemoon-api/` in production (HTTPS)
3. **Browser is happy** - all requests use HTTPS
4. **MonsterMunchers source appears!** 🎉

---

## **🔍 Troubleshooting:**

### **Test 1: Proxy works?**
```bash
curl https://monstermunchers.club/filemoon-api/movies
```
Should return JSON. If not, check nginx config.

### **Test 2: App using proxy?**
Open browser console on production site:
```javascript
console.log('NODE_ENV:', process.env.NODE_ENV);
```
Should show `production`.

### **Test 3: API accessible?**
```javascript
fetch('/filemoon-api/movies')
  .then(r => r.json())
  .then(console.log);
```
Should return movies list.

---

**After setup, MonsterMunchers source will appear on all 349+ movies!** 🚀


