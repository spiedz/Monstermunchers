#!/usr/bin/env python3

import sqlite3

def reset_failed_episodes():
    print('🔄 Resetting failed Last of Us S01 episodes...\n')
    
    db = sqlite3.connect('./server/database/videos.db')
    cursor = db.cursor()
    
    # Reset failed Last of Us S01 episodes
    cursor.execute('''
        UPDATE videos 
        SET status = 'queued', 
            upload_progress = 0.0, 
            error_message = NULL,
            download_progress = 1.0
        WHERE title LIKE '%Last of Us%' 
        AND title LIKE '%S01%'
        AND status = 'failed'
    ''')
    
    reset_count = cursor.rowcount
    print(f'✅ Reset {reset_count} failed episodes to queued status')
    
    # Also reset the downloading one to queued
    cursor.execute('''
        UPDATE videos 
        SET status = 'queued', 
            upload_progress = 0.0, 
            error_message = NULL,
            download_progress = 1.0
        WHERE title LIKE '%Last of Us%' 
        AND title LIKE '%S01%'
        AND status = 'downloading'
    ''')
    
    reset_downloading = cursor.rowcount
    print(f'✅ Reset {reset_downloading} downloading episodes to queued status')
    
    db.commit()
    
    # Show final status
    cursor.execute('''
        SELECT id, title, status, upload_progress
        FROM videos 
        WHERE title LIKE '%Last of Us%' 
        AND title LIKE '%S01%'
        ORDER BY id
    ''')
    
    episodes = cursor.fetchall()
    
    print(f'\n📋 Updated Last of Us S01 episodes ({len(episodes)}):')
    for video_id, title, status, progress in episodes:
        status_icon = "🚀" if status == "uploading" else "⏳" if status == "queued" else "✅" if status == "completed" else "❌"
        print(f'   {status_icon} ID {video_id}: {title} | {status} | Progress: {progress}%')
    
    db.close()
    
    print(f'\n🎉 Reset complete! {reset_count + reset_downloading} episodes are now queued for upload.')
    print('   The upload process will pick them up automatically.')

if __name__ == '__main__':
    reset_failed_episodes()




