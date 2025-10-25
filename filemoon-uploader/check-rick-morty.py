#!/usr/bin/env python3
import sqlite3
import os

# Connect to database
db_path = os.path.join('server', 'database', 'videos.db')
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Check for Rick and Morty season packs
cursor.execute("SELECT * FROM videos WHERE title LIKE '%Rick and Morty%' AND type = 'season_pack' ORDER BY created_at DESC LIMIT 5")
season_packs = cursor.fetchall()

print('🎬 Rick and Morty Season Packs:')
for row in season_packs:
    print(f'  ID: {row[0]} | Title: {row[1]} | Status: {row[8]} | Hash: {row[6]} | Created: {row[12]}')

# Check for any episodes from Rick and Morty
cursor.execute("SELECT * FROM videos WHERE title LIKE '%Rick and Morty%' AND type = 'episode' ORDER BY created_at DESC LIMIT 10")
episodes = cursor.fetchall()

print('\n📺 Rick and Morty Episodes:')
for row in episodes:
    print(f'  ID: {row[0]} | Title: {row[1]} | Status: {row[8]} | Created: {row[12]}')

# Check failed videos
cursor.execute("SELECT * FROM videos WHERE status = 'failed' ORDER BY created_at DESC LIMIT 3")
failed = cursor.fetchall()

print('\n❌ Failed Videos:')
for row in failed:
    print(f'  ID: {row[0]} | Title: {row[1]} | Type: {row[3]} | Status: {row[8]} | Error: {row[10]} | Created: {row[12]}')

conn.close()

