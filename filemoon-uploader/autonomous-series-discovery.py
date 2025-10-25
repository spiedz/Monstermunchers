#!/usr/bin/env python3
"""
Autonomous Series Discovery System
Continuously finds popular series not in our database and downloads season packs
"""

import os
import sys
import json
import sqlite3
import requests
import time
import random
from datetime import datetime, timedelta
from typing import List, Dict, Optional, Set
import logging

# Configuration
DATABASE_PATH = "./server/database/videos.db"
API_BASE_URL = "http://localhost:3000"  # Your Node.js API
TMDB_API_KEY = os.getenv("TMDB_API_KEY")
TMDB_BASE_URL = "https://api.themoviedb.org/3"

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('autonomous-discovery.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

class AutonomousSeriesDiscovery:
    def __init__(self):
        self.db_path = DATABASE_PATH
        self.existing_series = self.load_existing_series()
        self.discovery_categories = [
            "trending_tv",
            "popular_tv", 
            "top_rated_tv",
            "on_the_air_tv",
            "airing_today_tv"
        ]
        self.quality_preferences = ["1080p", "BluRay", "WEB-DL", "WEBRip"]
        self.min_season_count = 1
        self.max_season_count = 10
        self.discovery_interval = 3600  # 1 hour
        self.batch_size = 5  # Process 5 series at a time
        
    def load_existing_series(self) -> Set[int]:
        """Load all existing series TMDB IDs from database"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            cursor.execute("SELECT DISTINCT tmdb_id FROM videos WHERE type = 'tv' AND tmdb_id IS NOT NULL")
            existing_ids = {row[0] for row in cursor.fetchall()}
            conn.close()
            logger.info(f"Loaded {len(existing_ids)} existing series from database")
            return existing_ids
        except Exception as e:
            logger.error(f"Error loading existing series: {e}")
            return set()
    
    def get_trending_series(self, category: str, page: int = 1) -> List[Dict]:
        """Fetch trending/popular series from TMDB"""
        try:
            url = f"{TMDB_BASE_URL}/tv/{category}"
            params = {
                'api_key': TMDB_API_KEY,
                'page': page,
                'language': 'en-US'
            }
            
            response = requests.get(url, params=params, timeout=30)
            response.raise_for_status()
            data = response.json()
            
            series_list = []
            for show in data.get('results', []):
                series_list.append({
                    'id': show['id'],
                    'name': show['name'],
                    'original_name': show.get('original_name', show['name']),
                    'overview': show.get('overview', ''),
                    'first_air_date': show.get('first_air_date', ''),
                    'vote_average': show.get('vote_average', 0),
                    'vote_count': show.get('vote_count', 0),
                    'popularity': show.get('popularity', 0),
                    'poster_path': show.get('poster_path', ''),
                    'backdrop_path': show.get('backdrop_path', ''),
                    'genre_ids': show.get('genre_ids', [])
                })
            
            logger.info(f"Fetched {len(series_list)} series from {category} (page {page})")
            return series_list
            
        except Exception as e:
            logger.error(f"Error fetching {category}: {e}")
            return []
    
    def get_series_details(self, series_id: int) -> Optional[Dict]:
        """Get detailed information about a series"""
        try:
            url = f"{TMDB_BASE_URL}/tv/{series_id}"
            params = {
                'api_key': TMDB_API_KEY,
                'language': 'en-US',
                'append_to_response': 'seasons'
            }
            
            response = requests.get(url, params=params, timeout=30)
            response.raise_for_status()
            data = response.json()
            
            return {
                'id': data['id'],
                'name': data['name'],
                'original_name': data.get('original_name', data['name']),
                'overview': data.get('overview', ''),
                'first_air_date': data.get('first_air_date', ''),
                'last_air_date': data.get('last_air_date', ''),
                'status': data.get('status', ''),
                'vote_average': data.get('vote_average', 0),
                'vote_count': data.get('vote_count', 0),
                'popularity': data.get('popularity', 0),
                'number_of_seasons': data.get('number_of_seasons', 0),
                'number_of_episodes': data.get('number_of_episodes', 0),
                'seasons': data.get('seasons', []),
                'genres': [genre['name'] for genre in data.get('genres', [])],
                'poster_path': data.get('poster_path', ''),
                'backdrop_path': data.get('backdrop_path', '')
            }
            
        except Exception as e:
            logger.error(f"Error fetching series details for {series_id}: {e}")
            return None
    
    def is_series_suitable(self, series: Dict) -> bool:
        """Check if a series is suitable for downloading"""
        try:
            # Check if series is already in database
            if series['id'] in self.existing_series:
                return False
            
            # Check minimum requirements
            if series.get('number_of_seasons', 0) < self.min_season_count:
                return False
            
            if series.get('number_of_seasons', 0) > self.max_season_count:
                return False
            
            # Check if series is still airing or recently ended
            status = series.get('status', '').lower()
            if status not in ['returning series', 'ended', 'in production']:
                return False
            
            # Check popularity threshold
            popularity = series.get('popularity', 0)
            vote_average = series.get('vote_average', 0)
            vote_count = series.get('vote_count', 0)
            
            # Must have decent popularity and ratings
            if popularity < 5.0 or vote_average < 6.0 or vote_count < 100:
                return False
            
            # Check if series is not too old (within last 15 years)
            first_air_date = series.get('first_air_date', '')
            if first_air_date:
                try:
                    air_year = int(first_air_date.split('-')[0])
                    if air_year < 2009:  # 15 years ago
                        return False
                except:
                    pass
            
            # Check genres (avoid certain types)
            genres = series.get('genres', [])
            excluded_genres = ['Documentary', 'News', 'Talk Show', 'Reality']
            if any(genre in excluded_genres for genre in genres):
                return False
            
            logger.info(f"Series {series['name']} ({series['id']}) passed suitability checks")
            return True
            
        except Exception as e:
            logger.error(f"Error checking series suitability: {e}")
            return False
    
    def add_series_to_queue(self, series: Dict) -> bool:
        """Add a series to the download queue via API"""
        try:
            # Get detailed series information
            series_details = self.get_series_details(series['id'])
            if not series_details:
                return False
            
            # Add each season as a season pack
            seasons_added = 0
            for season in series_details.get('seasons', []):
                season_number = season.get('season_number', 0)
                
                # Skip season 0 (specials) and future seasons
                if season_number <= 0:
                    continue
                
                # Check if season has episodes
                episode_count = season.get('episode_count', 0)
                if episode_count == 0:
                    continue
                
                # Prepare season pack data
                season_pack_data = {
                    'title': f"{series_details['name']} S{season_number:02d} Season Pack",
                    'tmdb_id': series_details['id'],
                    'type': 'season_pack',
                    'season': season_number,
                    'episode': None,
                    'priority': 5,
                    'status': 'queued',
                    'episode_count': episode_count
                }
                
                # Add via API
                response = requests.post(
                    f"{API_BASE_URL}/api/videos",
                    json=season_pack_data,
                    timeout=30
                )
                
                if response.status_code == 200:
                    seasons_added += 1
                    logger.info(f"Added {season_pack_data['title']} to queue")
                else:
                    logger.warning(f"Failed to add {season_pack_data['title']}: {response.status_code}")
            
            if seasons_added > 0:
                logger.info(f"Successfully added {seasons_added} seasons for {series_details['name']}")
                self.existing_series.add(series['id'])  # Update cache
                return True
            
            return False
            
        except Exception as e:
            logger.error(f"Error adding series to queue: {e}")
            return False
    
    def discover_new_series(self) -> List[Dict]:
        """Discover new series from multiple sources"""
        discovered_series = []
        
        for category in self.discovery_categories:
            try:
                logger.info(f"Discovering series from {category}...")
                
                # Fetch multiple pages for better coverage
                for page in range(1, 4):  # First 3 pages
                    series_list = self.get_trending_series(category, page)
                    
                    for series in series_list:
                        if self.is_series_suitable(series):
                            discovered_series.append(series)
                            logger.info(f"Found suitable series: {series['name']} (ID: {series['id']})")
                    
                    # Small delay between pages
                    time.sleep(1)
                
            except Exception as e:
                logger.error(f"Error discovering from {category}: {e}")
                continue
        
        # Remove duplicates
        unique_series = {}
        for series in discovered_series:
            unique_series[series['id']] = series
        
        logger.info(f"Discovered {len(unique_series)} unique suitable series")
        return list(unique_series.values())
    
    def process_discovery_batch(self, series_list: List[Dict]) -> int:
        """Process a batch of discovered series"""
        processed = 0
        
        for series in series_list:
            try:
                logger.info(f"Processing series: {series['name']} (ID: {series['id']})")
                
                if self.add_series_to_queue(series):
                    processed += 1
                    logger.info(f"Successfully queued {series['name']}")
                else:
                    logger.warning(f"Failed to queue {series['name']}")
                
                # Small delay between series
                time.sleep(2)
                
            except Exception as e:
                logger.error(f"Error processing series {series['name']}: {e}")
                continue
        
        return processed
    
    def run_discovery_cycle(self):
        """Run one complete discovery cycle"""
        try:
            logger.info("Starting autonomous series discovery cycle...")
            
            # Discover new series
            discovered_series = self.discover_new_series()
            
            if not discovered_series:
                logger.info("No new suitable series found")
                return
            
            # Process in batches
            total_processed = 0
            for i in range(0, len(discovered_series), self.batch_size):
                batch = discovered_series[i:i + self.batch_size]
                logger.info(f"Processing batch {i//self.batch_size + 1} ({len(batch)} series)")
                
                processed = self.process_discovery_batch(batch)
                total_processed += processed
                
                # Delay between batches
                if i + self.batch_size < len(discovered_series):
                    time.sleep(10)
            
            logger.info(f"Discovery cycle complete: {total_processed} series queued")
            
        except Exception as e:
            logger.error(f"Error in discovery cycle: {e}")
    
    def run_continuous(self):
        """Run the autonomous discovery system continuously"""
        logger.info("Starting autonomous series discovery system...")
        logger.info(f"Discovery interval: {self.discovery_interval} seconds")
        logger.info(f"Batch size: {self.batch_size} series")
        
        while True:
            try:
                self.run_discovery_cycle()
                
                # Wait for next cycle
                logger.info(f"Waiting {self.discovery_interval} seconds until next discovery cycle...")
                time.sleep(self.discovery_interval)
                
            except KeyboardInterrupt:
                logger.info("Autonomous discovery system stopped by user")
                break
            except Exception as e:
                logger.error(f"Error in continuous mode: {e}")
                logger.info("Waiting 5 minutes before retry...")
                time.sleep(300)  # Wait 5 minutes on error

def main():
    """Main entry point"""
    if len(sys.argv) > 1 and sys.argv[1] == '--once':
        # Run once
        discovery = AutonomousSeriesDiscovery()
        discovery.run_discovery_cycle()
    else:
        # Run continuously
        discovery = AutonomousSeriesDiscovery()
        discovery.run_continuous()

if __name__ == "__main__":
    main()


