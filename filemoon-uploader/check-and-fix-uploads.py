#!/usr/bin/env python3
import sqlite3

conn = sqlite3.connect('server/database/videos.db')
cursor = conn.cursor()

# Check current status
cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "uploading"')
uploading_count = cursor.fetchone()[0]
cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "queued"')
queued_count = cursor.fetchone()[0]

print(f'Currently uploading: {uploading_count}')
print(f'Currently queued: {queued_count}')

# Reset stuck uploads
cursor.execute("""
    UPDATE videos 
    SET status = 'queued',
        upload_progress = 0.0,
        error_message = NULL
    WHERE status = 'uploading' 
    AND (upload_progress IS NULL OR upload_progress = 0)
""")

updated = cursor.rowcount
conn.commit()

print(f'Reset {updated} stuck uploads to queued')

# Check final status
cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "uploading"')
uploading_count = cursor.fetchone()[0]
cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "queued"')
queued_count = cursor.fetchone()[0]

print(f'After reset - Uploading: {uploading_count}, Queued: {queued_count}')

conn.close()

