#!/usr/bin/env python3
"""
Auto TV Series Discovery Tool
Automatically discovers popular TV series from TMDB and adds season packs to the queue.
"""

import requests
import json
import time
import os
import sys
from datetime import datetime

# Configuration
TMDB_API_KEY = '87c9faf23ab25ddb9721b7f23f0c2579'
TMDB_BASE_URL = 'https://api.themoviedb.org/3'
API_URL = 'http://91.98.78.170:3001'
API_KEY = 'monstermunchers_secret_2025'
CONFIG_FILE = os.path.join(os.path.dirname(__file__), 'auto-series-discovery-config.json')

# Default config
DEFAULT_CONFIG = {
    'enabled': True,
    'series_per_run': 20,
    'min_vote_average': 6.0,
    'min_vote_count': 100,
    'min_popularity': 10.0,
    'max_seasons_per_series': 10,
    'min_seasons_per_series': 1,
    'priority': 5,
    'last_run': None,
    'total_added': 0,
    'max_pages': 50,
    'excluded_genres': ['Documentary', 'News', 'Talk', 'Reality'],
    'discovery_sources': ['popular', 'top_rated', 'trending', 'on_the_air']
}

def load_config():
    """Load configuration from file"""
    if os.path.exists(CONFIG_FILE):
        with open(CONFIG_FILE, 'r') as f:
            config = json.load(f)
            return {**DEFAULT_CONFIG, **config}
    return DEFAULT_CONFIG.copy()

def save_config(config):
    """Save configuration to file"""
    with open(CONFIG_FILE, 'w') as f:
        json.dump(config, f, indent=2)

def get_existing_series():
    """Get list of series already in database"""
    try:
        response = requests.get(
            f'{API_URL}/api/videos',
            params={'type': 'season_pack', 'limit': 10000},
            headers={'X-API-Key': API_KEY},
            timeout=15
        )

        if response.status_code == 200:
            videos = response.json()
            # Extract unique TMDB IDs
            existing_ids = set(v['tmdb_id'] for v in videos if v.get('tmdb_id'))
            # Also track which specific season packs exist (tmdb_id, season_number)
            existing_season_packs = set()
            for v in videos:
                if v.get('tmdb_id') and v.get('season'):
                    existing_season_packs.add((v['tmdb_id'], v['season']))
            return existing_ids, existing_season_packs
        return set(), set()
    except Exception as e:
        print(f'❌ Error fetching existing series: {e}')
        return set(), set()

def discover_series(source='popular', page=1, config=None):
    """Discover TV series from TMDB"""

    # Map source to TMDB endpoint
    endpoint_map = {
        'popular': 'tv/popular',
        'top_rated': 'tv/top_rated',
        'trending': 'trending/tv/week',
        'on_the_air': 'tv/on_the_air',
        'airing_today': 'tv/airing_today'
    }

    endpoint = endpoint_map.get(source, 'tv/popular')
    url = f'{TMDB_BASE_URL}/{endpoint}'

    params = {
        'api_key': TMDB_API_KEY,
        'page': page,
        'language': 'en-US'
    }

    try:
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        data = response.json()
        return data.get('results', [])
    except Exception as e:
        print(f'❌ Error fetching from TMDB ({source}): {e}')
        return []

def get_series_details(tmdb_id):
    """Get detailed information about a series"""
    url = f'{TMDB_BASE_URL}/tv/{tmdb_id}'
    params = {
        'api_key': TMDB_API_KEY,
        'language': 'en-US'
    }

    try:
        response = requests.get(url, params=params, timeout=10)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        print(f'❌ Error fetching series details: {e}')
        return None

def is_series_suitable(series, config):
    """Check if a series meets quality criteria"""

    # Check vote average
    if series.get('vote_average', 0) < config['min_vote_average']:
        return False, f"Rating too low ({series.get('vote_average', 0)})"

    # Check vote count
    if series.get('vote_count', 0) < config['min_vote_count']:
        return False, f"Not enough votes ({series.get('vote_count', 0)})"

    # Check popularity
    if series.get('popularity', 0) < config['min_popularity']:
        return False, f"Popularity too low ({series.get('popularity', 0)})"

    # Get full details for season info
    details = get_series_details(series['id'])
    if not details:
        return False, "Could not fetch details"

    num_seasons = details.get('number_of_seasons', 0)

    # Check season count
    if num_seasons < config['min_seasons_per_series']:
        return False, f"Too few seasons ({num_seasons})"

    if num_seasons > config['max_seasons_per_series']:
        return False, f"Too many seasons ({num_seasons})"

    # Check genres
    genres = [g['name'] for g in details.get('genres', [])]
    if any(ex_genre in genres for ex_genre in config['excluded_genres']):
        return False, f"Excluded genre: {genres}"

    # Check status
    status = details.get('status', '').lower()
    if status in ['planned', 'pilot', 'canceled']:
        return False, f"Status: {status}"

    return True, details

def add_season_pack(series_name, tmdb_id, season_number, episode_count, priority=5):
    """Add a season pack to the queue"""
    url = f'{API_URL}/api/videos'
    headers = {
        'Content-Type': 'application/json',
        'X-API-Key': API_KEY
    }

    payload = {
        'title': f'{series_name} Season {season_number}',
        'tmdb_id': tmdb_id,
        'type': 'season_pack',
        'season': season_number,
        'priority': priority,
        'episode_count': episode_count
    }

    try:
        response = requests.post(url, json=payload, headers=headers, timeout=15)

        if response.status_code in [200, 201]:
            return True, 'Added successfully'
        elif response.status_code == 409:
            return False, 'Already exists'
        else:
            result = response.json()
            return False, result.get('error', f'HTTP {response.status_code}')
    except Exception as e:
        return False, str(e)

