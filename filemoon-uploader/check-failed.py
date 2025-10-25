#!/usr/bin/env python3
import sqlite3

conn = sqlite3.connect('server/database/videos.db')
cursor = conn.cursor()
cursor.execute('SELECT id, title, type, status, error_message FROM videos WHERE status = "failed" ORDER BY id DESC LIMIT 1')
failed = cursor.fetchone()
if failed:
    print('Failed video:')
    print(f'  ID: {failed[0]}')
    print(f'  Title: {failed[1]}')
    print(f'  Type: {failed[2]}')
    print(f'  Status: {failed[3]}')
    print(f'  Error: {failed[4]}')
else:
    print('No failed videos found')
conn.close()
