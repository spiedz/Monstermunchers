# 🤖 Autonomous Series Discovery System

An intelligent Python-based system that automatically discovers popular TV series not in your database and queues season packs for download.

## ✨ Features

- **Automatic Discovery**: Continuously finds trending, popular, and top-rated TV series
- **Smart Filtering**: Only selects high-quality, suitable series based on popularity, ratings, and genre
- **Season Pack Queuing**: Automatically adds each season as a season pack to your download queue
- **Database Integration**: Seamlessly integrates with your existing SQLite database
- **Configurable**: Highly customizable settings for discovery criteria and intervals
- **Logging**: Comprehensive logging for monitoring and debugging
- **Service Management**: Easy start/stop/restart via systemd service

## 🚀 Quick Start

### 1. Install Dependencies
```bash
python3 manage-autonomous.py install-deps
```

### 2. Configure TMDB API Key
```bash
export TMDB_API_KEY="your_tmdb_api_key_here"
```

### 3. Test the System
```bash
python3 test-autonomous.py
```

### 4. Run Once (Test)
```bash
python3 manage-autonomous.py run-once
```

### 5. Start Continuous Service
```bash
python3 manage-autonomous.py start
```

## 📋 Configuration

Edit `autonomous-config.json` to customize:

```json
{
  "discovery": {
    "enabled": true,
    "interval_seconds": 3600,    // Check every hour
    "batch_size": 5,             // Process 5 series at a time
    "max_seasons_per_series": 10,
    "min_seasons_per_series": 1
  },
  "quality_filters": {
    "min_popularity": 5.0,       // Minimum TMDB popularity
    "min_vote_average": 6.0,     // Minimum rating
    "min_vote_count": 100,       // Minimum vote count
    "max_age_years": 15,         // Don't add series older than 15 years
    "excluded_genres": ["Documentary", "News", "Talk Show"]
  }
}
```

## 🎛️ Management Commands

```bash
# Start the service
python3 manage-autonomous.py start

# Stop the service
python3 manage-autonomous.py stop

# Restart the service
python3 manage-autonomous.py restart

# Check status
python3 manage-autonomous.py status

# View logs
python3 manage-autonomous.py logs --lines 100

# Run once (test)
python3 manage-autonomous.py run-once

# Update configuration
python3 manage-autonomous.py update-config --key "discovery.interval_seconds" --value 1800

# View current config
python3 manage-autonomous.py config
```

## 🔍 How It Works

### 1. Discovery Sources
The system monitors multiple TMDB categories:
- **Trending TV**: Currently trending series
- **Popular TV**: Most popular series
- **Top Rated TV**: Highest rated series
- **On the Air**: Currently airing series
- **Airing Today**: Series airing today

### 2. Filtering Criteria
Each discovered series is evaluated against:
- **Not in Database**: Series must not already exist
- **Season Count**: Between 1-10 seasons
- **Status**: Must be returning, ended, or in production
- **Popularity**: Minimum popularity score
- **Ratings**: Minimum vote average and count
- **Age**: Not older than 15 years
- **Genre**: Excludes documentaries, news, etc.

### 3. Season Pack Creation
For each suitable series:
- Fetches detailed series information
- Creates season pack entries for each season
- Adds to download queue via API
- Updates internal cache to avoid duplicates

## 📊 Monitoring

### Logs
```bash
# View recent logs
python3 manage-autonomous.py logs

# View systemd logs
sudo journalctl -u autonomous-discovery -f
```

### Database Queries
```sql
-- View queued season packs
SELECT title, tmdb_id, season, status, created_at 
FROM videos 
WHERE type = 'season_pack' 
ORDER BY created_at DESC;

-- View recent discoveries
SELECT title, tmdb_id, season, status 
FROM videos 
WHERE type = 'season_pack' 
AND created_at > datetime('now', '-1 day')
ORDER BY created_at DESC;
```

## ⚙️ Advanced Configuration

### Custom Discovery Sources
Add new TMDB endpoints in `autonomous-series-discovery.py`:

```python
self.discovery_categories = [
    "trending_tv",
    "popular_tv", 
    "top_rated_tv",
    "on_the_air_tv",
    "airing_today_tv",
    "your_custom_category"  # Add here
]
```

### Quality Filters
Customize filtering in the `is_series_suitable()` method:

```python
# Example: Only add series with 8+ seasons
if series.get('number_of_seasons', 0) < 8:
    return False

# Example: Only add series from specific genres
allowed_genres = ['Drama', 'Action', 'Comedy']
if not any(genre in allowed_genres for genre in series.get('genres', [])):
    return False
```

### API Integration
The system integrates with your existing Node.js API:

```python
# Add series via API
response = requests.post(
    f"{API_BASE_URL}/api/videos",
    json=season_pack_data,
    timeout=30
)
```

## 🛠️ Troubleshooting

### Common Issues

1. **TMDB API Key Missing**
   ```bash
   export TMDB_API_KEY="your_key_here"
   ```

2. **Database Connection Failed**
   - Check if SQLite database exists
   - Verify file permissions

3. **API Connection Failed**
   - Ensure Node.js server is running
   - Check API_BASE_URL in config

4. **No Series Discovered**
   - Check TMDB API key validity
   - Adjust quality filters
   - Check network connectivity

### Debug Mode
Run with debug logging:

```python
# In autonomous-series-discovery.py
logging.basicConfig(level=logging.DEBUG)
```

## 📈 Performance

### Resource Usage
- **Memory**: ~50-100MB
- **CPU**: Low (runs every hour)
- **Network**: Minimal (API calls only)

### Optimization
- Adjust `batch_size` for processing speed
- Modify `interval_seconds` for discovery frequency
- Use `--once` mode for testing

## 🔒 Security

- Runs as systemd service with limited privileges
- No external network access beyond TMDB API
- All data stored locally in SQLite database
- Configurable resource limits

## 📝 Logs

Logs are stored in:
- **File**: `autonomous-discovery.log`
- **Systemd**: `journalctl -u autonomous-discovery`
- **Console**: When running manually

## 🎯 Use Cases

- **Content Libraries**: Automatically populate with popular series
- **Streaming Services**: Keep content fresh and trending
- **Media Servers**: Continuous content discovery
- **Research**: Track trending content patterns

## 🤝 Contributing

To extend the system:

1. **Add New Sources**: Implement new discovery methods
2. **Custom Filters**: Add domain-specific filtering logic
3. **Integrations**: Connect to other APIs or services
4. **Monitoring**: Add metrics and alerting

## 📄 License

This system is part of the filemoon-uploader project and follows the same license terms.


