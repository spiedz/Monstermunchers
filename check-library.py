#!/usr/bin/env python3

import sqlite3

# Connect to database
db = sqlite3.connect('./server/database/videos.db')
cursor = db.cursor()

# Check current status
cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status')
print('📊 Current Database Status:')
for status, count in cursor.fetchall():
    print(f'   {status}: {count}')

print()

# Check what's currently queued or downloading
cursor.execute('SELECT title, status FROM videos WHERE status IN ("queued", "downloading", "processing") ORDER BY id DESC LIMIT 10')
queued = cursor.fetchall()
if queued:
    print('🔄 Currently Processing:')
    for title, status in queued:
        print(f'   {title} - {status}')
else:
    print('✅ No videos currently processing')

print()

# Check recent completions
cursor.execute('SELECT title FROM videos WHERE status = "completed" ORDER BY id DESC LIMIT 5')
recent = cursor.fetchall()
if recent:
    print('✅ Recently Completed:')
    for (title,) in recent:
        print(f'   {title}')

print()

# Check what series you have
cursor.execute('SELECT DISTINCT title FROM videos WHERE status = "completed" AND title LIKE "%Season%" ORDER BY title')
series = cursor.fetchall()
if series:
    print('📺 Completed Series in Library:')
    for (title,) in series[:10]:  # Show first 10
        print(f'   {title}')

db.close()




