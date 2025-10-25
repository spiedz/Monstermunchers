# 🌐 Domain Setup Guide - monstermunchers.xyz

**Date:** October 14, 2025  
**Domain:** monstermunchers.xyz  
**Purpose:** API access with proper CORS + SSL

---

## 🎯 **Setup Overview**

### **Goal:**
- Point `api.monstermunchers.xyz` → VPS (91.98.78.170)
- Add SSL certificate (Let's Encrypt)
- Fix CORS for production website
- Professional API endpoint

---

## 📋 **Step-by-Step Setup**

### **Step 1: DNS Configuration**

In your domain registrar (where you bought monstermunchers.xyz):

**Add these DNS records:**

```
Type    Name    Value               TTL
----    ----    -----               ---
A       api     91.98.78.170        3600
A       @       91.98.78.170        3600 (optional, for root domain)
```

**Wait 5-30 minutes** for DNS propagation.

**Verify DNS:**
```bash
# From your local machine
nslookup api.monstermunchers.xyz
ping api.monstermunchers.xyz
```

**Expected output:**
```
Name:    api.monstermunchers.xyz
Address: 91.98.78.170
```

---

### **Step 2: Install Nginx (Reverse Proxy)**

SSH to VPS and install Nginx:

```bash
ssh root@91.98.78.170

# Install Nginx
apt-get update
apt-get install -y nginx

# Check it's running
systemctl status nginx
```

---

### **Step 3: Configure Nginx for API**

Create Nginx config:

```bash
cat > /etc/nginx/sites-available/monstermunchers-api << 'EOF'
server {
    listen 80;
    server_name api.monstermunchers.xyz;
    
    # Enable CORS for all origins (API is public)
    add_header 'Access-Control-Allow-Origin' '*' always;
    add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
    add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept, Authorization, X-API-Key' always;
    add_header 'Access-Control-Max-Age' '86400' always;
    
    # Handle preflight requests
    if ($request_method = 'OPTIONS') {
        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
        add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept, Authorization, X-API-Key' always;
        add_header 'Access-Control-Max-Age' '86400' always;
        add_header 'Content-Type' 'text/plain; charset=utf-8';
        add_header 'Content-Length' '0';
        return 204;
    }
    
    # Proxy to Node.js API
    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        # Increase timeouts for large uploads
        proxy_connect_timeout 600s;
        proxy_send_timeout 600s;
        proxy_read_timeout 600s;
    }
    
    # Health check endpoint
    location /health {
        access_log off;
        return 200 "OK\n";
        add_header Content-Type text/plain;
    }
}
EOF

# Enable the site
ln -sf /etc/nginx/sites-available/monstermunchers-api /etc/nginx/sites-enabled/

# Remove default site
rm -f /etc/nginx/sites-enabled/default

# Test configuration
nginx -t

# Restart Nginx
systemctl restart nginx
```

---

### **Step 4: Install SSL Certificate (Let's Encrypt)**

```bash
# Install Certbot
apt-get install -y certbot python3-certbot-nginx

# Get SSL certificate
certbot --nginx -d api.monstermunchers.xyz --non-interactive --agree-tos --email your-email@example.com

# Certbot will automatically update Nginx config for HTTPS
```

**Certbot will:**
- Get SSL certificate
- Update Nginx config
- Add auto-renewal cron job

**Test SSL:**
```bash
curl https://api.monstermunchers.xyz/health
```

**Expected:** `OK`

---

### **Step 5: Update API CORS Configuration**

Update `.env` to include new domain:

```bash
# On VPS
ssh root@91.98.78.170

# Edit .env
nano /root/filemoon-uploader/.env

# Update ALLOWED_ORIGINS line:
ALLOWED_ORIGINS=http://localhost:3000,https://monstermunchers.com,http://91.98.78.170:3001,https://api.monstermunchers.xyz,https://monstermunchers.xyz

# Save and exit (Ctrl+X, Y, Enter)

# Restart API
cd /root/filemoon-uploader && pm2 restart filemoon-uploader
```

---

### **Step 6: Test API from Production**

**Test in browser console (on your production site):**

```javascript
// Test public API
fetch('https://api.monstermunchers.xyz/api/public/movies')
  .then(r => r.json())
  .then(d => console.log('Movies:', d.length))
  .catch(e => console.error('Error:', e));

// Test video endpoint
fetch('https://api.monstermunchers.xyz/api/public/video/550')
  .then(r => r.json())
  .then(d => console.log('Video:', d))
  .catch(e => console.error('Error:', e));
```

**Expected:** No CORS errors, data returned! ✅

---

## 🔧 **Nginx Configuration Explained**

### **CORS Headers:**
```nginx
add_header 'Access-Control-Allow-Origin' '*' always;
```
- Allows requests from **any domain** (public API)
- `always` ensures headers sent even on errors

### **Allowed Methods:**
```nginx
add_header 'Access-Control-Allow-Methods' 'GET, POST, PUT, DELETE, OPTIONS' always;
```
- Specifies which HTTP methods are allowed

### **Allowed Headers:**
```nginx
add_header 'Access-Control-Allow-Headers' 'Origin, Content-Type, Accept, Authorization, X-API-Key' always;
```
- Allows custom headers (like `X-API-Key` for protected endpoints)

### **Preflight Handling:**
```nginx
if ($request_method = 'OPTIONS') {
    return 204;
}
```
- Handles CORS preflight requests (browser checks before actual request)

---

## 📊 **Updated API Endpoints**

### **Before (CORS issues):**
```
http://91.98.78.170:3001/api/public/movies
❌ CORS error from production site
```

### **After (with domain):**
```
https://api.monstermunchers.xyz/api/public/movies
✅ Works from any site
✅ SSL encrypted
✅ Professional endpoint
```

---

## 🌐 **Available Endpoints**

### **Public API (No auth required):**
```
GET  https://api.monstermunchers.xyz/api/public/movies
GET  https://api.monstermunchers.xyz/api/public/series
GET  https://api.monstermunchers.xyz/api/public/video/:tmdb_id
GET  https://api.monstermunchers.xyz/api/embed/:tmdb_id?type=tv&season=1&episode=5
```

### **Protected Endpoints (Require X-API-Key header):**
```
GET  https://api.monstermunchers.xyz/api/stats
GET  https://api.monstermunchers.xyz/api/videos
POST https://api.monstermunchers.xyz/api/videos
```

---

## 🔐 **Using Protected Endpoints**

### **From Production Site:**

```javascript
// Add API key to headers
fetch('https://api.monstermunchers.xyz/api/stats', {
  headers: {
    'X-API-Key': 'monstermunchers_secret_2025'
  }
})
  .then(r => r.json())
  .then(d => console.log('Stats:', d));
```

---

## 🐛 **Troubleshooting**

### **DNS not resolving:**
```bash
# Check DNS propagation
nslookup api.monstermunchers.xyz

# Wait 5-30 minutes and try again
```

### **CORS still failing:**
```bash
# Check Nginx is running
systemctl status nginx

# Check Nginx logs
tail -f /var/log/nginx/error.log

# Restart Nginx
systemctl restart nginx
```

### **SSL certificate failed:**
```bash
# Make sure DNS is working first
ping api.monstermunchers.xyz

# Try certbot again
certbot --nginx -d api.monstermunchers.xyz --force-renew
```

### **API not responding:**
```bash
# Check PM2 is running
pm2 status

# Check API is listening
curl http://localhost:3001/api/stats -H "X-API-Key: monstermunchers_secret_2025"

# Restart API
pm2 restart filemoon-uploader
```

---

## 📋 **Complete Setup Checklist**

- [ ] Add DNS A record: `api.monstermunchers.xyz → 91.98.78.170`
- [ ] Wait for DNS propagation (verify with `nslookup`)
- [ ] Install Nginx: `apt-get install nginx`
- [ ] Create Nginx config: `/etc/nginx/sites-available/monstermunchers-api`
- [ ] Enable site: `ln -s` to `sites-enabled`
- [ ] Test config: `nginx -t`
- [ ] Restart Nginx: `systemctl restart nginx`
- [ ] Install Certbot: `apt-get install certbot python3-certbot-nginx`
- [ ] Get SSL cert: `certbot --nginx -d api.monstermunchers.xyz`
- [ ] Update ALLOWED_ORIGINS in `.env`
- [ ] Restart API: `pm2 restart filemoon-uploader`
- [ ] Test from production: `fetch('https://api.monstermunchers.xyz/api/public/movies')`

---

## ✅ **Expected Results**

### **Before:**
```javascript
fetch('http://91.98.78.170:3001/api/public/movies')
// ❌ CORS Error: No 'Access-Control-Allow-Origin' header
```

### **After:**
```javascript
fetch('https://api.monstermunchers.xyz/api/public/movies')
// ✅ Success! Returns array of movies
// ✅ HTTPS encrypted
// ✅ Professional domain
// ✅ Works from any site
```

---

## 🎉 **Benefits**

1. ✅ **No CORS errors** - works from any site
2. ✅ **SSL encryption** - secure HTTPS
3. ✅ **Professional URL** - api.monstermunchers.xyz
4. ✅ **Better caching** - Nginx can cache responses
5. ✅ **Load balancing ready** - can add more API servers later
6. ✅ **Rate limiting** - Nginx can add additional rate limits
7. ✅ **Monitoring** - Nginx logs all requests

---

**Last Updated:** October 14, 2025 03:00 UTC  
**Domain:** monstermunchers.xyz  
**API:** https://api.monstermunchers.xyz




