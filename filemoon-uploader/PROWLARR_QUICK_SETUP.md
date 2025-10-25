# 🚀 Prowlarr Quick Setup - Complete This Now!

## **✅ Status: App is Ready for Prowlarr!**

Your FileMoon Uploader app is **already configured** to use Prowlarr:
- ✅ Config updated
- ✅ Code updated  
- ✅ Environment variables set
- ✅ Service restarted

**BUT**: You need to **add indexers** in Prowlarr!

---

## **🎯 Add These 7 Indexers (5 Minutes)**

### **Login to Prowlarr:**
```
URL: https://spiedz.moon.usbx.me/prowlarr
Username: spiedz
Password: Mike0989__
```

### **Add These Indexers (Click Each One):**

1. **TorrentGalaxyClone** ⭐
   - Click "TorrentGalaxyClone" in the list
   - Click "Add"
   - Click "Test" (should pass)
   - Click "Save"

2. **1337x** ⭐
   - Same process: Add → Test → Save

3. **The Pirate Bay** ⭐
   - Add → Leave all settings default → Test → Save

4. **YTS**
   - Add → Test → Save

5. **LimeTorrents**
   - Add → Test → Save

6. **TorrentDownload**
   - Add → Test → Save

7. **Torrent Downloads**
   - Add → Test → Save

---

## **⚙️ Settings for Each:**

When adding indexers, use these settings:

```
Enable: ✅ Checked
Sync Profile: Standard
Base URL: (use default)
Seed Ratio: (leave empty)
Tags: (leave empty)
```

**Always click "Test" before "Save"!**

---

## **🔍 Test Your Setup:**

After adding indexers, test from your local machine:

```powershell
# Test Prowlarr connection
ssh root@91.98.78.170 "cd /root/filemoon-uploader && node test-prowlarr.js"
```

### **Expected Output:**
```
🎯 Active Indexer: Prowlarr ✅
✅ Connection successful!
   Indexer: Prowlarr
   Total indexers: 7
   Configured indexers: 7
   Active indexers: TorrentGalaxyClone, 1337x, The Pirate Bay, YTS, LimeTorrents
   
🔍 Testing search for "Inception 2010"...
✅ Search successful!
   Found 95 results
   Top result: Inception (2010) 1080p BluRay x264
   Seeders: 245
```

---

## **📊 Why You Need to Add Indexers:**

Prowlarr is just a **manager** - it doesn't come with indexers pre-installed.

Think of it like this:
- **Jackett:** Came with indexers already configured on your seedbox
- **Prowlarr:** Fresh install, needs you to add indexers manually

---

## **🎯 Quick Checklist:**

```
✅ 1. Login to Prowlarr (https://spiedz.moon.usbx.me/prowlarr)
✅ 2. Add TorrentGalaxyClone (Test → Save)
✅ 3. Add 1337x (Test → Save)
✅ 4. Add The Pirate Bay (Test → Save)  
✅ 5. Add YTS (Test → Save)
✅ 6. Add LimeTorrents (Test → Save)
✅ 7. Add TorrentDownload (Test → Save)
✅ 8. Add Torrent Downloads (Test → Save)
✅ 9. Run test script to verify
✅ 10. Done!
```

---

## **🔧 After Adding Indexers:**

Your next download will automatically use Prowlarr!

You'll see in the logs:
```
🔍 Searching Prowlarr for: "Inception 2010"
📡 Prowlarr URL: https://spiedz.moon.usbx.me/prowlarr
✅ Found 95 results from Prowlarr
```

---

## **💡 Pro Tip:**

After 1 week, check Prowlarr stats:
- Go to **Stats** tab
- See which indexers find the most content
- Remove slow/failing ones

---

## **🆘 Troubleshooting:**

### **"Indexer test failed":**
- The indexer might be down
- Skip it and try another one
- You only need 5-7 working indexers

### **"Still getting 404 error":**
- Make sure you clicked "Save" for each indexer
- Check that at least 1 indexer shows as "Enabled"

---

## **✅ You're Almost Done!**

Just add those 7 indexers and you'll have:
- ✅ 3x faster searches
- ✅ Auto health checks
- ✅ Better quality results
- ✅ Modern indexer manager

**Time to complete: 5 minutes**

Go add them now! 🚀




