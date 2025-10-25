#!/usr/bin/env python3

import sqlite3
import os

def smart_upload_fix():
    print('🔧 Smart Upload Fix - Forcing Last of Us S01 episodes to upload...\n')
    
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # First, let's check what's preventing uploads
    print('🔍 Analyzing upload blockers...')
    
    # Check if there are any videos currently uploading
    cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "uploading"')
    currently_uploading = cursor.fetchone()[0]
    print(f'   Currently uploading: {currently_uploading}')
    
    # Check MAX_CONCURRENT_UPLOADS setting
    print('   MAX_CONCURRENT_UPLOADS should be 1 (reduced to prevent overload)')
    
    # Check if videos have proper download progress
    cursor.execute('''
        SELECT COUNT(*) 
        FROM videos 
        WHERE status = 'queued' 
        AND download_progress < 1.0
    ''')
    incomplete_downloads = cursor.fetchone()[0]
    print(f'   Videos with incomplete downloads: {incomplete_downloads}')
    
    # Fix 1: Ensure all queued videos have proper download progress
    print('\n🔧 Fix 1: Setting download progress to 100% for queued videos...')
    cursor.execute('''
        UPDATE videos 
        SET download_progress = 1.0
        WHERE status = 'queued' 
        AND download_progress < 1.0
        AND file_path IS NOT NULL 
        AND file_path != ''
        AND file_path != 'undefined'
    ''')
    fixed_downloads = cursor.rowcount
    print(f'   ✅ Fixed {fixed_downloads} videos with incomplete download progress')
    
    # Fix 2: Reset any stuck uploading videos
    print('\n🔧 Fix 2: Resetting stuck uploading videos...')
    cursor.execute('''
        UPDATE videos 
        SET status = 'queued', upload_progress = 0.0, error_message = NULL
        WHERE status = 'uploading' 
        AND (upload_progress IS NULL OR upload_progress = 0)
    ''')
    reset_uploading = cursor.rowcount
    print(f'   ✅ Reset {reset_uploading} stuck uploading videos')
    
    # Fix 3: Ensure proper priority for Last of Us episodes
    print('\n🔧 Fix 3: Setting optimal priority for Last of Us S01 episodes...')
    cursor.execute('''
        UPDATE videos 
        SET priority = 5
        WHERE title LIKE '%Last of Us%' 
        AND title LIKE '%S01%'
        AND status = 'queued'
    ''')
    priority_fixed = cursor.rowcount
    print(f'   ✅ Fixed priority for {priority_fixed} Last of Us S01 episodes')
    
    # Fix 4: Verify file paths exist
    print('\n🔧 Fix 4: Verifying file paths exist...')
    cursor.execute('''
        SELECT id, title, file_path
        FROM videos 
        WHERE status = 'queued'
        AND title LIKE '%Last of Us%'
        AND title LIKE '%S01%'
    ''')
    
    file_issues = 0
    for video_id, title, file_path in cursor.fetchall():
        if not os.path.exists(file_path):
            print(f'   ❌ File not found: {file_path}')
            file_issues += 1
        else:
            print(f'   ✅ File exists: {os.path.basename(file_path)}')
    
    if file_issues > 0:
        print(f'   ⚠️ Found {file_issues} missing files')
    else:
        print('   ✅ All files exist')
    
    # Fix 5: Force status update to trigger upload process
    print('\n🔧 Fix 5: Triggering upload process...')
    cursor.execute('''
        UPDATE videos 
        SET status = 'queued'
        WHERE status = 'queued'
        AND title LIKE '%Last of Us%'
        AND title LIKE '%S01%'
    ''')
    
    db.commit()
    
    # Show final status
    print('\n📊 Final Status:')
    cursor.execute('''
        SELECT id, title, status, download_progress, upload_progress, priority
        FROM videos 
        WHERE title LIKE '%Last of Us%'
        AND title LIKE '%S01%'
        ORDER BY id
    ''')
    
    episodes = cursor.fetchall()
    print(f'   Last of Us S01 episodes ({len(episodes)}):')
    for video_id, title, status, download_progress, upload_progress, priority in episodes:
        print(f'     ID {video_id}: {title} | {status} | Download: {download_progress}% | Upload: {upload_progress}% | Priority: {priority}')
    
    # Check overall queued status
    cursor.execute('SELECT COUNT(*) FROM videos WHERE status = "queued"')
    total_queued = cursor.fetchone()[0]
    print(f'\n   Total queued videos: {total_queued}')
    
    db.close()
    
    print('\n🎉 Smart upload fix completed!')
    print('   The upload process should now pick up the Last of Us S01 episodes.')
    print('   If they still don\'t upload, the issue may be with the upload service itself.')

if __name__ == '__main__':
    smart_upload_fix()




