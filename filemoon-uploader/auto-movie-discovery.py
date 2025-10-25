#!/usr/bin/env python3
"""
Auto Movie Discovery Tool
Automatically adds 10 popular movies from TMDB that aren't in the database yet.
Can be toggled on/off from the queue.html interface.
"""

import sqlite3
import requests
import json
import time
import os
import sys
from datetime import datetime

# Configuration
DB_PATH = os.path.join(os.path.dirname(__file__), 'server/database/videos.db')
TMDB_API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579'  # From queue.html
TMDB_BASE_URL = 'https://api.themoviedb.org/3'
API_URL = 'http://91.98.78.170:3001'
API_KEY = 'monstermunchers_secret_2025'
CONFIG_FILE = os.path.join(os.path.dirname(__file__), 'auto-discovery-config.json')

# Default config
DEFAULT_CONFIG = {
    'enabled': False,
    'movies_per_run': 10,
    'min_vote_average': 7.0,
    'min_vote_count': 1000,
    'priority': 5,
    'last_run': None,
    'total_added': 0
}

def load_config():
    """Load configuration from file"""
    if os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE, 'r') as f:
            config = json.load(f)
            # Merge with defaults for any missing keys
            return {**DEFAULT_CONFIG, **config}
    return DEFAULT_CONFIG.copy()

def save_config(config):
    """Save configuration to file"""
    with open(CONFIG_FILE, 'w') as f:
        json.dump(config, f, indent=2)

def get_existing_tmdb_ids():
    """Get list of TMDB IDs already in database"""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    cursor.execute("""
        SELECT DISTINCT tmdb_id
        FROM videos
        WHERE tmdb_id IS NOT NULL AND type = 'movie'
    """)

    existing_ids = set(row[0] for row in cursor.fetchall())
    conn.close()

    return existing_ids

def discover_movies(page=1, min_vote_average=7.0, min_vote_count=1000):
    """Discover popular movies from TMDB"""
    url = f'{TMDB_BASE_URL}/discover/movie'
    params = {
        'api_key': TMDB_API_KEY,
        'sort_by': 'popularity.desc',
        'page': page,
        'vote_average.gte': min_vote_average,
        'vote_count.gte': min_vote_count,
        'include_adult': False,
        'with_original_language': 'en'  # English movies only
    }

    try:
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()
        return data.get('results', [])
    except Exception as e:
        print(f'❌ Error fetching from TMDB: {e}')
        return []

def add_movie_to_queue(title, tmdb_id, priority=5):
    """Add a movie to the queue via API"""
    url = f'{API_URL}/api/videos'
    headers = {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY
    }
    payload = {
        'title': title,
        'tmdb_id': tmdb_id,
        'type': 'movie',
        'priority': priority
    }

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=15)

        if response.status_code in [200, 201]:
            return True, 'Added successfully'
        elif response.status_code == 409:
            return False, 'Already exists'
        else:
            result = response.json()
            return False, result.get('error', f'HTTP {response.status_code}: {result.get("error", "Unknown error")}')
    except Exception as e:
        return False, str(e)

def run_discovery():
    """Main discovery function"""
    config = load_config()

    # Check if enabled
    if not config.get('enabled', False):
        print('⏸️  Auto-discovery is disabled. Enable it from queue.html to start.')
        return

    print('🎬 Auto Movie Discovery Tool')
    print('━' * 50)
    print(f"📊 Settings:")
    print(f"   • Movies per run: {config['movies_per_run']}")
    print(f"   • Min vote average: {config['min_vote_average']}")
    print(f"   • Min vote count: {config['min_vote_count']}")
    print(f"   • Priority: {config['priority']}")
    print('━' * 50)

    # Get existing movies
    print('📂 Checking existing database...')
    existing_ids = get_existing_tmdb_ids()
    print(f'   Found {len(existing_ids)} movies already in database')

    # Discover new movies
    print(f"\n🔍 Discovering popular movies from TMDB...")

    movies_to_add = []
    page = 1
    max_pages = 5  # Search up to 5 pages

    while len(movies_to_add) < config['movies_per_run'] and page <= max_pages:
        print(f'   Scanning page {page}...')
        discovered = discover_movies(
            page=page,
            min_vote_average=config['min_vote_average'],
            min_vote_count=config['min_vote_count']
        )

        for movie in discovered:
            tmdb_id = movie['id']

            # Skip if already in database
            if tmdb_id in existing_ids:
                continue

            movies_to_add.append({
                'title': movie['title'],
                'tmdb_id': tmdb_id,
                'vote_average': movie.get('vote_average', 0),
                'vote_count': movie.get('vote_count', 0),
                'release_date': movie.get('release_date', 'Unknown')
            })

            if len(movies_to_add) >= config['movies_per_run']:
                break

        page += 1
        time.sleep(0.5)  # Rate limiting

    if not movies_to_add:
        print('\n✅ All popular movies are already in the database!')
        return

    print(f"\n📋 Found {len(movies_to_add)} new movies to add:")
    print('━' * 50)

    # Add movies to queue
    added_count = 0
    failed_count = 0

    for idx, movie in enumerate(movies_to_add, 1):
        print(f"\n[{idx}/{len(movies_to_add)}] {movie['title']} ({movie['release_date'][:4] if movie['release_date'] != 'Unknown' else 'N/A'})")
        print(f"   ⭐ Rating: {movie['vote_average']}/10 ({movie['vote_count']:,} votes)")
        print(f"   🆔 TMDB ID: {movie['tmdb_id']}")

        success, message = add_movie_to_queue(
            title=movie['title'],
            tmdb_id=movie['tmdb_id'],
            priority=config['priority']
        )

        if success:
            print(f'   ✅ Added to queue!')
            added_count += 1
        else:
            print(f'   ❌ Failed: {message}')
            failed_count += 1

        time.sleep(0.5)  # Rate limiting

    # Update config
    config['last_run'] = datetime.now().isoformat()
    config['total_added'] = config.get('total_added', 0) + added_count
    save_config(config)

    print('\n' + '━' * 50)
    print('📊 Summary:')
    print(f'   ✅ Successfully added: {added_count}')
    print(f'   ❌ Failed: {failed_count}')
    print(f'   📈 Total movies added (all time): {config["total_added"]}')
    print('━' * 50)
    print(f"✅ Discovery run complete! Last run: {config['last_run']}")

if __name__ == '__main__':
    try:
        run_discovery()
    except KeyboardInterrupt:
        print('\n\n⚠️  Discovery interrupted by user')
        sys.exit(0)
    except Exception as e:
        print(f'\n❌ Fatal error: {e}')
        import traceback
        traceback.print_exc()
        sys.exit(1)
