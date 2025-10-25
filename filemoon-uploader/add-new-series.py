#!/usr/bin/env python3
"""
Add a new series using the autonomous system
"""

import requests
import json
import sys

def add_series():
    # Popular series options
    series_options = [
        {"name": "The Walking Dead", "tmdb_id": 1402, "seasons": 11},
        {"name": "Stranger Things", "tmdb_id": 66732, "seasons": 4},
        {"name": "The Office", "tmdb_id": 2316, "seasons": 9},
        {"name": "Friends", "tmdb_id": 1668, "seasons": 10},
        {"name": "Breaking Bad", "tmdb_id": 1396, "seasons": 5},
        {"name": "Better Call Saul", "tmdb_id": 60059, "seasons": 6},
        {"name": "The Mandalorian", "tmdb_id": 82856, "seasons": 3},
        {"name": "House of the Dragon", "tmdb_id": 94997, "seasons": 1},
        {"name": "The Last of Us", "tmdb_id": 100088, "seasons": 1},
        {"name": "Wednesday", "tmdb_id": 195946, "seasons": 1},
    ]
    
    print("Available Series:")
    for i, series in enumerate(series_options, 1):
        print(f"  {i}. {series['name']} (TMDB: {series['tmdb_id']}) - {series['seasons']} seasons")
    
    try:
        choice = int(input("\nEnter series number (1-10): ")) - 1
        if choice < 0 or choice >= len(series_options):
            print("Invalid choice")
            return
        
        selected_series = series_options[choice]
        print(f"\nSelected: {selected_series['name']}")
        
        # Add each season as a season pack
        api_url = "http://localhost:3001/api/videos"
        added_count = 0
        
        for season in range(1, selected_series['seasons'] + 1):
            season_pack_data = {
                "title": f"{selected_series['name']} S{season:02d} Season Pack",
                "tmdb_id": selected_series['tmdb_id'],
                "type": "season_pack",
                "season": season,
                "priority": 5,
                "status": "queued"
            }
            
            try:
                response = requests.post(api_url, json=season_pack_data, timeout=10)
                if response.status_code == 200:
                    result = response.json()
                    print(f"  ✅ Added Season {season} (ID: {result.get('id', 'Unknown')})")
                    added_count += 1
                else:
                    print(f"  ❌ Failed to add Season {season}: {response.status_code}")
            except Exception as e:
                print(f"  ❌ Error adding Season {season}: {e}")
        
        print(f"\n✅ Successfully added {added_count} season packs for {selected_series['name']}")
        
    except (ValueError, KeyboardInterrupt):
        print("\nOperation cancelled")

if __name__ == "__main__":
    add_series()


