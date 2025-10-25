#!/bin/bash
# * Extensive Server Disk Cleanup Script
# * Cleans up disk space and removes torrents from server

set -e

echo "🧹 Starting Extensive Server Cleanup..."
echo "Server: $(hostname)"
echo "Date: $(date)"
echo ""

# * Check current disk usage
echo "📊 Current Disk Usage:"
df -h
echo ""

# * Function to safely remove files/directories
remove_safely() {
    local path="$1"
    local description="$2"
    
    if [ -e "$path" ]; then
        size=$(du -sh "$path" 2>/dev/null | cut -f1 || echo "0")
        echo "🗑️  Found: $description - $size"
        
        if rm -rf "$path" 2>/dev/null; then
            echo "   ✅ Removed: $path"
        else
            echo "   ❌ Failed to remove: $path"
        fi
    fi
}

echo "🔍 Step 1: Finding and removing torrents..."

# * Find and remove torrent files
echo "🔍 Searching for .torrent files..."
find / -name "*.torrent" -type f 2>/dev/null | while read -r torrent; do
    remove_safely "$torrent" "Torrent file: $(basename "$torrent")"
done

# * Find torrent download directories
echo "🔍 Searching for common torrent directories..."
torrent_dirs=(
    "/root/Downloads"
    "/home/*/Downloads"
    "/opt/torrents"
    "/var/torrents"
    "/tmp/torrents"
    "/media/torrents"
)

for dir_pattern in "${torrent_dirs[@]}"; do
    for dir in $dir_pattern; do
        if [ -d "$dir" ]; then
            remove_safely "$dir" "Torrent directory: $dir"
        fi
    done
done

echo ""
echo "🗑️  Step 2: Cleaning temporary files..."

# * Clean temp directories
temp_dirs=(
    "/tmp"
    "/var/tmp"
    "/root/.cache"
    "/home/*/.cache"
    "/var/cache"
    "/var/log"
)

for temp_pattern in "${temp_dirs[@]}"; do
    for temp_dir in $temp_pattern; do
        if [ -d "$temp_dir" ]; then
            echo "🧹 Cleaning: $temp_dir"
            find "$temp_dir" -type f -atime +7 -delete 2>/dev/null || true
            find "$temp_dir" -type d -empty -delete 2>/dev/null || true
        fi
    done
done

echo ""
echo "📦 Step 3: Cleaning node_modules..."

# * Find and remove node_modules
echo "🔍 Searching for node_modules directories..."
find / -name "node_modules" -type d 2>/dev/null | while read -r nm_dir; do
    remove_safely "$nm_dir" "node_modules: $nm_dir"
done

echo ""
echo "🗂️  Step 4: Cleaning log files..."

# * Clean old log files
echo "🧹 Cleaning old log files..."
find /var/log -name "*.log" -type f -mtime +30 -delete 2>/dev/null || true
find /var/log -name "*.log.*" -type f -delete 2>/dev/null || true
journalctl --vacuum-time=7d 2>/dev/null || true

echo ""
echo "🎬 Step 5: Finding large media files..."

# * Find large files (potential torrent downloads)
echo "📊 Finding largest files on the system:"
find / -type f -size +1G 2>/dev/null | head -20 | while read -r large_file; do
    size=$(du -sh "$large_file" 2>/dev/null | cut -f1 || echo "unknown")
    echo "   📁 $large_file - $size"
done

echo ""
echo "🧹 Step 6: Cleaning package caches..."

# * Clean package caches
if command -v apt >/dev/null 2>&1; then
    echo "🧹 Cleaning APT cache..."
    apt clean
    apt autoremove -y
elif command -v yum >/dev/null 2>&1; then
    echo "🧹 Cleaning YUM cache..."
    yum clean all
elif command -v dnf >/dev/null 2>&1; then
    echo "🧹 Cleaning DNF cache..."
    dnf clean all
fi

echo ""
echo "🔍 Step 7: Checking for Docker cleanup..."

# * Clean Docker if present
if command -v docker >/dev/null 2>&1; then
    echo "🐳 Cleaning Docker..."
    docker system prune -af 2>/dev/null || true
    docker volume prune -f 2>/dev/null || true
fi

echo ""
echo "🧹 Step 8: Final cleanup..."

# * Clean up empty directories
find / -type d -empty 2>/dev/null | head -100 | xargs rmdir 2>/dev/null || true

# * Clean up old kernels (Ubuntu/Debian)
if [ -f /etc/debian_version ]; then
    echo "🧹 Cleaning old kernels..."
    apt autoremove --purge -y 2>/dev/null || true
fi

echo ""
echo "📊 Final Disk Usage:"
df -h

echo ""
echo "✅ Server cleanup completed!"
echo "Date: $(date)"




