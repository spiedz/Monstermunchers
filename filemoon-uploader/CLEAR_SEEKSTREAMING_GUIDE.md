# 🗑️ Clear SeekStreaming Content Guide

## Overview

This guide explains how to delete all videos from your SeekStreaming account.

---

## ⚠️ Prerequisites

1. **SeekStreaming API Token** must be set in your `.env` file:
   ```bash
   SEEKSTREAMING_API_TOKEN=your_api_token_here
   ```

2. Make sure you have the `axios` and `chalk` packages installed (already included in package.json)

---

## 🚀 How to Clear All Videos

### Option 1: Run the Script Directly

```bash
# On your VPS
cd /root/filemoon-uploader
node clear-seekstreaming.js
```

### Option 2: Run via SSH from Windows

```powershell
# From your Windows machine
ssh root@91.98.78.170 "cd /root/filemoon-uploader && node clear-seekstreaming.js"
```

---

## 📊 What the Script Does

1. **Fetches all videos** from SeekStreaming (paginated)
2. **Displays a 5-second warning** - Press `Ctrl+C` to cancel
3. **Deletes videos in batches** of 50 (to avoid API rate limits)
4. **Shows progress** for each batch
5. **Displays a summary** of deleted/failed videos

---

## 📝 Example Output

```
⚠️  WARNING: This will delete ALL videos from SeekStreaming!
⚠️  Press Ctrl+C within 5 seconds to cancel...

🚀 Starting deletion process...

📥 Fetching all videos from SeekStreaming...
  Page 1: Found 200 videos (Total: 200)
  Page 2: Found 150 videos (Total: 350)
✅ Found 350 total videos

🗑️  Deleting 350 videos in 7 batches...

  Batch 1/7: Deleting 50 videos...
  ✅ Batch 1 deleted successfully
  ⏳ Waiting 2s before next batch...

  Batch 2/7: Deleting 50 videos...
  ✅ Batch 2 deleted successfully
  ...

==================================================
✅ Successfully deleted: 350 videos
==================================================

🎉 Deletion complete!
```

---

## 🔧 Configuration

You can modify these values in `clear-seekstreaming.js`:

```javascript
const BATCH_SIZE = 50;              // Videos per batch
const DELAY_BETWEEN_BATCHES = 2000; // 2 seconds delay
```

---

## ⚠️ Important Notes

1. **This action is IRREVERSIBLE** - All videos will be permanently deleted
2. The script waits 5 seconds before starting to give you time to cancel
3. Videos are deleted in batches to avoid overwhelming the API
4. If a batch fails, the script continues with the next batch
5. The script respects API rate limits with automatic delays

---

## 🛡️ Safety Features

- ✅ 5-second warning before execution
- ✅ Batch processing to prevent API overload
- ✅ Automatic delays between batches
- ✅ Detailed progress reporting
- ✅ Error handling for failed batches
- ✅ Final summary with success/failure counts

---

## 📚 Troubleshooting

### Error: "SEEKSTREAMING_API_TOKEN not found"
**Solution:** Add your API token to the `.env` file:
```bash
echo 'SEEKSTREAMING_API_TOKEN=your_token_here' >> .env
```

### Error: "api-token" header is missing
**Solution:** Verify your API token is correct in the `.env` file

### Error: Rate limit exceeded (429)
**Solution:** Increase `DELAY_BETWEEN_BATCHES` in the script (e.g., `5000` for 5 seconds)

---

## 🔄 After Clearing

After running this script:
1. All videos on SeekStreaming will be deleted
2. Your local database will still contain the video records
3. You can continue uploading new videos normally
4. The system will start fresh with SeekStreaming

---

## 📞 Need Help?

If you encounter issues:
1. Check the error message in the console
2. Verify your API token is correct
3. Ensure you have internet connectivity
4. Check SeekStreaming's API status

---

**Created:** October 11, 2025  
**Purpose:** Clean SeekStreaming account for fresh start


