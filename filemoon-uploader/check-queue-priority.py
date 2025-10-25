#!/usr/bin/env python3
"""
Check queue priority order
"""

import sqlite3
import os

# Define paths
script_dir = os.path.dirname(__file__)
DB_PATH = os.path.join(script_dir, 'server', 'database', 'videos.db')

def check_queue_priority():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Get top 20 queued videos by priority
    cursor.execute("SELECT title, status, priority FROM videos WHERE status = 'queued' ORDER BY priority DESC, id LIMIT 20")
    results = cursor.fetchall()
    
    print('Top 20 queued videos (by priority):')
    for row in results:
        print(f'  Priority {row[2]}: {row[0]} - {row[1]}')
    
    conn.close()

if __name__ == "__main__":
    check_queue_priority()


