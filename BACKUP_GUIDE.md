# 📦 MonsterMunchers Backup Guide

This guide covers all backup options for your MonsterMunchers project.

---

## 🎯 Option 1: Git + GitHub (RECOMMENDED) ⭐

**Why this is best:**
- ✅ Tracks every change with full history
- ✅ Free cloud backup
- ✅ Easy to restore any previous version
- ✅ Industry standard for developers
- ✅ Enables collaboration

**Setup:**
1. Create free GitHub account: https://github.com
2. Create new repository (can be private)
3. Run these commands in your project folder:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin YOUR_GITHUB_REPO_URL
   git push -u origin main
   ```

**Daily usage:**
```bash
git add .
git commit -m "Description of changes"
git push
```

---

## 💾 Option 2: Automated ZIP Backups

**Quick Backup (Manual):**
```powershell
.\create-backup.ps1
```

This creates a timestamped ZIP file in `C:\Users\marci\Desktop\MonsterMunchers_Backups\`

**Features:**
- ✅ Excludes node_modules and build folders (saves space)
- ✅ Timestamps each backup
- ✅ Auto-deletes backups older than 30 days
- ✅ Shows backup size and list

---

## ⏰ Option 3: Automated Daily Backups

**One-time setup:**
```powershell
.\setup-auto-backup.ps1
```

This creates a Windows scheduled task t hat runs automatically every day at 2 AM.

**Manage the task:**
- Open Task Scheduler: Press `Win+R`, type `taskschd.msc`
- Find: "MonsterMunchers_Daily_Backup"
- You can change the time, disable, or delete the task

---

## ☁️ Option 4: Cloud Storage (OneDrive/Google Drive)

**Free options:**
- **OneDrive**: 5GB free (built into Windows)
- **Google Drive**: 15GB free
- **Dropbox**: 2GB free

**Setup:**
1. Install the cloud storage app
2. Move or copy your project to the synced folder
3. OR: Use the backup scripts to save backups to the cloud folder

**Example for OneDrive:**
Edit `create-backup.ps1` and change:
```powershell
$backupPath = "C:\Users\marci\OneDrive\MonsterMunchers_Backups"
```

---

## 📊 Backup Comparison

| Method | Space Used | Auto | History | Cloud | Cost |
|--------|-----------|------|---------|-------|------|
| **Git + GitHub** | Small | ✅ (with push) | ✅ Full | ✅ | FREE |
| **ZIP Backups** | Medium | ⚠️ (if scheduled) | ❌ | ❌ | FREE |
| **Cloud Sync** | Medium | ✅ | ⚠️ (versions) | ✅ | FREE* |

*Free tiers have storage limits

---

## 💡 Best Practice (Recommended)

**Use BOTH Git + Manual Backups:**
1. **Git/GitHub** for daily development and version control
2. **ZIP backups** once a week or before major changes as extra safety

This gives you:
- Version control for development
- Additional backup layer
- Protection against account issues

---

## 🚨 Important Files to Backup

Your backups should include:
- ✅ All source code (`src/`, `public/`)
- ✅ Configuration files (`package.json`, `.env.example`)
- ✅ Documentation files (`*.md`)
- ✅ Scripts (`*.sh`, `*.ps1`, `*.bat`)

**Exclude these (can be regenerated):**
- ❌ `node_modules/` - Run `npm install` to restore
- ❌ `build/` - Run `npm run build` to restore
- ❌ `*.log` files
- ❌ Database lock files (`*.db-shm`, `*.db-wal`)

---

## 🔄 How to Restore from Backup

**From Git:**
```bash
git clone YOUR_GITHUB_REPO_URL
cd MonsterMunchers
npm install
```

**From ZIP:**
1. Extract the ZIP file
2. Open terminal in extracted folder
3. Run: `npm install`
4. Run: `npm run build` (if needed)

---

## 📝 Backup Schedule Recommendation

- **Daily**: Git commits and pushes
- **Weekly**: Manual ZIP backup
- **Before major changes**: Both Git commit + ZIP backup
- **Monthly**: Verify backups are working

---

## ❓ Questions?

If you need help setting up any of these backup methods, just ask!






















