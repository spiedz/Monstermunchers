#!/usr/bin/env python3

import sqlite3

# Connect to database
db = sqlite3.connect('./server/database/videos.db')
cursor = db.cursor()

# Check current failed videos
cursor.execute('SELECT id, title, error_message FROM videos WHERE status = "failed" ORDER BY id DESC LIMIT 10')
failed = cursor.fetchall()

print('❌ Current Failed Videos:')
for video_id, title, error in failed:
    print(f'   ID: {video_id} | {title}')
    print(f'      Error: {error}')

# Check queued videos
cursor.execute('SELECT id, title FROM videos WHERE status = "queued" ORDER BY id DESC LIMIT 5')
queued = cursor.fetchall()

print('\n🔄 Current Queued Videos:')
for video_id, title in queued:
    print(f'   ID: {video_id} | {title}')

# Check uploading videos
cursor.execute('SELECT id, title, upload_progress FROM videos WHERE status = "uploading" ORDER BY id DESC LIMIT 5')
uploading = cursor.fetchall()

print('\n📤 Current Uploading Videos:')
for video_id, title, progress in uploading:
    print(f'   ID: {video_id} | {title} | Progress: {progress}%')

db.close()




