#!/usr/bin/env python3
"""
Test upload process for Game of Thrones episodes
"""

import sqlite3
import requests
import json

def test_upload():
    # Check current status
    conn = sqlite3.connect('./server/database/videos.db')
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT id, title, status, download_progress, upload_progress, file_path
        FROM videos 
        WHERE title LIKE 'Game of Thrones S01%' 
        AND type = 'tv' 
        AND status = 'uploading'
        ORDER BY episode
        LIMIT 1
    """)
    episode = cursor.fetchone()
    
    if not episode:
        print("No uploading episodes found")
        return
    
    print(f"Testing upload for: {episode[1]}")
    print(f"  Status: {episode[2]}")
    print(f"  Download Progress: {episode[3]*100:.1f}%")
    print(f"  Upload Progress: {episode[4]*100:.1f}%")
    print(f"  File Path: {episode[5]}")
    
    # Check if file exists
    import os
    if os.path.exists(episode[5]):
        print(f"  ✅ File exists: {episode[5]}")
        file_size = os.path.getsize(episode[5])
        print(f"  File size: {file_size / 1024 / 1024 / 1024:.2f} GB")
    else:
        print(f"  ❌ File missing: {episode[5]}")
    
    conn.close()

if __name__ == "__main__":
    test_upload()


