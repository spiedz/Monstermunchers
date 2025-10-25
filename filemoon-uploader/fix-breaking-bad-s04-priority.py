#!/usr/bin/env python3
"""
Fix Breaking Bad S04 episodes priority to 20
"""

import sqlite3
import os

# Define paths
script_dir = os.path.dirname(__file__)
DB_PATH = os.path.join(script_dir, 'server', 'database', 'videos.db')

def fix_breaking_bad_s04_priority():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Update Breaking Bad S04 episodes to priority 20
    cursor.execute("UPDATE videos SET priority = 20 WHERE title LIKE 'Breaking Bad S04 S04E%' AND status = 'queued'")
    updated_count = cursor.rowcount
    
    conn.commit()
    conn.close()
    
    print(f"Updated {updated_count} Breaking Bad S04 episodes to priority 20")

if __name__ == "__main__":
    fix_breaking_bad_s04_priority()