def process_series(series, config, existing_series, existing_season_packs):
    """Process a single series and add all seasons"""
    suitable, result = is_series_suitable(series, config)

    if not suitable:
        return 0, result

    # result is now the series details
    details = result

    # Check if already in database
    if details['id'] in existing_series:
        return 0, 'Already in database'

    series_name = details['name']
    tmdb_id = details['id']
    seasons = details.get('seasons', [])

    seasons_added = 0

    # Add each season as a season pack
    for season in seasons:
        season_number = season.get('season_number', 0)
        episode_count = season.get('episode_count', 0)

        # Skip season 0 (specials)
        if season_number == 0:
            continue

        # Skip seasons with no episodes
        if episode_count == 0:
            continue

        # Check if this specific season pack already exists
        if (tmdb_id, season_number) in existing_season_packs:
            print(f'   ⏭️  Skipping: {series_name} Season {season_number} (already in database)')
            continue

        print(f'   📦 Adding: {series_name} Season {season_number} ({episode_count} episodes)')

        success, message = add_season_pack(
            series_name,
            tmdb_id,
            season_number,
            episode_count,
            config['priority']
        )

        if success:
            print(f'      ✅ Added')
            seasons_added += 1
        else:
            print(f'      ❌ {message}')

        time.sleep(0.2)  # Small delay between seasons

    return seasons_added, f'{seasons_added} seasons added'

def run_discovery():
    """Main discovery function"""
    config = load_config()

    if not config.get('enabled', False):
        print('⏸️  Auto-discovery is disabled. Enable it in config to start.')
        return

    print('📺 Auto TV Series Discovery Tool')
    print('━' * 60)
    print(f'📊 Settings:')
    print(f'   • Series per run: {config["series_per_run"]}')
    print(f'   • Min vote average: {config["min_vote_average"]}')
    print(f'   • Min vote count: {config["min_vote_count"]}')
    print(f'   • Min popularity: {config["min_popularity"]}')
    print(f'   • Season range: {config["min_seasons_per_series"]}-{config["max_seasons_per_series"]}')
    print(f'   • Sources: {", ".join(config["discovery_sources"])}')
    print('━' * 60)

    # Get existing series
    print('\n📂 Checking existing database...')
    existing_series, existing_season_packs = get_existing_series()
    print(f'   Found {len(existing_series)} series ({len(existing_season_packs)} season packs) already in database')

    # Discover new series
    print(f'\n🔍 Discovering TV series from TMDB...')

    discovered_series = []

    for source in config['discovery_sources']:
        print(f'\n   📡 Source: {source}')

        for page in range(1, min(config['max_pages'] + 1, 11)):  # Max 10 pages per source
            if len(discovered_series) >= config['series_per_run']:
                break

            print(f'      Scanning page {page}...')
            series_list = discover_series(source, page, config)

            for series in series_list:
                if series['id'] not in existing_series:
                    discovered_series.append(series)

                if len(discovered_series) >= config['series_per_run']:
                    break

            time.sleep(0.5)  # Rate limiting

        if len(discovered_series) >= config['series_per_run']:
            break

    # Remove duplicates
    unique_series = {}
    for series in discovered_series:
        unique_series[series['id']] = series

    print(f'\n📋 Found {len(unique_series)} unique series to process')

    if len(unique_series) == 0:
        print('\n✅ All popular series are already in the database!')
        return

    print('\n━' * 60)
    print('🎬 Processing series...')
    print('━' * 60)

    total_seasons_added = 0
    total_series_added = 0

    for idx, (tmdb_id, series) in enumerate(unique_series.items(), 1):
        print(f'\n[{idx}/{len(unique_series)}] {series["name"]} ({series.get("first_air_date", "Unknown")[:4]})')
        print(f'   ⭐ Rating: {series.get("vote_average", 0)}/10 ({series.get("vote_count", 0):,} votes)')
        print(f'   🔥 Popularity: {series.get("popularity", 0):.1f}')
        print(f'   🆔 TMDB ID: {tmdb_id}')

        seasons_added, message = process_series(series, config, existing_series, existing_season_packs)

        if seasons_added > 0:
            total_seasons_added += seasons_added
            total_series_added += 1
            existing_series.add(tmdb_id)  # Add to cache to avoid duplicates
        else:
            print(f'   ⏭️  Skipped: {message}')

        time.sleep(0.5)  # Rate limiting

    # Update config
    config['last_run'] = datetime.now().isoformat()
    config['total_added'] = config.get('total_added', 0) + total_seasons_added
    save_config(config)

    print('\n━' * 60)
    print('📊 Summary:')
    print(f'   ✅ Series added: {total_series_added}')
    print(f'   ✅ Season packs added: {total_seasons_added}')
    print(f'   📈 Total all time: {config["total_added"]} season packs')
    print('━' * 60)
    print(f'✅ Discovery run complete! Last run: {config["last_run"][:19]}')

if __name__ == '__main__':
    try:
        run_discovery()
    except KeyboardInterrupt:
        print('\n\n⚠️  Interrupted by user')
        sys.exit(0)
    except Exception as e:
        print(f'\n\n❌ Fatal error: {e}')
        import traceback
        traceback.print_exc()
        sys.exit(1)
