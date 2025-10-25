#!/usr/bin/env python3
"""
Check Game of Thrones S03 title in database
"""

import sqlite3
import os

# Define paths
script_dir = os.path.dirname(__file__)
DB_PATH = os.path.join(script_dir, 'server', 'database', 'videos.db')

def check_s03_title():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Get Game of Thrones S03 entries
    cursor.execute("SELECT id, title, season FROM videos WHERE title LIKE 'Game of Thrones S03%' LIMIT 5")
    results = cursor.fetchall()
    
    print('Game of Thrones S03 entries:')
    for row in results:
        print(f'  ID: {row[0]}, Title: {row[1]}, Season: {row[2]}')
    
    conn.close()

if __name__ == "__main__":
    check_s03_title()


