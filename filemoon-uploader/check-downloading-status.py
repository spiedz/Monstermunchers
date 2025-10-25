#!/usr/bin/env python3
"""
Check currently downloading videos
"""

import sqlite3
import os

# Define paths
script_dir = os.path.dirname(__file__)
DB_PATH = os.path.join(script_dir, 'server', 'database', 'videos.db')

def check_downloading_status():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Get currently downloading videos
    cursor.execute("SELECT title, status, priority FROM videos WHERE status = 'downloading'")
    results = cursor.fetchall()
    
    print('Currently downloading videos:')
    for row in results:
        print(f'  {row[0]} - {row[1]} (Priority: {row[2]})')
    
    # Get queued videos with high priority
    cursor.execute("SELECT title, status, priority FROM videos WHERE status = 'queued' AND priority >= 20 ORDER BY priority DESC LIMIT 10")
    results = cursor.fetchall()
    
    print('\nTop priority queued videos:')
    for row in results:
        print(f'  {row[0]} - {row[1]} (Priority: {row[2]})')
    
    conn.close()

if __name__ == "__main__":
    check_downloading_status()


