#!/usr/bin/env python3
"""
Season Pack Processor
Extracts individual episodes from season pack folders and creates database entries
"""

import os
import sys
import json
import sqlite3
import re
import requests
import threading
from pathlib import Path
from typing import List, Dict, Optional

# Configuration
DATABASE_PATH = "./server/database/videos.db"
SEASON_PACKS_DIR = "./server/season-packs"

def get_episode_number(filename: str) -> Optional[int]:
    """Extract episode number from filename using various patterns"""
    patterns = [
        r'S\d+E(\d+)',  # S01E01
        r'Episode\s*(\d+)',  # Episode 1
        r'E(\d+)[^0-9]',  # E01 followed by non-digit
        r'(\d{1,2})\.(mkv|mp4|avi|mov|wmv|flv|webm)',  # 01.mkv, 02.mp4, etc
        r'(\d{1,2})\s*\.',  # 01. or 02. at end
        r'[^0-9](\d{1,2})[^0-9]',  # Any 1-2 digit number surrounded by non-digits
        r'(\d{1,2})\s*-\s*',  # 01- at start
        r'(\d{1,2})\s*_\s*',  # 01_ in middle
        r'(\d{1,2})\s*\[',  # 01[ before quality info
        r'(\d{1,2})\s*\(',  # 01( before year
    ]
    
    print(f"   🔍 Analyzing: {filename}")
    
    for i, pattern in enumerate(patterns):
        match = re.search(pattern, filename, re.IGNORECASE)
        if match:
            episode_num = int(match.group(1))
            # * Validate episode number is reasonable (1-50)
            if 1 <= episode_num <= 50:
                print(f"   🎯 Pattern {i+1} matched: '{pattern}' → Episode {episode_num}")
                return episode_num
            else:
                print(f"   ⚠️  Pattern {i+1} matched but episode {episode_num} seems invalid (1-50 range)")
    
    print(f"   ❌ No valid episode number found in: {filename}")
    return None

def get_video_files(folder_path: str) -> List[Dict]:
    """Get all video files from a folder"""
    video_extensions = {'.mkv', '.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm'}
    video_files = []
    
    print(f"🔍 Scanning folder: {folder_path}")
    
    try:
        all_files = list(Path(folder_path).iterdir())
        print(f"   📁 Found {len(all_files)} total files/folders")
        
        for file_path in all_files:
            if file_path.is_file():
                if file_path.suffix.lower() in video_extensions:
                    stat = file_path.stat()
                    size_mb = stat.st_size / 1024 / 1024
                    video_files.append({
                        'name': file_path.name,
                        'path': str(file_path),
                        'size': stat.st_size
                    })
                    print(f"   🎬 Video: {file_path.name} ({size_mb:.1f} MB)")
                else:
                    print(f"   📄 Other: {file_path.name}")
            else:
                print(f"   📁 Folder: {file_path.name}")
                
    except Exception as e:
        print(f"❌ Error reading folder {folder_path}: {e}")
        return []
    
    print(f"✅ Found {len(video_files)} video files")
    return video_files

def get_season_pack_info(season_pack_id: int) -> Optional[Dict]:
    """Get season pack information from database"""
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT id, title, tmdb_id, season, torrent_hash, torrent_magnet, file_path
            FROM videos 
            WHERE id = ? AND type = 'season_pack'
        """, (season_pack_id,))
        
        result = cursor.fetchone()
        conn.close()
        
        if result:
            return {
                'id': result[0],
                'title': result[1],
                'tmdb_id': result[2],
                'season': result[3],
                'torrent_hash': result[4],
                'torrent_magnet': result[5],
                'file_path': result[6]
            }
        return None
        
    except Exception as e:
        print(f"Error getting season pack info: {e}")
        return None

def create_episode_entry(season_pack_info: Dict, episode_num: int, file_info: Dict) -> bool:
    """Create individual episode entry in database"""
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        # Create episode title
        show_name = season_pack_info['title'].replace(' Season Pack', '').replace(f" S{season_pack_info['season']:02d} Season Pack", '')
        episode_title = f"{show_name} S{season_pack_info['season']:02d}E{episode_num:02d}"
        
        # Check if episode already exists
        cursor.execute("""
            SELECT id FROM videos 
            WHERE tmdb_id = ? AND type = 'tv' AND season = ? AND episode = ?
        """, (season_pack_info['tmdb_id'], season_pack_info['season'], episode_num))
        
        if cursor.fetchone():
            print(f"  ⏭️  Episode {episode_title} already exists, skipping")
            conn.close()
            return False  # Return False for skipped episodes
        
        # Create new episode entry
        # Status: 'downloading' with download_progress=1.0 indicates download complete, ready for upload
        # This prevents the queue processor from trying to download it again
        cursor.execute("""
            INSERT INTO videos (
                title, tmdb_id, type, season, episode,
                torrent_magnet, torrent_hash, file_path, file_size,
                status, download_progress, priority
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            episode_title,
            season_pack_info['tmdb_id'],
            'tv',
            season_pack_info['season'],
            episode_num,
            season_pack_info['torrent_magnet'],
            season_pack_info['torrent_hash'],
            file_info['path'],
            file_info['size'],
            'downloading',  # Mark as downloading (complete) so processUploads() picks it up
            1.0,  # 100% downloaded - ready for upload
            20    # Priority 20 - process episodes ahead of new downloads
        ))
        
        episode_id = cursor.lastrowid
        conn.commit()
        conn.close()
        
        print(f"  ✅ Created {episode_title} (ID: {episode_id}) - File: {file_info['name']}")
        
        # Trigger immediate upload
        trigger_episode_upload(episode_id, episode_title, file_info['path'])
        
        return True
        
    except Exception as e:
        print(f"  ❌ Error creating episode entry: {e}")
        return False

