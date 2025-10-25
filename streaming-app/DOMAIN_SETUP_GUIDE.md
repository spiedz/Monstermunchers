# 🌐 Domain & SSL Setup Guide for MonsterMunchers

## Prerequisites ✅
- [x] Domain purchased and registered
- [x] Nameservers pointed to Hetzner
- [x] IP address configured in DNS
- [x] Hetzner VPS running

## Step-by-Step Setup

### 1. Build Your React App
```bash
# In your local project directory
npm run build
```

### 2. Upload Files to Server
```bash
# Upload the build folder and scripts to your server
scp -r build/ root@YOUR_SERVER_IP:/tmp/
scp deploy-vps.sh root@YOUR_SERVER_IP:/tmp/
scp setup-domain.sh root@YOUR_SERVER_IP:/tmp/
```

### 3. Deploy on Server
```bash
# SSH into your server
ssh root@YOUR_SERVER_IP

# Make scripts executable
chmod +x /tmp/deploy-vps.sh
chmod +x /tmp/setup-domain.sh

# Run initial deployment
/tmp/deploy-vps.sh
```

### 4. Set Up Domain & SSL
```bash
# Run domain setup script
/tmp/setup-domain.sh
```

## Manual Setup (Alternative)

If you prefer manual setup:

### 1. Update Nginx Configuration
```bash
# Edit Nginx config
sudo nano /etc/nginx/sites-available/monster-munchers

# Replace YOUR_DOMAIN_HERE with your actual domain
server_name yourdomain.com;
```

### 2. Test and Reload Nginx
```bash
# Test configuration
sudo nginx -t

# Reload if test passes
sudo systemctl reload nginx
```

### 3. Get SSL Certificate
```bash
# Install SSL certificate
sudo certbot --nginx -d yourdomain.com

# Follow the prompts:
# - Enter email address
# - Agree to terms
# - Choose redirect option (recommended: redirect HTTP to HTTPS)
```

## Verification Steps

### 1. Check DNS Propagation
```bash
# Check if domain resolves to your server
nslookup yourdomain.com
dig yourdomain.com
```

### 2. Test HTTP Access
```bash
# Test if site loads on HTTP
curl -I http://yourdomain.com
```

### 3. Test HTTPS Access
```bash
# Test SSL certificate
curl -I https://yourdomain.com

# Check SSL details
openssl s_client -connect yourdomain.com:443 -servername yourdomain.com
```

### 4. Browser Test
- Visit `http://yourdomain.com` (should redirect to HTTPS)
- Visit `https://yourdomain.com` (should show your app with SSL lock)

## Troubleshooting

### DNS Issues
```bash
# Check DNS propagation
nslookup yourdomain.com
# Should show your server IP

# If not working, wait 24-48 hours for full propagation
```

### SSL Certificate Issues
```bash
# Check certificate status
sudo certbot certificates

# Renew certificate manually
sudo certbot renew

# Check certificate files
ls -la /etc/letsencrypt/live/yourdomain.com/
```

### Nginx Issues
```bash
# Check Nginx status
sudo systemctl status nginx

# Check Nginx logs
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log

# Test Nginx config
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

### Firewall Issues
```bash
# Check if ports are open
sudo ufw status

# Open required ports if needed
sudo ufw allow 80
sudo ufw allow 443
sudo ufw allow 22
```

## Security Checklist

- [x] SSL certificate installed and working
- [x] HTTP redirects to HTTPS
- [x] Security headers configured
- [x] Firewall configured (ports 22, 80, 443)
- [x] Regular SSL renewal set up
- [x] Nginx logs monitoring

## Monitoring & Maintenance

### Check SSL Expiry
```bash
# Check when SSL expires
sudo certbot certificates
```

### Set Up Auto-Renewal
```bash
# Test auto-renewal
sudo certbot renew --dry-run

# Auto-renewal is usually set up automatically
# Check cron job
sudo crontab -l
```

### Monitor Performance
```bash
# Check PM2 status
pm2 status

# Monitor logs
pm2 logs

# Monitor system resources
pm2 monit
```

## Useful Commands

```bash
# Restart all services
sudo systemctl restart nginx
pm2 restart all

# Check service status
sudo systemctl status nginx
pm2 status

# View logs
sudo tail -f /var/log/nginx/access.log
pm2 logs

# Update your app
cd /var/www/monster-munchers
# Upload new build files
pm2 restart monster-munchers
```

## Support

If you encounter issues:
1. Check the troubleshooting section above
2. Verify DNS propagation at whatsmydns.net
3. Check Hetzner Cloud Console for server status
4. Review Nginx and PM2 logs for errors

Your MonsterMunchers app should now be live at `https://yourdomain.com`! 🎉


