#!/usr/bin/env python3
import sqlite3
import os

conn = sqlite3.connect('server/database/videos.db')
cursor = conn.cursor()
cursor.execute('SELECT id, title, type, status, error_message, file_path FROM videos WHERE id = 3928')
video = cursor.fetchone()
if video:
    print('Rick and Morty S06 Season Pack:')
    print(f'  ID: {video[0]}')
    print(f'  Title: {video[1]}')
    print(f'  Type: {video[2]}')
    print(f'  Status: {video[3]}')
    print(f'  Error: {video[4]}')
    print(f'  File Path: {video[5]}')
    
    # Check if file path exists
    file_path = video[5]
    if file_path and file_path != 'UNDEFINED':
        if os.path.exists(file_path):
            if os.path.isfile(file_path):
                print(f'  File exists as single file: {os.path.basename(file_path)}')
            elif os.path.isdir(file_path):
                print(f'  File exists as directory: {file_path}')
            else:
                print(f'  File exists but is neither file nor directory')
        else:
            print(f'  File does not exist: {file_path}')
    else:
        print('  No file path set')
else:
    print('Video not found')
conn.close()

