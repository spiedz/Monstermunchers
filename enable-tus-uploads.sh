#!/bin/bash

# 🚀 Enable TUS Uploads for SeekStreaming
# This script configures the FileMoon uploader to use TUS protocol instead of FTP

echo "🚀 Enabling TUS Uploads for SeekStreaming"
echo "=========================================="

# * Add TUS upload method to .env file
echo ""
echo "📝 Adding TUS upload configuration to .env..."

# * Check if SEEKSTREAMING_UPLOAD_METHOD already exists
if grep -q "SEEKSTREAMING_UPLOAD_METHOD" /root/filemoon-uploader/.env; then
    echo "⚠️  SEEKSTREAMING_UPLOAD_METHOD already exists in .env"
    echo "   Current value: $(grep SEEKSTREAMING_UPLOAD_METHOD /root/filemoon-uploader/.env)"
    echo "   Updating to 'tus'..."
    
    # * Update existing value
    sed -i 's/SEEKSTREAMING_UPLOAD_METHOD=.*/SEEKSTREAMING_UPLOAD_METHOD=tus/' /root/filemoon-uploader/.env
else
    echo "   Adding new SEEKSTREAMING_UPLOAD_METHOD=tus"
    echo "" >> /root/filemoon-uploader/.env
    echo "# TUS Upload Configuration" >> /root/filemoon-uploader/.env
    echo "SEEKSTREAMING_UPLOAD_METHOD=tus" >> /root/filemoon-uploader/.env
fi

echo "✅ TUS upload method configured"

# * Show current configuration
echo ""
echo "📊 Current Upload Configuration:"
echo "   Provider: $(grep UPLOAD_PROVIDER /root/filemoon-uploader/.env || echo 'UPLOAD_PROVIDER=seekstreaming')"
echo "   Method: $(grep SEEKSTREAMING_UPLOAD_METHOD /root/filemoon-uploader/.env)"
echo "   Fallback: $(grep FALLBACK_PROVIDER /root/filemoon-uploader/.env)"

# * Restart the uploader to apply changes
echo ""
echo "🔄 Restarting FileMoon uploader to apply TUS configuration..."
pm2 restart filemoon-uploader

echo ""
echo "✅ TUS uploads are now enabled!"
echo ""
echo "💡 Benefits of TUS Protocol:"
echo "   • Better concurrency (no '421 Too many connections' errors)"
echo "   • Resume capability for failed uploads"
echo "   • Chunked uploads for large files"
echo "   • Support for files up to 20GB"
echo ""
echo "🔍 To monitor TUS uploads:"
echo "   pm2 logs filemoon-uploader --lines 50"
echo ""
echo "🔄 To revert to FTP uploads:"
echo "   sed -i 's/SEEKSTREAMING_UPLOAD_METHOD=tus/SEEKSTREAMING_UPLOAD_METHOD=ftp/' /root/filemoon-uploader/.env"
echo "   pm2 restart filemoon-uploader"




