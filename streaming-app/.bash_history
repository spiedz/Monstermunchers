/root/monster-munchers/
+x fix-deployment.sh
chown -R www-data:www-data /var/www/monster-munchers/
chmod -R 755 /var/www/monster-munchers/
systemctl reload nginx
passwd
cd /root/monster-munchers/
chmod +x deploy-vps.sh
./deploy-vps.sh
# Complete the Nginx configuration file creation
sudo tee /etc/nginx/sites-available/monster-munchers << 'EOF'
server {
    listen 80;
    server_name monstermunchers.club;
    
    root /var/www/monster-munchers;
    index index.html;
    
    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
    
    # Handle React Router
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

# Enable the site
sudo ln -sf /etc/nginx/sites-available/monster-munchers /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
# Test configuration
sudo nginx -t
# Reload Nginx
sudo systemctl reload nginx
# Create app directory
sudo mkdir -p /var/www/monster-munchers
sudo chown -R $USER:$USER /var/www/monster-munchers
sudo certbot install --cert-name monstermunchers.club
sudo systemctl status nginx
sudo certbot certificates
curl -I https://monstermunchers.club
sudo systemctl reload nginx
curl -I https://monstermunchers.club
sudo tail -f /var/log/nginx/access.log
sudo systemctl reload nginx
ls -la /var/www/monster-munchers/
# Fix permissions for the entire directory
sudo chown -R www-data:www-data /var/www/monster-munchers/
sudo chmod -R 755 /var/www/monster-munchers/
# Specifically fix the static files
sudo chmod -R 644 /var/www/monster-munchers/static/
sudo chmod -R 755 /var/www/monster-munchers/static/
# Check what user Nginx is running as
ps aux | grep nginx
# Make sure the directory is owned by the correct user
sudo chown -R www-data:www-data /var/www/monster-munchers/
# Test if files are accessible
curl -I https://monstermunchers.club/static/css/main.83f4e36c.css
curl -I https://monstermunchers.club/static/js/main.732c6b9b.js
sudo chown -R www-data:www-data /var/www/monster-munchers/
sudo chmod -R 755 /var/www/monster-munchers/
sudo chmod -R 644 /var/www/monster-munchers/static/
# Reload Nginx
sudo systemctl reload nginx
# Check the static directory permissions
ls -la /var/www/monster-munchers/static/
# Check the specific files
ls -la /var/www/monster-munchers/static/css/
ls -la /var/www/monster-munchers/static/js/
# Fix the static directory specifically
sudo chown -R www-data:www-data /var/www/monster-munchers/static/
sudo chmod -R 755 /var/www/monster-munchers/static/
sudo find /var/www/monster-munchers/static/ -type f -exec chmod 644 {} \;
# Check for any Nginx errors
sudo tail -f /var/log/nginx/error.log
chmod +x /tmp/deploy-vps.sh 
chmod +x /tmp/setup-domain.sh 
/tmp/deploy-vps.sh 
/tmp/setup-domain.sh 
[200~# Create the Nginx configuration file
sudo tee /etc/nginx/sites-available/monster-munchers << 'EOF'
server {
    listen 80;
    server_name monstermunchers.club;
    
    root /var/www/monster-munchers;
    index index.html;
    
    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
    
    # Handle React Router
    location / {
        try_files $uri $uri/ /index.html;
    }
    
    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF~
# Enable the site
sudo ln -sf /etc/nginx/sites-available/monster-munchers /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
sudo mkdir -p /var/www/monster-munchers
sudo chown -R $USER:$USER /var/www/monster-munchers

# You'll need to upload your build files from your local machine
# Run this on your LOCAL machine (in a new terminal):
scp -r build/* root@46.62.199.210:/var/www/monster-munchers/
sudo certbot install --cert-name monstermunchers.club








a2enmod http2
apt install apache2
a2enmod http2
a2enmod deflate
a2enmod headers
a2enmod expires
systemctl restart apache2
a2enmod http2 deflate headers expires rewrite
systemctl restart apache2
curl -I --http2 https://monstermunchers.club | head -n 1
apache2 -v
apache2ctl -M | grep http2
tail -f /var/log/apache2/error.log
systemctl status apache2.service
apachectl configtest
ssh root@46.62.199.210 "apache2 -v"
systemctl restart apache2
tail -20 /var/log/apache2/error.log
a2dismod http2
systemctl restart apache2
tail -50 /var/log/apache2/error.log
journalctl -xeu apache2.service | tail -30
netstat -tlnp | grep :80
netstat -tlnp | grep :443
apache2ctl -t
ls -la /etc/apache2/sites-enabled/
nginx -v 2>&1
cp /etc/nginx/sites-enabled/default /etc/nginx/sites-enabled/default.backup
sed -i 's/listen 443 ssl;/listen 443 ssl http2;/g' /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx
rm /etc/nginx/sites-enabled/default.backup
mv /etc/nginx/sites-enabled/default.backup /root/nginx-default.backup
nginx -t
systemctl reload nginx
curl -I --http2 https://monstermunster.club | head -n 1
curl -I --http2 https://monstermunchers.club | head -n 1
