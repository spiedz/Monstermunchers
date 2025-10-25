#!/usr/bin/env python3
"""
Remove Breaking Bad episodes from database
"""

import sqlite3

def remove_breaking_bad():
    db_path = "./server/database/videos.db"
    
    print("🗑️  Removing Breaking Bad episodes from database...")
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Find Breaking Bad episodes
    cursor.execute("SELECT id, title, season, episode FROM videos WHERE title = 'Breaking Bad'")
    episodes = cursor.fetchall()
    
    if episodes:
        print(f"📺 Found {len(episodes)} Breaking Bad episodes:")
        for episode in episodes:
            print(f"   - {episode[1]} S{episode[2]:02d}E{episode[3]:02d} (ID: {episode[0]})")
            
            # Mark as cancelled
            cursor.execute("""
                UPDATE videos 
                SET status = 'cancelled', 
                    error_message = 'Removed for autonomous system testing',
                    updated_at = datetime('now')
                WHERE id = ?
            """, (episode[0],))
        
        conn.commit()
        print(f"✅ Removed {len(episodes)} Breaking Bad episodes")
    else:
        print("   ⏭️  No Breaking Bad episodes found")
    
    conn.close()

if __name__ == "__main__":
    remove_breaking_bad()


