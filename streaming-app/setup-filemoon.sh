#!/bin/bash

# FileMoon Integration Setup Script
# This script configures your .env file for FileMoon integration

echo "🎬 MonsterMunchers FileMoon Integration Setup"
echo "=============================================="
echo ""

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp env.example .env
else
    echo "✅ .env file already exists"
fi

# Set FileMoon API configuration
echo ""
echo "🔧 Configuring FileMoon API..."

# Check if variables already exist in .env
if grep -q "REACT_APP_FILEMOON_API_KEY" .env; then
    echo "⚠️  FileMoon API key already set in .env"
    echo "   Current value will be preserved"
else
    echo "REACT_APP_FILEMOON_API=http://91.98.78.170:3001/api" >> .env
    echo "REACT_APP_FILEMOON_API_KEY=monstermunchers_secret_2025" >> .env
    echo "REACT_APP_PRIORITIZE_SELF_HOSTED=true" >> .env
    echo "REACT_APP_ENABLE_ADMIN_PANEL=true" >> .env
    echo "✅ FileMoon configuration added to .env"
fi

echo ""
echo "📋 Current FileMoon Configuration:"
echo "-----------------------------------"
grep "FILEMOON" .env | grep -v "^#"
echo ""

# Test FileMoon API connection
echo "🔍 Testing FileMoon API connection..."
response=$(curl -s -o /dev/null -w "%{http_code}" http://91.98.78.170:3001/health 2>/dev/null)

if [ "$response" = "200" ]; then
    echo "✅ FileMoon API is online and reachable!"
else
    echo "❌ Cannot reach FileMoon API (HTTP $response)"
    echo "   Make sure the FileMoon uploader is running on 91.98.78.170:3001"
fi

echo ""
echo "🎉 Setup Complete!"
echo ""
echo "Next steps:"
echo "1. npm install (if not done)"
echo "2. npm run build"
echo "3. Deploy to production"
echo ""
echo "📚 Full documentation: FILEMOON_INTEGRATION_GUIDE.md"
echo "📋 Quick reference: FILEMOON_INTEGRATION_SUMMARY.md"