def trigger_episode_upload(episode_id: int, episode_title: str, file_path: str) -> None:
    """Trigger immediate upload for an episode via API call"""
    try:
        # Create upload title with season/episode info
        upload_title = episode_title
        
        # Call the Node.js API to trigger upload
        api_url = "http://localhost:3001/api/upload"
        payload = {
            "videoId": episode_id,
            "filePath": file_path,
            "title": upload_title
        }
        
        def upload_thread():
            try:
                response = requests.post(api_url, json=payload, timeout=30)
                if response.status_code == 200:
                    print(f"  🚀 Upload triggered for {episode_title}")
                else:
                    print(f"  ⚠️  Upload API call failed: {response.status_code}")
            except Exception as e:
                print(f"  ⚠️  Could not trigger upload: {e}")
        
        # Start upload in background thread
        thread = threading.Thread(target=upload_thread)
        thread.daemon = True
        thread.start()
        
    except Exception as e:
        print(f"  ⚠️  Error triggering upload: {e}")

def mark_season_pack_processed(season_pack_id: int, episodes_created: int) -> bool:
    """Mark season pack as processed"""
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        cursor = conn.cursor()
        
        cursor.execute("""
            UPDATE videos 
            SET status = 'completed', 
                error_message = ?,
                upload_progress = 1.0,
                download_progress = 1.0
            WHERE id = ?
        """, (f"Season pack processed - {episodes_created} episodes created", season_pack_id))
        
        conn.commit()
        conn.close()
        
        print(f"✅ Season pack {season_pack_id} marked as processed")
        return True
        
    except Exception as e:
        print(f"❌ Error marking season pack as processed: {e}")
        return False

def process_season_pack(season_pack_id: int, folder_path: str) -> bool:
    """Main function to process a season pack folder"""
    print(f"🐍 Python Season Pack Processor")
    print(f"   Season Pack ID: {season_pack_id}")
    print(f"   Folder: {folder_path}")
    
    # Get season pack info
    season_pack_info = get_season_pack_info(season_pack_id)
    if not season_pack_info:
        print(f"❌ Season pack {season_pack_id} not found in database")
        print(f"   This usually means the season pack entry was never created")
        print(f"   or there's a mismatch between the video ID and the season pack")
        print(f"   Attempting to create season pack entry from folder name...")
        
        # * Try to extract season info from folder name
        folder_name = os.path.basename(folder_path)
        season_match = re.search(r'S(\d{1,2})', folder_name, re.IGNORECASE)
        if season_match:
            season_num = int(season_match.group(1))
            show_name = re.sub(r'\s*S\d{1,2}.*', '', folder_name).replace('.', ' ').strip()
            
            print(f"   Extracted: Show='{show_name}', Season={season_num}")
            
            # * Create a temporary season pack entry
            season_pack_info = {
                'id': season_pack_id,
                'title': f"{show_name} S{season_num:02d} Season Pack",
                'tmdb_id': 0,  # Unknown TMDB ID
                'season': season_num,
                'torrent_magnet': 'unknown',
                'torrent_hash': 'unknown'
            }
            print(f"   Using temporary season pack info: {season_pack_info['title']}")
        else:
            print(f"   Could not extract season info from folder name: {folder_name}")
            return False
    
    print(f"   Show: {season_pack_info['title']}")
    print(f"   Season: {season_pack_info['season']}")
    
    # Get video files from folder
    video_files = get_video_files(folder_path)
    if not video_files:
        print(f"❌ No video files found in {folder_path}")
        return False
    
    print(f"📁 Found {len(video_files)} video files")
    
    # Process each video file
    episodes_created = 0
    episodes_skipped = 0
    
    for file_info in video_files:
        episode_num = get_episode_number(file_info['name'])
        
        if episode_num is None:
            print(f"  ⚠️  Could not extract episode number from: {file_info['name']}")
            continue
        
        result = create_episode_entry(season_pack_info, episode_num, file_info)
        if result is True:
            episodes_created += 1
        elif result is False:
            episodes_skipped += 1
    
    print(f"\n📊 Processing Complete:")
    print(f"   Created: {episodes_created} episodes")
    print(f"   Skipped: {episodes_skipped} episodes")
    
    # Mark season pack as processed
    if episodes_created > 0:
        mark_season_pack_processed(season_pack_id, episodes_created)
        return True
    elif episodes_skipped > 0:
        # * If episodes were skipped because they already exist, that's also success
        print(f"✅ All episodes already exist - marking season pack as processed")
        mark_season_pack_processed(season_pack_id, episodes_skipped)
        return True
    else:
        print(f"❌ No episodes were created or found")
        return False

def main():
    """Main entry point"""
    if len(sys.argv) != 3:
        print("Usage: python3 season-pack-processor.py <season_pack_id> <folder_path>")
        sys.exit(1)
    
    season_pack_id = int(sys.argv[1])
    folder_path = sys.argv[2]
    
    if not os.path.exists(folder_path):
        print(f"❌ Folder does not exist: {folder_path}")
        sys.exit(1)
    
    success = process_season_pack(season_pack_id, folder_path)
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()
