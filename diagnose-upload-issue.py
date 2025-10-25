#!/usr/bin/env python3

import sqlite3

def diagnose_upload_issue():
    print('🔍 Diagnosing why Last of Us S01 episodes are not uploading...\n')
    
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # Check queued videos
    cursor.execute('''
        SELECT id, title, status, file_path, download_progress, upload_progress, priority
        FROM videos 
        WHERE status = 'queued'
        ORDER BY id DESC
        LIMIT 10
    ''')
    
    queued_videos = cursor.fetchall()
    
    print(f'📋 Queued videos ({len(queued_videos)}):')
    for video_id, title, status, file_path, download_progress, upload_progress, priority in queued_videos:
        file_status = "✅" if file_path and file_path not in ['', 'undefined', 'UNDEFINED'] else "❌"
        print(f'   ID {video_id}: {title[:60]}...')
        print(f'      Status: {status} | Download: {download_progress}% | Upload: {upload_progress}% | Priority: {priority}')
        print(f'      File: {file_status} {file_path[:80] if file_path else "None"}...')
        print()
    
    # Check uploading videos
    cursor.execute('''
        SELECT id, title, status, upload_progress
        FROM videos 
        WHERE status = 'uploading'
        ORDER BY id DESC
        LIMIT 5
    ''')
    
    uploading_videos = cursor.fetchall()
    
    if uploading_videos:
        print(f'📤 Currently uploading ({len(uploading_videos)}):')
        for video_id, title, status, upload_progress in uploading_videos:
            print(f'   ID {video_id}: {title} | Progress: {upload_progress}%')
    else:
        print('📤 No videos currently uploading')
    
    # Check for any stuck or failed uploads
    cursor.execute('''
        SELECT id, title, status, error_message
        FROM videos 
        WHERE status IN ('failed', 'uploading') 
        AND (error_message LIKE '%upload%' OR error_message LIKE '%file%')
        ORDER BY id DESC
        LIMIT 5
    ''')
    
    problematic_videos = cursor.fetchall()
    
    if problematic_videos:
        print(f'\n⚠️ Problematic videos ({len(problematic_videos)}):')
        for video_id, title, status, error in problematic_videos:
            print(f'   ID {video_id}: {title} | {status}')
            print(f'      Error: {error}')
    else:
        print('\n✅ No problematic videos found')
    
    # Check system configuration
    print('\n🔧 System Configuration Check:')
    
    # Check if there are any videos that should be processed
    cursor.execute('''
        SELECT COUNT(*) 
        FROM videos 
        WHERE status = 'queued' 
        AND download_progress >= 1.0
        AND file_path IS NOT NULL 
        AND file_path != ''
        AND file_path != 'undefined'
    ''')
    
    ready_for_upload = cursor.fetchone()[0]
    print(f'   Videos ready for upload: {ready_for_upload}')
    
    # Check priority distribution
    cursor.execute('''
        SELECT priority, COUNT(*) 
        FROM videos 
        WHERE status = 'queued'
        GROUP BY priority
        ORDER BY priority
    ''')
    
    priority_dist = cursor.fetchall()
    print(f'   Priority distribution: {dict(priority_dist)}')
    
    # Check file path validation
    cursor.execute('''
        SELECT COUNT(*) 
        FROM videos 
        WHERE status = 'queued'
        AND (file_path IS NULL OR file_path = '' OR file_path = 'undefined')
    ''')
    
    invalid_paths = cursor.fetchone()[0]
    print(f'   Videos with invalid file paths: {invalid_paths}')
    
    db.close()
    
    print('\n🎯 Diagnosis Summary:')
    if ready_for_upload > 0:
        print(f'   ✅ {ready_for_upload} videos are ready for upload')
        print('   🔍 Issue: Upload process may not be running or has issues')
    else:
        print('   ❌ No videos are ready for upload')
        print('   🔍 Issue: Videos may have invalid file paths or download issues')

if __name__ == '__main__':
    diagnose_upload_issue()




