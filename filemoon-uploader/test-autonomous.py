#!/usr/bin/env python3
"""
Test script for the Autonomous Series Discovery System
"""

import os
import sys
import json
import sqlite3

# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from autonomous_series_discovery import AutonomousSeriesDiscovery

def test_database_connection():
    """Test database connection"""
    print("🔍 Testing database connection...")
    try:
        conn = sqlite3.connect("./server/database/videos.db")
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM videos WHERE type = 'tv'")
        count = cursor.fetchone()[0]
        conn.close()
        print(f"✅ Database connected - {count} TV shows found")
        return True
    except Exception as e:
        print(f"❌ Database connection failed: {e}")
        return False

def test_tmdb_api():
    """Test TMDB API connection"""
    print("🔍 Testing TMDB API...")
    try:
        from autonomous_series_discovery import AutonomousSeriesDiscovery
        discovery = AutonomousSeriesDiscovery()
        
        # Test with a simple request
        series_list = discovery.get_trending_series("popular_tv", 1)
        if series_list:
            print(f"✅ TMDB API working - found {len(series_list)} popular shows")
            print(f"   Example: {series_list[0]['name']} (ID: {series_list[0]['id']})")
            return True
        else:
            print("❌ TMDB API returned no results")
            return False
    except Exception as e:
        print(f"❌ TMDB API test failed: {e}")
        return False

def test_series_suitability():
    """Test series suitability checking"""
    print("🔍 Testing series suitability...")
    try:
        discovery = AutonomousSeriesDiscovery()
        
        # Test with a known good series
        test_series = {
            'id': 1399,  # Game of Thrones
            'name': 'Game of Thrones',
            'number_of_seasons': 8,
            'status': 'ended',
            'popularity': 100.0,
            'vote_average': 8.3,
            'vote_count': 10000,
            'first_air_date': '2011-04-17',
            'genres': ['Drama', 'Fantasy']
        }
        
        is_suitable = discovery.is_series_suitable(test_series)
        print(f"✅ Series suitability test: {is_suitable}")
        return True
    except Exception as e:
        print(f"❌ Series suitability test failed: {e}")
        return False

def test_discovery():
    """Test discovery process"""
    print("🔍 Testing discovery process...")
    try:
        discovery = AutonomousSeriesDiscovery()
        
        # Run discovery for just one category
        original_categories = discovery.discovery_categories
        discovery.discovery_categories = ["popular_tv"]  # Just test one
        
        discovered = discovery.discover_new_series()
        print(f"✅ Discovery test: Found {len(discovered)} suitable series")
        
        if discovered:
            print("   Top 3 discovered series:")
            for i, series in enumerate(discovered[:3]):
                print(f"   {i+1}. {series['name']} (ID: {series['id']})")
        
        # Restore original categories
        discovery.discovery_categories = original_categories
        return True
    except Exception as e:
        print(f"❌ Discovery test failed: {e}")
        return False

def test_api_connection():
    """Test API connection to Node.js server"""
    print("🔍 Testing API connection...")
    try:
        import requests
        response = requests.get("http://localhost:3001/api/queue", timeout=10)
        if response.status_code == 200:
            print("✅ API connection working")
            return True
        else:
            print(f"❌ API returned status {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ API connection failed: {e}")
        return False

def main():
    """Run all tests"""
    print("🚀 Starting Autonomous Series Discovery System Tests\n")
    
    tests = [
        ("Database Connection", test_database_connection),
        ("TMDB API", test_tmdb_api),
        ("Series Suitability", test_series_suitability),
        ("Discovery Process", test_discovery),
        ("API Connection", test_api_connection)
    ]
    
    passed = 0
    total = len(tests)
    
    for test_name, test_func in tests:
        print(f"\n{'='*50}")
        print(f"Running: {test_name}")
        print('='*50)
        
        if test_func():
            passed += 1
        else:
            print(f"❌ {test_name} failed")
    
    print(f"\n{'='*50}")
    print(f"Test Results: {passed}/{total} tests passed")
    print('='*50)
    
    if passed == total:
        print("🎉 All tests passed! The autonomous system is ready to use.")
        print("\nTo start the system:")
        print("  python3 manage-autonomous.py start")
        print("\nTo run once:")
        print("  python3 manage-autonomous.py run-once")
    else:
        print("❌ Some tests failed. Please fix the issues before using the system.")
        return 1
    
    return 0

if __name__ == "__main__":
    sys.exit(main())
