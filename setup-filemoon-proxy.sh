#!/bin/bash
# Setup FileMoon API proxy on streaming server
# Run this on: root@46.62.199.210

echo "🔧 Setting up FileMoon API proxy..."

# Find nginx config file
NGINX_CONF="/etc/nginx/sites-available/monstermunchers"
if [ ! -f "$NGINX_CONF" ]; then
    NGINX_CONF="/etc/nginx/sites-available/default"
fi

echo "📝 Nginx config: $NGINX_CONF"

# Backup existing config
cp "$NGINX_CONF" "$NGINX_CONF.backup.$(date +%Y%m%d_%H%M%S)"
echo "✅ Backup created"

# Add proxy configuration (before the last closing brace of server block)
cat >> "$NGINX_CONF" << 'EOF'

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
}
EOF

# Test nginx configuration
echo "🧪 Testing nginx configuration..."
nginx -t

if [ $? -eq 0 ]; then
    echo "✅ Nginx configuration is valid"
    echo "🔄 Reloading nginx..."
    systemctl reload nginx
    echo "✅ Nginx reloaded successfully!"
    echo ""
    echo "🎉 FileMoon API proxy is now set up!"
    echo "   Access: https://monstermunchers.club/filemoon-api/movies"
    echo ""
    echo "📋 Next steps:"
    echo "   1. Rebuild your streaming app: cd streaming-app && npm run build"
    echo "   2. Deploy the new build"
    echo "   3. Test on production site"
else
    echo "❌ Nginx configuration test failed!"
    echo "   Restoring backup..."
    cp "$NGINX_CONF.backup.$(date +%Y%m%d_%H%M%S)" "$NGINX_CONF"
    echo "   Please check the configuration manually"
    exit 1
fi


