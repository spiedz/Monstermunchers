#!/usr/bin/env python3
import sqlite3

conn = sqlite3.connect('server/database/videos.db')
cursor = conn.cursor()

cursor.execute("SELECT id, title, status FROM videos WHERE title LIKE 'Dexter S07%' ORDER BY id")
print('🔍 Dexter S07 Episodes:')
for video_id, title, status in cursor.fetchall():
    print(f'  ID: {video_id} | {title} | Status: {status}')

conn.close()




