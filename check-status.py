#!/usr/bin/env python3
import sqlite3

conn = sqlite3.connect('server/database/videos.db')
cursor = conn.cursor()

cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status')
print('📊 Current Status:')
for status, count in cursor.fetchall():
    print(f'   {status}: {count}')

conn.close()




