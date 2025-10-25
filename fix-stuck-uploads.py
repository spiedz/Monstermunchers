#!/usr/bin/env python3

import sqlite3

# Connect to database
db = sqlite3.connect('./server/database/videos.db')
cursor = db.cursor()

# Check stuck uploads
cursor.execute('SELECT id, title, status, upload_progress FROM videos WHERE status = "uploading" AND (upload_progress IS NULL OR upload_progress = 0) ORDER BY id DESC LIMIT 15')
stuck = cursor.fetchall()

print('🚨 STUCK UPLOADS DETECTED:')
for video_id, title, status, progress in stuck:
    print(f'   ID: {video_id} | {title} | Progress: {progress}%')

print(f'\n📊 Total stuck uploads: {len(stuck)}')

if stuck:
    # Reset stuck uploads to queued
    cursor.execute('''
        UPDATE videos 
        SET status = 'queued', 
            upload_progress = 0.0, 
            error_message = NULL 
        WHERE status = 'uploading' 
        AND (upload_progress IS NULL OR upload_progress = 0)
    ''')
    
    affected = cursor.rowcount
    db.commit()
    
    print(f'\n✅ Reset {affected} stuck uploads to queued status')
    print('🔄 Videos will be retried automatically')
else:
    print('\n✅ No stuck uploads found')

# Check current status
cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status')
print('\n📊 Updated Status:')
for status, count in cursor.fetchall():
    print(f'   {status}: {count}')

db.close()