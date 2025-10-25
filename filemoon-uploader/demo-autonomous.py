#!/usr/bin/env python3
"""
Demo script for the Autonomous Series Discovery System
Uses mock data to demonstrate the system without requiring TMDB API key
"""

import os
import sys
import json
import sqlite3
import requests
import time

# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

def demo_autonomous_system():
    """Demo the autonomous system with mock data"""
    print("🤖 Autonomous Series Discovery System Demo")
    print("=" * 50)
    
    # Mock popular series data (simulating TMDB API response)
    mock_series = [
        {
            'id': 1399,
            'name': 'Game of Thrones',
            'original_name': 'Game of Thrones',
            'overview': 'Seven noble families fight for control of the mythical land of Westeros.',
            'first_air_date': '2011-04-17',
            'vote_average': 8.3,
            'vote_count': 10000,
            'popularity': 100.0,
            'poster_path': '/u3bZgnGQ9T01sWNhyveQz0wH0Hl.jpg',
            'backdrop_path': '/2OMB0ynKlyIenMJWI2Dy9IWT4c.jpg',
            'genre_ids': [18, 10759, 10765],
            'number_of_seasons': 8,
            'status': 'ended',
            'genres': ['Drama', 'Action', 'Fantasy']
        },
        {
            'id': 1396,
            'name': 'Breaking Bad',
            'original_name': 'Breaking Bad',
            'overview': 'A high school chemistry teacher diagnosed with inoperable lung cancer.',
            'first_air_date': '2008-01-20',
            'vote_average': 8.9,
            'vote_count': 8000,
            'popularity': 95.0,
            'poster_path': '/ggFHVNu6YYI5L9pCfOacMizPG6T.jpg',
            'backdrop_path': '/tsRy63Mu5cu8etL1X7ZLyf7UP1M.jpg',
            'genre_ids': [18, 80],
            'number_of_seasons': 5,
            'status': 'ended',
            'genres': ['Drama', 'Crime']
        },
        {
            'id': 1402,
            'name': 'The Walking Dead',
            'original_name': 'The Walking Dead',
            'overview': 'Sheriff Deputy Rick Grimes wakes up from a coma to learn the world is in ruins.',
            'first_air_date': '2010-10-31',
            'vote_average': 8.1,
            'vote_count': 12000,
            'popularity': 90.0,
            'poster_path': '/rqeYMLryjcawh2JeRpCVUDXYM5b.jpg',
            'backdrop_path': '/wHa6KOJAoNTFLFtp1w1O5BjmMq8.jpg',
            'genre_ids': [18, 27, 10759],
            'number_of_seasons': 11,
            'status': 'ended',
            'genres': ['Drama', 'Horror', 'Action']
        }
    ]
    
    print(f"📊 Found {len(mock_series)} mock series to process")
    
    # Test database connection
    print("\n🔍 Testing database connection...")
    try:
        conn = sqlite3.connect("./server/database/videos.db")
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM videos WHERE type = 'tv'")
        count = cursor.fetchone()[0]
        conn.close()
        print(f"✅ Database connected - {count} TV shows found")
    except Exception as e:
        print(f"❌ Database connection failed: {e}")
        return False
    
    # Test API connection
    print("\n🔍 Testing API connection...")
    try:
        response = requests.get("http://localhost:3001/api/queue", timeout=10)
        if response.status_code == 200:
            print("✅ API connection working")
        else:
            print(f"❌ API returned status {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ API connection failed: {e}")
        return False
    
    # Process mock series
    print("\n🎬 Processing mock series...")
    added_count = 0
    
    for series in mock_series:
        try:
            print(f"\n📺 Processing: {series['name']} (ID: {series['id']})")
            print(f"   Seasons: {series['number_of_seasons']}")
            print(f"   Status: {series['status']}")
            print(f"   Rating: {series['vote_average']}/10")
            
            # Add each season as a season pack
            for season_num in range(1, series['number_of_seasons'] + 1):
                season_pack_data = {
                    'title': f"{series['name']} S{season_num:02d} Season Pack",
                    'tmdb_id': series['id'],
                    'type': 'season_pack',
                    'season': season_num,
                    'episode': None,
                    'priority': 5,
                    'status': 'queued',
                    'episode_count': 10  # Mock episode count
                }
                
                print(f"   📦 Adding: {season_pack_data['title']}")
                
                # Add via API
                response = requests.post(
                    "http://localhost:3001/api/videos",
                    json=season_pack_data,
                    timeout=30
                )
                
                if response.status_code == 200:
                    added_count += 1
                    print(f"   ✅ Added successfully")
                else:
                    print(f"   ❌ Failed to add: {response.status_code}")
                
                # Small delay between seasons
                time.sleep(0.5)
            
            print(f"✅ Completed processing {series['name']}")
            
        except Exception as e:
            print(f"❌ Error processing {series['name']}: {e}")
            continue
    
    print(f"\n🎉 Demo completed!")
    print(f"   📊 Processed: {len(mock_series)} series")
    print(f"   📦 Added: {added_count} season packs")
    print(f"   🎯 Success rate: {(added_count / (len(mock_series) * max(s['number_of_seasons'] for s in mock_series)) * 100):.1f}%")
    
    # Show current queue
    print(f"\n📋 Current queue status:")
    try:
        response = requests.get("http://localhost:3001/api/queue", timeout=10)
        if response.status_code == 200:
            queue_data = response.json()
            print(f"   📊 Total videos in queue: {len(queue_data)}")
            
            # Show recent additions
            recent = [v for v in queue_data if 'Season Pack' in v.get('title', '')][-5:]
            if recent:
                print(f"   🆕 Recent season packs:")
                for video in recent:
                    print(f"      - {video['title']} (Status: {video['status']})")
        else:
            print(f"   ❌ Could not fetch queue status")
    except Exception as e:
        print(f"   ❌ Error fetching queue: {e}")
    
    return True

if __name__ == "__main__":
    demo_autonomous_system()


