#!/usr/bin/env python3

"""
Fix Missing File Paths Script
Finds episodes with undefined file paths and fixes them by matching with season pack files
"""

import sqlite3
import os
import glob

def find_season_pack_files():
    """Find all season pack files in the torrents directory"""
    season_pack_files = {}
    
    # Look for season pack files
    torrent_dir = '/root/filemoon-uploader/server/torrents'
    if os.path.exists(torrent_dir):
        for file_path in glob.glob(f"{torrent_dir}/*"):
            if os.path.isfile(file_path):
                filename = os.path.basename(file_path)
                # Check if it's a season pack file
                if any(keyword in filename.lower() for keyword in ['season', 'complete', 's01', 's02', 's03', 's04', 's05']):
                    season_pack_files[filename] = file_path
    
    return season_pack_files

def fix_missing_file_paths():
    """Fix episodes with missing file paths"""
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # Find videos with missing file paths
    cursor.execute('''
        SELECT id, title, file_path 
        FROM videos 
        WHERE file_path IS NULL OR file_path = '' OR file_path = 'undefined'
        AND status = 'failed'
    ''')
    
    missing_paths = cursor.fetchall()
    
    print(f'🔍 Found {len(missing_paths)} videos with missing file paths')
    
    # Get season pack files
    season_pack_files = find_season_pack_files()
    print(f'📁 Found {len(season_pack_files)} season pack files')
    
    fixed_count = 0
    
    for video_id, title, current_path in missing_paths:
        print(f'\n🔧 Processing: {title}')
        
        # Try to find matching season pack file
        matching_file = None
        
        # Extract series name from title (e.g., "The Last of Us S01 S01E06" -> "The Last of Us")
        series_name = title
        if ' S01 ' in title:
            series_name = title.split(' S01 ')[0]
        elif ' S02 ' in title:
            series_name = title.split(' S02 ')[0]
        elif ' S03 ' in title:
            series_name = title.split(' S03 ')[0]
        
        # Look for matching season pack file
        for filename, file_path in season_pack_files.items():
            if any(word in filename.lower() for word in series_name.lower().split()):
                matching_file = file_path
                break
        
        if matching_file:
            print(f'   ✅ Found matching file: {os.path.basename(matching_file)}')
            
            # Update the file path
            cursor.execute('''
                UPDATE videos 
                SET file_path = ?, 
                    status = 'queued',
                    error_message = NULL,
                    upload_progress = 0.0
                WHERE id = ?
            ''', (matching_file, video_id))
            
            fixed_count += 1
        else:
            print(f'   ❌ No matching season pack file found')
    
    db.commit()
    db.close()
    
    print(f'\n✅ Fixed {fixed_count} videos with missing file paths')
    return fixed_count

def clean_up_failed_episodes():
    """Clean up episodes that can't be fixed"""
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # Find episodes that still have missing paths after fix attempt
    cursor.execute('''
        SELECT id, title 
        FROM videos 
        WHERE (file_path IS NULL OR file_path = '' OR file_path = 'undefined')
        AND status = 'failed'
        AND title LIKE '%S01E%'
    ''')
    
    unfixable = cursor.fetchall()
    
    if unfixable:
        print(f'\n🗑️ Found {len(unfixable)} episodes that cannot be fixed:')
        
        # Delete unfixable episodes
        cursor.execute('''
            DELETE FROM videos 
            WHERE (file_path IS NULL OR file_path = '' OR file_path = 'undefined')
            AND status = 'failed'
            AND title LIKE '%S01E%'
        ''')
        
        deleted_count = cursor.rowcount
        db.commit()
        
        print(f'✅ Deleted {deleted_count} unfixable episodes')
        
        for video_id, title in unfixable:
            print(f'   - {title}')
    
    db.close()

if __name__ == "__main__":
    print('🔧 Fixing Missing File Paths...')
    
    # Fix missing file paths
    fixed_count = fix_missing_file_paths()
    
    # Clean up unfixable episodes
    clean_up_failed_episodes()
    
    # Show final status
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    cursor.execute('SELECT status, COUNT(*) FROM videos GROUP BY status')
    print('\n📊 Final Status:')
    for status, count in cursor.fetchall():
        print(f'   {status}: {count}')
    
    db.close()




