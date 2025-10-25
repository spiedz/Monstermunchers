#!/bin/bash

###############################################
# MonsterMunchers Server Resource Check
# Analyzes CPU, RAM, Disk, and Network usage
###############################################

echo "🖥️  MONSTERMUNCHERS SERVER RESOURCE CHECK"
echo "========================================"
echo ""

# * System Information
echo "📊 SYSTEM INFORMATION:"
echo "-------------------"
echo "Hostname: $(hostname)"
echo "OS: $(lsb_release -d 2>/dev/null | cut -f2 || cat /etc/os-release | grep PRETTY_NAME | cut -d'"' -f2)"
echo "Kernel: $(uname -r)"
echo "Uptime: $(uptime -p 2>/dev/null || uptime | awk '{print $3,$4}')"
echo ""

# * CPU Usage
echo "🔥 CPU USAGE:"
echo "-------------"
echo "CPU Model: $(lscpu | grep 'Model name' | cut -d':' -f2 | xargs)"
echo "CPU Cores: $(nproc) cores"
echo "Current Load Average: $(uptime | awk -F'load average:' '{print $2}')"
echo ""
echo "Top 5 CPU-consuming processes:"
ps aux --sort=-%cpu | head -6 | awk 'NR==1 {print "  " $0} NR>1 {printf "  %-10s %5s%%  %s\n", $1, $3, $11}'
echo ""

# * Memory Usage
echo "💾 MEMORY USAGE:"
echo "----------------"
free -h | awk 'NR==1 {print "  " $0} NR==2 {printf "  Total: %s | Used: %s | Free: %s | Available: %s\n", $2, $3, $4, $7}'
echo ""
TOTAL_MEM=$(free -m | awk 'NR==2 {print $2}')
USED_MEM=$(free -m | awk 'NR==2 {print $3}')
MEM_PERCENT=$((USED_MEM * 100 / TOTAL_MEM))
echo "  Memory Usage: ${MEM_PERCENT}%"
echo ""
echo "Top 5 Memory-consuming processes:"
ps aux --sort=-%mem | head -6 | awk 'NR==1 {print "  " $0} NR>1 {printf "  %-10s %5s%%  %s\n", $1, $4, $11}'
echo ""

# * Disk Usage
echo "💿 DISK USAGE:"
echo "--------------"
df -h | grep -E '^/dev/' | awk '{printf "  %-20s %5s / %5s used (%s)\n", $1, $3, $2, $5}'
echo ""
echo "Root partition:"
df -h / | tail -1 | awk '{printf "  Used: %s / %s (%s) | Available: %s\n", $3, $2, $5, $4}'
echo ""

# * Network Usage (if available)
echo "🌐 NETWORK STATISTICS:"
echo "----------------------"
if command -v vnstat &> /dev/null; then
    echo "Daily traffic (today):"
    vnstat -d | tail -n 5
else
    echo "  vnstat not installed. Showing interface stats:"
    ip -s link | grep -E '^[0-9]+:|RX:|TX:' | head -9
fi
echo ""

# * Active Network Connections
echo "🔗 ACTIVE CONNECTIONS:"
echo "----------------------"
NGINX_CONN=$(ss -ant | grep -E ':80|:443' | grep ESTAB | wc -l)
echo "  Active HTTP/HTTPS connections: ${NGINX_CONN}"
echo ""

# * Nginx Status (if running)
echo "🌍 NGINX STATUS:"
echo "----------------"
if systemctl is-active --quiet nginx; then
    echo "  Status: ✅ RUNNING"
    echo "  Uptime: $(systemctl show nginx --property=ActiveEnterTimestamp | cut -d'=' -f2)"
    echo "  Memory: $(ps aux | grep nginx | grep -v grep | awk '{sum+=$6} END {printf "%.1f MB\n", sum/1024}')"
    
    # Check error log for recent issues
    ERROR_COUNT=$(tail -100 /var/log/nginx/error.log 2>/dev/null | grep -c 'error' || echo "0")
    echo "  Recent errors (last 100 lines): ${ERROR_COUNT}"
else
    echo "  Status: ❌ NOT RUNNING"
fi
echo ""

# * PHP Status (if running)
echo "🐘 PHP-FPM STATUS:"
echo "------------------"
if systemctl is-active --quiet php*-fpm 2>/dev/null || systemctl is-active --quiet php-fpm 2>/dev/null; then
    echo "  Status: ✅ RUNNING"
    PHP_MEM=$(ps aux | grep php-fpm | grep -v grep | awk '{sum+=$6} END {printf "%.1f MB\n", sum/1024}')
    echo "  Memory: ${PHP_MEM}"
