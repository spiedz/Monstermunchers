#!/usr/bin/env python3
"""
Check what series exist in database
"""

import sqlite3

def check_series():
    db_path = "./server/database/videos.db"
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Check for the specific TMDB IDs
    cursor.execute("""
        SELECT id, title, tmdb_id, type, season, episode 
        FROM videos 
        WHERE tmdb_id IN (1399, 1396, 1402) 
        ORDER BY tmdb_id, season, episode
    """)
    results = cursor.fetchall()
    
    print("Videos with TMDB IDs 1399, 1396, 1402:")
    for r in results:
        print(f"  ID: {r[0]}, Title: {r[1]}, TMDB: {r[2]}, Type: {r[3]}, Season: {r[4]}, Episode: {r[5]}")
    
    # Also check for series by name
    cursor.execute("""
        SELECT id, title, tmdb_id, type, season, episode 
        FROM videos 
        WHERE title LIKE '%Game of Thrones%' 
           OR title LIKE '%Breaking Bad%' 
           OR title LIKE '%Walking Dead%'
        ORDER BY title
    """)
    results = cursor.fetchall()
    
    print(f"\nVideos with series names:")
    for r in results:
        print(f"  ID: {r[0]}, Title: {r[1]}, TMDB: {r[2]}, Type: {r[3]}, Season: {r[4]}, Episode: {r[5]}")
    
    conn.close()

if __name__ == "__main__":
    check_series()


