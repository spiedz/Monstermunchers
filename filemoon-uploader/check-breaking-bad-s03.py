#!/usr/bin/env python3
"""
Check Breaking Bad S03 episodes status
"""

import sqlite3
import os

# Define paths
script_dir = os.path.dirname(__file__)
DB_PATH = os.path.join(script_dir, 'server', 'database', 'videos.db')

def check_breaking_bad_s03():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Get Breaking Bad S03 episodes
    cursor.execute('SELECT id, title, status, torrent_hash FROM videos WHERE title LIKE "Breaking Bad S03%" ORDER BY id')
    results = cursor.fetchall()
    
    print('Breaking Bad S03 episodes:')
    for row in results:
        print(f'  ID: {row[0]}, Title: {row[1][:50]}, Status: {row[2]}, Hash: {row[3][:12]}...')
    
    conn.close()

if __name__ == "__main__":
    check_breaking_bad_s03()


