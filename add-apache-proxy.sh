#!/bin/bash
# Add FileMoon API proxy to Apache on streaming server

echo "🔧 Adding FileMoon API proxy to Apache..."

# Enable required modules
echo "📦 Enabling proxy modules..."
a2enmod proxy
a2enmod proxy_http
a2enmod headers

# Find Apache config file
APACHE_CONF="/etc/apache2/sites-available/000-default.conf"
if [ -f "/etc/apache2/sites-available/monstermunchers.conf" ]; then
    APACHE_CONF="/etc/apache2/sites-available/monstermunchers.conf"
elif [ -f "/etc/apache2/sites-available/default-ssl.conf" ]; then
    APACHE_CONF="/etc/apache2/sites-available/default-ssl.conf"
fi

echo "📝 Apache config: $APACHE_CONF"

# Backup config
cp "$APACHE_CONF" "$APACHE_CONF.backup.$(date +%Y%m%d_%H%M%S)"

# Add proxy configuration
cat >> "$APACHE_CONF" << 'EOF'

    # FileMoon API Proxy (fixes HTTPS mixed content)
    <Location /filemoon-api/>
        ProxyPass http://91.98.78.170:3001/api/public/
        ProxyPassReverse http://91.98.78.170:3001/api/public/
        
        # CORS headers
        Header always set Access-Control-Allow-Origin "*"
        Header always set Access-Control-Allow-Methods "GET, POST, OPTIONS"
        Header always set Access-Control-Allow-Headers "Content-Type"
    </Location>
EOF

echo "✅ Proxy configuration added"

# Test Apache configuration
echo "🧪 Testing Apache configuration..."
apachectl configtest

if [ $? -eq 0 ]; then
    echo "✅ Configuration is valid"
    echo "🔄 Reloading Apache..."
    systemctl reload apache2
    echo "✅ Apache reloaded successfully!"
    echo ""
    echo "🎉 Proxy is now set up!"
    echo "   Test: curl https://monstermunchers.club/filemoon-api/movies"
else
    echo "❌ Configuration test failed!"
    echo "   Restoring backup..."
    mv "$APACHE_CONF.backup.$(date +%Y%m%d_%H%M%S)" "$APACHE_CONF"
    exit 1
fi