else
    echo "  Status: ❌ NOT RUNNING or NOT INSTALLED"
fi
echo ""

# * Node.js Processes (if any)
echo "📦 NODE.JS PROCESSES:"
echo "---------------------"
NODE_COUNT=$(ps aux | grep node | grep -v grep | wc -l)
if [ $NODE_COUNT -gt 0 ]; then
    echo "  Active Node processes: ${NODE_COUNT}"
    ps aux | grep node | grep -v grep | awk '{printf "  %-10s %5s%% CPU  %5s%% MEM  %s\n", $1, $3, $4, $11}' | head -5
else
    echo "  No active Node.js processes"
fi
echo ""

# * Recommendation Engine
echo "💡 RECOMMENDATIONS:"
echo "-------------------"

# Check CPU
LOAD_AVG=$(uptime | awk -F'load average:' '{print $2}' | awk -F',' '{print $1}' | xargs)
CORES=$(nproc)
if (( $(echo "$LOAD_AVG > $CORES" | bc -l 2>/dev/null || echo 0) )); then
    echo "  ⚠️  HIGH CPU LOAD: Load average ($LOAD_AVG) exceeds CPU cores ($CORES)"
    echo "      → Consider upgrading CPU or optimizing processes"
else
    echo "  ✅ CPU load is healthy"
fi

# Check Memory
if [ $MEM_PERCENT -gt 85 ]; then
    echo "  ⚠️  HIGH MEMORY USAGE: ${MEM_PERCENT}% used"
    echo "      → Consider upgrading RAM or reducing memory-intensive processes"
elif [ $MEM_PERCENT -gt 70 ]; then
    echo "  ⚡ MODERATE MEMORY USAGE: ${MEM_PERCENT}% used"
    echo "      → Monitor closely, may need upgrade soon"
else
    echo "  ✅ Memory usage is healthy (${MEM_PERCENT}%)"
fi

# Check Disk
DISK_PERCENT=$(df -h / | tail -1 | awk '{print $5}' | sed 's/%//')
if [ $DISK_PERCENT -gt 80 ]; then
    echo "  ⚠️  HIGH DISK USAGE: ${DISK_PERCENT}% used"
    echo "      → Clean up logs or upgrade storage"
elif [ $DISK_PERCENT -gt 60 ]; then
    echo "  ⚡ MODERATE DISK USAGE: ${DISK_PERCENT}% used"
    echo "      → Consider cleanup soon"
else
    echo "  ✅ Disk space is healthy (${DISK_PERCENT}% used)"
fi

echo ""
echo "📈 ESTIMATED CAPACITY:"
echo "----------------------"

# Based on current stats, estimate capacity
if [ -f /var/www/stats/$(date +%Y-%m-%d).json ]; then
    TODAY_REQUESTS=$(jq -r '.totalRequests' /var/www/stats/$(date +%Y-%m-%d).json 2>/dev/null || echo "0")
    TODAY_VISITORS=$(jq -r '.uniqueVisitors' /var/www/stats/$(date +%Y-%m-%d).json 2>/dev/null || echo "0")
    
    echo "  Today's traffic:"
    echo "    Requests: ${TODAY_REQUESTS}"
    echo "    Unique visitors: ${TODAY_VISITORS}"
    echo ""
fi

# Calculate estimated capacity based on current usage
ESTIMATED_CAPACITY=$((TOTAL_MEM * 1000 / USED_MEM))
echo "  Current resource efficiency:"
echo "    Can handle approximately ${ESTIMATED_CAPACITY}% of current load"
echo ""

# Traffic capacity estimate
if [ $MEM_PERCENT -lt 50 ]; then
    echo "  📊 Traffic capacity: Can handle 2-3x current traffic"
elif [ $MEM_PERCENT -lt 70 ]; then
    echo "  📊 Traffic capacity: Can handle 1.5-2x current traffic"
else
    echo "  📊 Traffic capacity: Near capacity, upgrade recommended"
fi

echo ""
echo "========================================"
echo "✅ Resource check complete!"
echo ""
echo "💡 Tip: Run this script regularly to monitor trends"
echo "   Save output: ./check-server-resources.sh > server-report-$(date +%Y-%m-%d).txt"
echo ""













