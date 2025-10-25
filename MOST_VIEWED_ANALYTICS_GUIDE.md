# 🎬 Most Viewed Analytics Guide

Complete guide for analyzing the most viewed movies and series on your streaming website.

## 📊 Available Scripts

### 1. **get-most-viewed-complete.js** (Recommended)
**Full-featured analysis with API integration**

```bash
# Set your API key
export FILEMOON_API_KEY="your-api-key-here"

# Run analysis (requires SSH access to streaming server)
node get-most-viewed-complete.js

# Or analyze local log file
node get-most-viewed-complete.js /path/to/access.log
```

**Features:**
- ✅ Fetches logs from streaming server (46.62.199.210)
- ✅ Integrates with FileMoon API for video metadata
- ✅ Shows video titles, types, ratings, genres
- ✅ Categorizes movies vs TV shows
- ✅ Detailed statistics and breakdowns

### 2. **analyze-streaming-logs.sh** (Quick Analysis)
**Fast log analysis without API calls**

```bash
# Run on streaming server
ssh root@46.62.199.210
./analyze-streaming-logs.sh

# Or copy to server and run
scp analyze-streaming-logs.sh root@46.62.199.210:/root/
ssh root@46.62.199.210 "./analyze-streaming-logs.sh"
```

**Features:**
- ✅ Fast analysis of Nginx access logs
- ✅ Shows video IDs and view counts
- ✅ No API dependencies
- ✅ Works offline

### 3. **get-most-viewed-streaming.js** (Advanced)
**Modular script with error handling**

```bash
node get-most-viewed-streaming.js
```

## 🔧 Setup Requirements

### API Key Configuration
```bash
# Get your API key from FileMoon server
ssh root@91.98.78.170 "grep API_KEY /root/filemoon-uploader/.env"

# Set environment variable
export FILEMOON_API_KEY="your-actual-api-key"
```

### SSH Access Setup
```bash
# Ensure SSH access to streaming server
ssh-keygen -t rsa -b 4096 -C "your-email@example.com"
ssh-copy-id root@46.62.199.210
```

### Log File Locations
- **Primary:** `/var/log/nginx/access.log`
- **Backup:** `/var/log/nginx/access.log.1`
- **Custom:** Specify path as script argument

## 📈 What You'll Get

### Top Most Viewed Content
- Video ID and total view count
- Unique viewers (per IP per day)
- Last access timestamp
- Video metadata (title, type, year, quality, rating)
- Episode information for TV shows

### Summary Statistics
- Total video views across all content
- Total unique viewers
- Average views per video
- Movies vs TV shows breakdown

### Example Output
```
🏆 TOP 25 MOST VIEWED VIDEOS (Past Week):
==========================================

1. Video ID: 123
   Total Views: 1,247
   Unique Viewers: 89
   Unique IPs: 45
   Last Access: 2025-01-15 14:30:22
   Title: The Batman
   Type: movie
   Status: completed
   Year: 2022
   Quality: 1080p
   IMDB Rating: ⭐ 7.8
   Genres: Crime, Drama, Mystery

2. Video ID: 456
   Total Views: 892
   Unique Viewers: 67
   Unique IPs: 34
   Last Access: 2025-01-15 12:15:45
   Title: Stranger Things
   Type: tv
   Status: completed
   Episode: S02E01
   Year: 2017
   Quality: 1080p
   IMDB Rating: ⭐ 8.7
   Genres: Drama, Fantasy, Horror
```

## 🔍 Troubleshooting

### Common Issues

**1. SSH Access Denied**
```bash
# Check SSH connection
ssh root@46.62.199.210 "echo 'Connection successful'"

# If fails, check SSH keys
ssh-copy-id root@46.62.199.210
```

**2. API Key Invalid**
```bash
# Test API connection
curl -H "X-API-Key: YOUR_API_KEY" http://91.98.78.170:3001/api/stats
```

**3. No Log Data Found**
```bash
# Check log file locations
ssh root@46.62.199.210 "ls -la /var/log/nginx/"

# Check log rotation
ssh root@46.62.199.210 "grep -c 'GET /watch/' /var/log/nginx/access.log"
```

**4. Permission Denied**
```bash
# Make scripts executable
chmod +x analyze-streaming-logs.sh
chmod +x get-most-viewed-complete.js
```

### Log Analysis Tips

**Check Recent Activity:**
```bash
# See last 100 video requests
ssh root@46.62.199.210 "tail -100 /var/log/nginx/access.log | grep -E '(GET /watch/|GET /api/videos/)'"
```

**Verify Log Format:**
```bash
# Check Nginx log format
ssh root@46.62.199.210 "head -5 /var/log/nginx/access.log"
```

**Monitor Real-time:**
```bash
# Watch live video requests
ssh root@46.62.199.210 "tail -f /var/log/nginx/access.log | grep -E '(GET /watch/|GET /api/videos/)'"
```

## 📊 Understanding the Data

### View Counting Logic
- **Total Views:** All successful HTTP requests (2xx-3xx status codes)
- **Unique Viewers:** Different IP addresses per video per day
- **Access Paths:** URLs used to access videos (/watch/, /api/videos/, /player/)

### Data Sources
- **Nginx Access Logs:** HTTP requests to your streaming website
- **FileMoon API:** Video metadata (titles, types, ratings, etc.)
- **Time Range:** Past 7 days from current date

### Accuracy Notes
- Views are based on HTTP requests, not actual video plays
- Some requests may be bots or crawlers
- Unique viewers are per IP, so shared networks count as one viewer
- Log rotation may affect historical data availability

## 🚀 Advanced Usage

### Custom Time Ranges
Modify the date calculation in the scripts:
```javascript
// Change from 7 days to 30 days
const oneMonthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
```

### Export Results
```bash
# Save results to file
node get-most-viewed-complete.js > most-viewed-report.txt

# Generate CSV format
node get-most-viewed-complete.js | grep "Video ID:" > video-ids.csv
```

### Integration with Analytics
```javascript
// Add to your existing analytics dashboard
const results = await analyzeMostViewed();
// Process and store in your database
```

## 📞 Support

For issues or questions:
- Check FileMoon API health: `http://91.98.78.170:3001/health`
- Verify streaming server logs: `ssh root@46.62.199.210 "tail /var/log/nginx/access.log"`
- Test API connectivity: `curl -H "X-API-Key: YOUR_KEY" http://91.98.78.170:3001/api/stats`

---

**Happy Analyzing! 📊🎬**




