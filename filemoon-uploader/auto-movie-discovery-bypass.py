#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Auto Movie Discovery Tool - Torrent Search Bypass Version
Temporarily bypasses torrent search to allow movie discovery to continue working.
Movies are added with 'pending_search' status and can be processed later when torrent search is fixed.
"""

import requests
import json
import time
import os
import sys
from datetime import datetime

# Set UTF-8 encoding for Windows
if sys.platform == 'win32':
    import codecs
    sys.stdout = codecs.getwriter('utf-8')(sys.stdout.detach())
    sys.stderr = codecs.getwriter('utf-8')(sys.stderr.detach())

# Configuration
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
    'total_added': 0,
    'bypass_torrent_search': True  # New config option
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
    """Get list of TMDB IDs already in database via API"""
    url = f'{API_URL}/api/videos?limit=2000'  # Get all movies
    headers = {
        'X-API-Key': API_KEY
    }

    try:
        # Get all videos, not just first 50
        response = requests.get(url, headers=headers, timeout=15)
        response.raise_for_status()
        videos = response.json()

        # Filter for movies with TMDB IDs
        existing_ids = set()
        for video in videos:
            if video.get('type') == 'movie' and video.get('tmdb_id'):
                existing_ids.add(video['tmdb_id'])

        return existing_ids
    except Exception as e:
        print(f'Error fetching existing videos from API: {e}')
        return set()

def discover_movies(page=1, min_vote_average=7.0, min_vote_count=1000, min_year=None, max_year=None, prefer_classic_movies=False):
    """Discover popular movies from TMDB with year filtering"""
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

    # Add year filters if specified
    if min_year:
        params['primary_release_date.gte'] = f'{min_year}-01-01'
    if max_year:
        params['primary_release_date.lte'] = f'{max_year}-12-31'

    # For classic movies, sort by vote_average instead of popularity
    if prefer_classic_movies:
        params['sort_by'] = 'vote_average.desc'

    try:
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()
        return data.get('results', [])
    except Exception as e:
        print(f'Error fetching from TMDB: {e}')
        return []

def add_movie_to_queue(title, tmdb_id, year=None, priority=5, bypass_torrent_search=True):
    """Add a movie to the queue via API with torrent search bypass"""
    url = f'{API_URL}/api/videos'
    headers = {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY
    }

    # Format title with year for better torrent matching (especially for older movies)
    formatted_title = title
    if year and year not in title:
        formatted_title = f"{title} ({year})"

    payload = {
        'title': formatted_title,
        'tmdb_id': tmdb_id,
        'type': 'movie',
        'priority': priority,
        'year': year
    }

    # Add bypass flag to tell the server to skip torrent search for now
    if bypass_torrent_search:
        payload['status'] = 'pending_search'
        payload['notes'] = 'Added via auto discovery - torrent search bypassed'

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
    """Main discovery function with torrent search bypass"""
    config = load_config()

    # Check if enabled
    if not config.get('enabled', False):
        print('[PAUSED] Auto-discovery is disabled. Enable it from queue.html to start.')
        return

    print('Auto Movie Discovery Tool (Enhanced with Year Support)')
    print('=' * 50)
    print(f"Settings:")
    print(f"   • Movies per run: {config['movies_per_run']}")
    print(f"   • Min vote average: {config['min_vote_average']}")
    print(f"   • Min vote count: {config['min_vote_count']}")
    print(f"   • Priority: {config['priority']}")
    print(f"   • Torrent search bypass: {'ENABLED' if config.get('bypass_torrent_search', True) else 'DISABLED'}")
    print(f"   • Include year in title: {'YES' if config.get('include_year_in_title', True) else 'NO'}")
    print(f"   • Prefer classic movies: {'YES' if config.get('prefer_classic_movies', False) else 'NO'}")

    # Show year range if configured
    if config.get('min_year'):
        print(f"   • Year range: {config['min_year']} - {config.get('max_year', 'present')}")
    elif config.get('max_year'):
        print(f"   • Max year: {config['max_year']}")

    print('=' * 50)

    # Get existing movies
    print('[DATABASE] Checking existing database...')
    existing_ids = get_existing_tmdb_ids()
    print(f'   Found {len(existing_ids)} movies already in database')

    # Discover new movies
    print(f"\n[DISCOVERY] Discovering popular movies from TMDB...")

    movies_to_add = []
    page = 1
    max_pages = config.get('max_pages', 50)  # Search up to configured pages for comprehensive library building

    while len(movies_to_add) < config['movies_per_run'] and page <= max_pages:
        print(f'   Scanning page {page}...')
        discovered = discover_movies(
            page=page,
            min_vote_average=config['min_vote_average'],
            min_vote_count=config['min_vote_count'],
            min_year=config.get('min_year'),
            max_year=config.get('max_year'),
            prefer_classic_movies=config.get('prefer_classic_movies', False)
        )

        for movie in discovered:
            tmdb_id = movie['id']

            # Skip if already in database
            if tmdb_id in existing_ids:
                continue

            # Extract year from release_date
            release_date = movie.get('release_date', '')
            year = release_date[:4] if release_date and len(release_date) >= 4 else None

            movies_to_add.append({
                'title': movie['title'],
                'tmdb_id': tmdb_id,
                'year': year,
                'vote_average': movie.get('vote_average', 0),
                'vote_count': movie.get('vote_count', 0),
                'release_date': release_date or 'Unknown'
            })

            if len(movies_to_add) >= config['movies_per_run']:
                break

        page += 1
        time.sleep(0.5)  # Rate limiting

    if not movies_to_add:
        print('\n[SUCCESS] All popular movies are already in the database!')
        return

    print(f"\n[QUEUE] Found {len(movies_to_add)} new movies to add:")
    print('=' * 50)

    # Add movies to queue
    added_count = 0
    failed_count = 0

    for idx, movie in enumerate(movies_to_add, 1):
        # Show formatted title with year
      formatted_title = movie['title']
      if config.get('include_year_in_title', True) and movie.get('year'):
          formatted_title = f"{movie['title']} ({movie['year']})"

      print(f"\n[{idx}/{len(movies_to_add)}] {formatted_title}")
      print(f"   Rating: {movie['vote_average']}/10 ({movie['vote_count']:,} votes)")
      print(f"   TMDB ID: {movie['tmdb_id']}")
      print(f"   Year: {movie.get('year', 'N/A')}")

      success, message = add_movie_to_queue(
          title=movie['title'],
          tmdb_id=movie['tmdb_id'],
          year=movie.get('year'),
          priority=config['priority'],
          bypass_torrent_search=config.get('bypass_torrent_search', True)
      )

      if success:
          if config.get('bypass_torrent_search', True):
              print(f'   [SUCCESS] Added to queue (torrent search bypassed)!')
          else:
              print(f'   [SUCCESS] Added to queue!')
          added_count += 1
      else:
          print(f'   [FAILED] {message}')
          failed_count += 1

      time.sleep(0.5)  # Rate limiting

    # Update config
    config['last_run'] = datetime.now().isoformat()
    config['total_added'] = config.get('total_added', 0) + added_count
    save_config(config)

    print('\n' + '=' * 50)
    print('[SUMMARY]')
    print(f'   Successfully added: {added_count}')
    print(f'   Failed: {failed_count}')
    print(f'   Total movies added (all time): {config["total_added"]}')
    if config.get('bypass_torrent_search', True):
        print(f'   NOTE: Torrent search was bypassed. Movies will need manual processing later.')
    print('=' * 50)
    print(f"[COMPLETE] Discovery run complete! Last run: {config['last_run']}")

if __name__ == '__main__':
    try:
        run_discovery()
    except KeyboardInterrupt:
        print('\n\n[INTERRUPTED] Discovery interrupted by user')
        sys.exit(0)
    except Exception as e:
        print(f'\n[FATAL ERROR] {e}')
        import traceback
        traceback.print_exc()
        sys.exit(1)