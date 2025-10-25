#!/bin/bash
# Fix nginx proxy for FileMoon API on streaming server

echo "🔧 Fixing nginx proxy configuration..."

cd /etc/nginx/sites-available

# Backup
cp default default.backup.final

# Check if proxy already exists
if grep -q "filemoon-api" default; then
    echo "⚠️  Proxy config already exists, removing old ones..."
    # Remove all filemoon-api blocks
    sed -i '/filemoon-api/,/}/d' default
fi

# Find the HTTPS server block (listen 443) and add proxy before its closing }
# Find the HTTP server block (listen 80) and add proxy before its closing }

# Create the proxy block
PROXY_BLOCK='
	location /filemoon-api/ {
		rewrite ^/filemoon-api/(.*)$ /$1 break;
		proxy_pass http://91.98.78.170:3001/api/public;
		proxy_http_version 1.1;
		proxy_set_header Host $host;
		proxy_set_header X-Real-IP $remote_addr;
		proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
		add_header Access-Control-Allow-Origin "*" always;
		proxy_connect_timeout 60s;
		proxy_read_timeout 60s;
	}'

# Add to both server blocks
awk -v proxy="$PROXY_BLOCK" '
/^}$/ && in_server {
    print proxy
    print $0
    in_server=0
    next
}
/^server \{/ {
    in_server=1
}
{print}
' default > default.new

mv default.new default

echo "✅ Proxy configuration updated"

# Test
nginx -t

if [ $? -eq 0 ]; then
    echo "✅ Configuration valid"
    systemctl reload nginx
    echo "✅ Nginx reloaded"
    
    echo ""
    echo "🧪 Testing proxy..."
    sleep 1
    curl -s http://localhost/filemoon-api/movies | head -c 100
    echo ""
    echo "✅ Done!"
else
    echo "❌ Configuration invalid, restoring backup..."
    mv default.backup.final default
    systemctl reload nginx
fi


