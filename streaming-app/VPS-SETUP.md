# 🖥️ Hetzner VPS Setup Guide

## Prerequisites
- Hetzner VPS running Ubuntu 20.04+ or Debian 11+
- Root access or sudo privileges
- Domain name (optional but recommended)

## Quick Setup

### 1. Connect to Your VPS
```bash
ssh root@your-server-ip
# or
ssh your-username@your-server-ip
```

### 2. Upload Your App
```bash
# From your local machine
scp -r streaming-app root@your-server-ip:/root/
```

### 3. Run Deployment Script
```bash
# On your VPS
cd /root/streaming-app
chmod +x deploy-vps.sh
./deploy-vps.sh
```

## Manual Setup (Alternative)

### 1. Install Dependencies
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18.x
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PM2
sudo npm install -g pm2

# Install Nginx
sudo apt install nginx -y
```

### 2. Deploy App
```bash
# Create app directory
sudo mkdir -p /var/www/monster-munchers
sudo chown -R $USER:$USER /var/www/monster-munchers

# Copy build files
cp -r build/* /var/www/monster-munchers/

# Start with PM2
cd /var/www/monster-munchers
pm2 start "npx serve -s . -l 3000" --name "monster-munchers"
pm2 save
pm2 startup
```

### 3. Configure Nginx
```bash
# Create Nginx config
sudo nano /etc/nginx/sites-available/monster-munchers
```

Add this configuration:
```nginx
server {
    listen 80;
    server_name your-domain.com;  # Replace with your domain or IP
    
    root /var/www/monster-munchers;
    index index.html;
    
    # Handle React Router
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Proxy to Node.js app
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:
```bash
sudo ln -sf /etc/nginx/sites-available/monster-munchers /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

## SSL Certificate (Optional but Recommended)

### Using Certbot
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

## Monitoring & Management

### PM2 Commands
```bash
# View status
pm2 status

# View logs
pm2 logs monster-munchers

# Restart app
pm2 restart monster-munchers

# Stop app
pm2 stop monster-munchers

# Monitor
pm2 monit
```

### Nginx Commands
```bash
# Test configuration
sudo nginx -t

# Reload configuration
sudo systemctl reload nginx

# Restart Nginx
sudo systemctl restart nginx

# View logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

## Security Hardening

### 1. Firewall Setup
```bash
# Install UFW
sudo apt install ufw -y

# Allow SSH, HTTP, HTTPS
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443

# Enable firewall
sudo ufw enable
```

### 2. Fail2Ban (Optional)
```bash
# Install Fail2Ban
sudo apt install fail2ban -y

# Configure
sudo nano /etc/fail2ban/jail.local
```

## Performance Optimization

### 1. Nginx Caching
The configuration includes gzip compression and static asset caching.

### 2. PM2 Clustering (Optional)
For high traffic, you can run multiple instances:
```bash
pm2 start ecosystem.config.js --instances max
```

## Troubleshooting

### Common Issues
1. **Port 3000 not accessible**: Check if PM2 is running
2. **Nginx 502 error**: Check if the Node.js app is running
3. **SSL issues**: Ensure domain points to your server IP

### Logs
```bash
# PM2 logs
pm2 logs monster-munchers

# Nginx logs
sudo tail -f /var/log/nginx/error.log

# System logs
sudo journalctl -u nginx
```

## Backup Strategy

### 1. App Files
```bash
# Backup app
tar -czf monster-munchers-backup-$(date +%Y%m%d).tar.gz /var/www/monster-munchers/
```

### 2. Nginx Config
```bash
# Backup Nginx config
sudo cp /etc/nginx/sites-available/monster-munchers /root/nginx-backup.conf
```

## Updates

### 1. Update App
```bash
# Upload new build
scp -r build/* root@your-server-ip:/var/www/monster-munchers/

# Restart PM2
pm2 restart monster-munchers
```

### 2. Update System
```bash
sudo apt update && sudo apt upgrade -y
```

## Your App URLs
- **HTTP**: http://your-server-ip
- **HTTPS**: https://your-domain.com (after SSL setup)
- **Local**: http://localhost:63390 (for testing)

## Next Steps
1. Run the deployment script
2. Test your app
3. Set up SSL certificate
4. Configure your domain DNS
5. Monitor performance with PM2



















































