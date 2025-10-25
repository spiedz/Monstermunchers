# 🔧 Enable Public Torrent Seeding on Your Seedbox

## ⚠️ **IMPORTANT: Required for Seedbox to Work!**

By default, Ultra.cc **stops public torrents after download** to prevent disk IO abuse. You need to enable public torrent seeding for our automation to work!

---

## 🛠️ **How to Enable (Takes 30 seconds)**

### Method 1: Via SSH (Recommended)

```bash
# 1. SSH into your SEEDBOX (not your VPS!)
ssh spiedz@moon.usbx.me
# Password: &&Mike0989__

# 2. Run this command:
app-rtorrent restart --remove-pubscript

# 3. Confirm it's enabled:
# The command will restart rTorrent and remove the auto-stop script

# 4. Exit:
exit
```

### Method 2: Via ruTorrent Web Interface

Ultra.cc might also have a setting in the web interface, but SSH is faster.

---

## ✅ **What This Does**

**Before:**
```
Seedbox downloads public torrent
→ Automatically stops seeding
→ File stays in downloads folder
→ Our system can't detect it (looks incomplete)
```

**After:**
```
Seedbox downloads public torrent  
→ Keeps seeding (normal behavior)
→ File available in downloads folder
→ Our system detects it and transfers to VPS ✅
```

---

## 📋 **Run This Command NOW**

From your Windows PowerShell or Command Prompt:

```bash
ssh spiedz@moon.usbx.me
# Password: &&Mike0989__

# Once logged in:
app-rtorrent restart --remove-pubscript

# Wait ~10 seconds for restart

# Exit:
exit
```

---

## ⚡ **After Enabling**

Your seedbox will:
- ✅ Download torrents normally
- ✅ Keep seeding (good for ratios!)
- ✅ Work with our automation
- ✅ Allow file transfer to VPS

---

**Once you've run this command, tell me "done" and I'll continue with the integration!** 🚀



