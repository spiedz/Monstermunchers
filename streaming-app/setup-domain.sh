#!/bin/bash

# MonsterMunchers Domain & SSL Setup Script
# Run this after your domain DNS has propagated

echo "🌐 Setting up domain and SSL certificate..."

# Get domain from user
read -p "Enter your domain (e.g., monstermunchers.com): " DOMAIN

if [ -z "$DOMAIN" ]; then
    echo "❌ Domain is required!"
    exit 1
fi

echo "🔧 Setting up domain: $DOMAIN"

# Update Nginx configuration with actual domain
echo "📝 Updating Nginx configuration..."
sudo sed -i "s/YOUR_DOMAIN_HERE/$DOMAIN/g" /etc/nginx/sites-available/monster-munchers

# Test Nginx configuration
echo "🧪 Testing Nginx configuration..."
sudo nginx -t

if [ $? -eq 0 ]; then
    echo "✅ Nginx configuration is valid"
    # Reload Nginx
    sudo systemctl reload nginx
    echo "🔄 Nginx reloaded"
else
    echo "❌ Nginx configuration error!"
    exit 1
fi

# Wait for DNS propagation
echo "⏳ Waiting for DNS propagation..."
echo "🔍 Testing domain resolution..."
for i in {1..10}; do
    if nslookup $DOMAIN > /dev/null 2>&1; then
        echo "✅ Domain is resolving!"
        break
    else
        echo "⏳ Waiting for DNS... (attempt $i/10)"
        sleep 30
    fi
done

# Get SSL certificate
echo "🔒 Getting SSL certificate..."
sudo certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email admin@$DOMAIN

if [ $? -eq 0 ]; then
    echo "✅ SSL certificate installed successfully!"
    
    # Test SSL
    echo "🧪 Testing SSL configuration..."
    curl -I https://$DOMAIN
    
    echo ""
    echo "🎉 Setup complete!"
    echo "🌐 Your site is now available at: https://$DOMAIN"
    echo "🔒 SSL certificate is active and auto-renewing"
    echo ""
    echo "📊 Useful commands:"
    echo "  - Monitor logs: sudo tail -f /var/log/nginx/access.log"
    echo "  - Check SSL: sudo certbot certificates"
    echo "  - Renew SSL: sudo certbot renew"
    echo "  - Restart Nginx: sudo systemctl restart nginx"
else
    echo "❌ SSL certificate installation failed!"
    echo "🔧 Troubleshooting steps:"
    echo "  1. Check if domain is pointing to your server IP"
    echo "  2. Ensure port 80 and 443 are open in firewall"
    echo "  3. Check Nginx is running: sudo systemctl status nginx"
    echo "  4. Check domain resolution: nslookup $DOMAIN"
fi


