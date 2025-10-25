#!/bin/bash

# Watch Party Server Deployment Script

echo "🚀 Starting Watch Party Server deployment..."

# Create necessary directories
mkdir -p data logs

# Install dependencies
echo "📦 Installing dependencies..."
npm ci --production

# Create data directory if it doesn't exist
mkdir -p data

# Set permissions
chmod +x server.js
chmod 755 data
chmod 755 logs

# Stop existing process if running
echo "🛑 Stopping existing process..."
pm2 delete watchparty-server 2>/dev/null || true

# Start the server
echo "🎬 Starting Watch Party Server..."
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Show status
echo "📊 Server status:"
pm2 status

echo "✅ Watch Party Server deployed successfully!"
echo "🌐 WebSocket server should be running on port 3002"
echo "📊 Health check: http://localhost:3002/api/health"