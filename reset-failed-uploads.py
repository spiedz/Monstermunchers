#!/usr/bin/env python3

import sqlite3

# * Connect to database
db = sqlite3.connect('./server/database/videos.db')
cursor = db.cursor()

# * Reset failed uploads to queued
cursor.execute("""
    UPDATE videos 
    SET status = 'queued', 
        upload_progress = 0.0, 
        error_message = NULL 
    WHERE status = 'failed'
""")

affected = cursor.rowcount
db.commit()
db.close()

print(f'✅ Reset {affected} failed videos to queued status')
print('📊 Videos can now be processed with available disk space')




