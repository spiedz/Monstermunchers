#!/usr/bin/env python3

"""
Fix Last of Us Episodes Script
Updates the file paths for Last of Us episodes to point to the correct season pack files
"""

import sqlite3
import os

def fix_last_of_us_episodes():
    """Fix Last of Us episodes with missing file paths"""
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # Base directory for Last of Us files
    base_dir = "/root/filemoon-uploader/server/season-packs/The Last Of Us (2022) Season 1 S01 (1080p BluRay x265 HEVC 10bit AAC 7.1 Vyndros)"
    
    # Map episode numbers to file names
    episode_files = {
        "S01E01": "The.Last.of.Us.S01E01.When.You're.Lost.in.the.Darkness.1080p.10bit.BluRay.AAC7.1.HEVC-Vyndros.mkv",
        "S01E02": "The.Last.of.Us.S01E02.Infected.1080p.10bit.BluRay.AAC7.1.HEVC-Vyndros.mkv",
        "S01E03": "The.Last.of.Us.S01E03.Long,.Long.Time.1080p.10bit.BluRay.AAC7.1.HEVC-Vyndros.mkv",
        "S01E04": "The.Last.of.Us.S01E04.Please.Hold.to.My.Hand.1080p.10bit.BluRay.AAC7.1.HEVC-Vyndros.mkv",
        "S01E05": "The.Last.of.Us.S01E05.Endure.and.Survive.1080p.10bit.BluRay.AAC7.1.HEVC-Vyndros.mkv",
        "S01E06": "The.Last.of.Us.S01E06.Kin.1080p.10bit.BluRay.AAC7.1.HEVC-Vyndros.mkv",
        "S01E07": "The.Last.of.Us.S01E07.Left.Behind.1080p.10bit.BluRay.AAC7.1.HEVC-Vyndros.mkv",
        "S01E08": "The.Last.of.Us.S01E08.When.We.Are.in.Need.1080p.10bit.BluRay.AAC7.1.HEVC-Vyndros.mkv",
        "S01E09": "The.Last.of.Us.S01E09.Look.for.the.Light.1080p.10bit.BluRay.AAC7.1.HEVC-Vyndros.mkv"
    }
    
    # Find Last of Us episodes with missing file paths
    cursor.execute('''
        SELECT id, title, file_path 
        FROM videos 
        WHERE title LIKE '%Last of Us%' 
        AND (file_path IS NULL OR file_path = '' OR file_path = 'undefined')
        AND status = 'failed'
    ''')
    
    episodes = cursor.fetchall()
    
    print(f'🔍 Found {len(episodes)} Last of Us episodes with missing file paths')
    
    fixed_count = 0
    
    for video_id, title, current_path in episodes:
        print(f'\n🔧 Processing: {title}')
        
        # Extract episode number from title (e.g., "The Last of Us S01 S01E06" -> "S01E06")
        episode_num = None
        if 'S01E01' in title:
            episode_num = 'S01E01'
        elif 'S01E02' in title:
            episode_num = 'S01E02'
        elif 'S01E03' in title:
            episode_num = 'S01E03'
        elif 'S01E04' in title:
            episode_num = 'S01E04'
        elif 'S01E05' in title:
            episode_num = 'S01E05'
        elif 'S01E06' in title:
            episode_num = 'S01E06'
        elif 'S01E07' in title:
            episode_num = 'S01E07'
        elif 'S01E08' in title:
            episode_num = 'S01E08'
        elif 'S01E09' in title:
            episode_num = 'S01E09'
        
        if episode_num and episode_num in episode_files:
            filename = episode_files[episode_num]
            file_path = os.path.join(base_dir, filename)
            
            # Check if file exists
            if os.path.exists(file_path):
                print(f'   ✅ Found file: {filename}')
                
                # Update the file path and reset status
                cursor.execute('''
                    UPDATE videos 
                    SET file_path = ?, 
                        status = 'queued',
                        error_message = NULL,
                        upload_progress = 0.0
                    WHERE id = ?
                ''', (file_path, video_id))
                
                fixed_count += 1
            else:
                print(f'   ❌ File not found: {file_path}')
        else:
            print(f'   ❌ Could not extract episode number from title')
    
    db.commit()
    db.close()
    
    print(f'\n✅ Fixed {fixed_count} Last of Us episodes')
    return fixed_count

if __name__ == "__main__":
    print('🔧 Fixing Last of Us Episodes...')
    fixed_count = fix_last_of_us_episodes()
    
    # Show final status
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status')
    print('\n📊 Final Status:')
    for status, count in cursor.fetchall():
        print(f'   {status}: {count}')
    
    db.close()




