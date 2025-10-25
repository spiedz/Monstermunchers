#!/usr/bin/env python3
import sqlite3

conn = sqlite3.connect('server/database/videos.db')
cursor = conn.cursor()

print('🔧 Resetting failed Dexter S07 episodes...')

# * Reset all failed Dexter S07 episodes to queued
cursor.execute("""
    UPDATE videos 
    SET status = 'queued',
        upload_progress = 0.0,
        error_message = NULL
    WHERE title LIKE 'Dexter S07%' 
    AND status = 'failed'
    AND id != 3945  -- Don't reset the season pack
""")

updated_count = cursor.rowcount
conn.commit()

print(f'✅ Reset {updated_count} failed Dexter S07 episodes to queued status')

# * Show current status
cursor.execute("SELECT status, COUNT(*) FROM videos WHERE title LIKE 'Dexter S07%' GROUP BY status")
print('\n📊 Current Dexter S07 Status:')
for status, count in cursor.fetchall():
    print(f'   {status}: {count}')

conn.close()




