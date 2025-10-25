# Database Migration Plan

## 🚨 Current Issues with JSON Database

### Problems Identified:
1. **Race Conditions:** In-memory cache + file writes cause data loss on PM2 restart
2. **No Transactions:** Partial writes can corrupt data
3. **No Locking:** Concurrent operations can overwrite each other
4. **Scale Issues:** Loading entire database into memory doesn't scale
5. **Data Loss:** Cleanup scripts before restarts lost ~40 videos

---

## ✅ Immediate Fixes (IMPLEMENTED)

### 1. Atomic Writes
- **Status:** ✅ Implemented
- **File:** `src/backup-utility.js`
- Writes to `.tmp` file first, then atomic rename
- Prevents partial writes/corruption

### 2. Pre-Operation Backups
- **Status:** ✅ Implemented
- **Triggers:** Before delete, update, restart
- **Storage:** `server/database/backups/`
- **Retention:** Last 50 backups

### 3. PM2 Pre-Restart Hook
- **Status:** ✅ Implemented
- **File:** `pre-restart-backup.js`
- Automatically backs up database before PM2 restarts

---

## 🎯 Recommended Solution: Migrate to SQLite

### Why SQLite?

| Feature | JSON | SQLite |
|---------|------|--------|
| ACID Transactions | ❌ | ✅ |
| Concurrent Access | ❌ | ✅ |
| Query Performance | ❌ Slow | ✅ Fast |
| Data Integrity | ❌ Weak | ✅ Strong |
| File-based | ✅ | ✅ |
| No Server Needed | ✅ | ✅ |
| Memory Usage | ❌ High | ✅ Low |
| Backup/Restore | ⚠️ Manual | ✅ Built-in |

### Benefits:
- **Zero data loss:** ACID guarantees prevent corruption
- **Better performance:** Indexed queries, no full table scans
- **Concurrent safe:** Built-in locking mechanisms
- **Industry standard:** Battle-tested, reliable
- **Easy backup:** Single file, hot backup support
- **Still lightweight:** ~600KB library

---

## 📋 Migration Steps (When Ready)

### Phase 1: Preparation (1 hour)
1. Install `better-sqlite3` package
2. Create database schema
3. Write migration script (JSON → SQLite)
4. Test migration locally

### Phase 2: Migration (30 minutes)
1. Create backup of current JSON database
2. Stop PM2 application
3. Run migration script
4. Verify data integrity
5. Start application with SQLite

### Phase 3: Cleanup (15 minutes)
1. Monitor for issues
2. Keep JSON backup for 7 days
3. Remove old JSON code after stability confirmed

---

## 🔧 Implementation Code Snippet

### SQLite Schema
```sql
CREATE TABLE videos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    tmdb_id INTEGER,
    type TEXT DEFAULT 'movie',
    season INTEGER,
    episode INTEGER,
    torrent_magnet TEXT,
    torrent_hash TEXT,
    status TEXT DEFAULT 'queued',
    download_progress REAL DEFAULT 0,
    upload_progress REAL DEFAULT 0,
    file_path TEXT,
    file_size INTEGER,
    filemoon_id TEXT,
    filemoon_embed_url TEXT,
    filemoon_stream_url TEXT,
    seedbox_status TEXT,
    error_message TEXT,
    priority INTEGER DEFAULT 0,
    added_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_status ON videos(status);
CREATE INDEX idx_priority ON videos(priority DESC);
CREATE INDEX idx_tmdb_id ON videos(tmdb_id);
```

### Migration Script Outline
```javascript
import Database from 'better-sqlite3';
import { getAllVideos } from './src/database.js';

// 1. Read current JSON database
const videos = getAllVideos();

// 2. Create SQLite database
const db = new Database('server/database/videos.db');

// 3. Create schema
db.exec(schemaSQL);

// 4. Insert all videos
const insert = db.prepare(`INSERT INTO videos (...) VALUES (...)`);
const insertMany = db.transaction((videos) => {
  for (const video of videos) insert.run(video);
});

insertMany(videos);

// 5. Verify count matches
console.log(`Migrated ${videos.length} videos`);
```

---

## 🚀 Next Steps

### Option A: Stay with JSON (Current + Improvements)
**Pros:** No migration needed, improvements already implemented  
**Cons:** Still vulnerable to data loss, doesn't scale well  
**When:** If managing < 1,000 videos and prioritizing stability over features

### Option B: Migrate to SQLite (Recommended)
**Pros:** Eliminates data loss, better performance, industry standard  
**Cons:** Requires 2 hours of work, small risk during migration  
**When:** If planning to scale beyond 1,000 videos or need 100% reliability

---

## 💡 Recommendation

**Migrate to SQLite** within the next week because:

1. Current fixes reduce but don't eliminate data loss risk
2. SQLite is the industry standard for embedded databases
3. Migration is straightforward (2 hours total)
4. Future features (search, stats, analytics) will be much easier
5. You already lost 40 videos once - don't let it happen again

---

## 📞 Ready to Migrate?

Just say **"migrate to SQLite"** and I'll:
1. Create the full migration script
2. Test it locally
3. Deploy to VPS with zero downtime
4. Verify all data migrated correctly

Total time: ~2 hours  
Risk: Very low (we keep JSON backup)  
Benefit: Eliminate all database issues permanently






