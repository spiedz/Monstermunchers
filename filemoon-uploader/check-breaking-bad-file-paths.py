#!/usr/bin/env python3
"""
Check Breaking Bad S04 episode file paths
"""

import sqlite3
import os

# Define paths
script_dir = os.path.dirname(__file__)
DB_PATH = os.path.join(script_dir, 'server', 'database', 'videos.db')

def check_breaking_bad_file_paths():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Get Breaking Bad S04 episodes
    cursor.execute("SELECT id, title, status, download_progress, file_path FROM videos WHERE title LIKE 'Breaking Bad S04 S04E%' ORDER BY id LIMIT 5")
    results = cursor.fetchall()
    
    print('Breaking Bad S04 episodes (first 5):')
    for row in results:
        print(f'  ID: {row[0]}, Title: {row[1]}')
        print(f'      Status: {row[2]}, Download: {row[3]*100:.1f}%, File: {row[4]}')
        print()
    
    conn.close()

if __name__ == "__main__":
    check_breaking_bad_file_paths()


