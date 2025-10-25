# 🔍 Ultra.cc Seedbox SSH Access Analysis

## **Current Plan Analysis**

Based on your seedbox URL (`spiedz.moon.usbx.me`), you're on an **ultra.cc seedbox**.

---

## **Which Plans Have SSH Access?**

### ❌ **Basic HDD Plans (No SSH)**
- Essential (€4.95/mo) - 1TB - **SFTP only**
- Spirit (€8.75/mo) - 2TB - **SFTP only**
- Eagle (€12.05/mo) - 3TB - **SFTP only**

### ✅ **App Vault Plans (SSH Included)**
- Vault Lite (€16.95/mo) - 6TB - **✅ SSH + App hosting**
- Vault Basic (€21.95/mo) - 8TB - **✅ SSH + App hosting**
- Vault Pro (€31.95/mo) - 12TB - **✅ SSH + App hosting** ⭐ Recommended
- Vault Prime (€41.95/mo) - 16TB - **✅ SSH + App hosting**
- Vault Ultra (€56.95/mo) - 22TB - **✅ SSH + App hosting**

### ✅ **Tank Streaming Plans (SSH Included)**
- Scorpion (€13.95/mo) - 3TB - **✅ SSH + Plex/Jellyfin**
- Sabra (€16.45/mo) - 4TB - **✅ SSH + Plex/Jellyfin**
- Panzer (€24.75/mo) - 6TB - **✅ SSH + Plex/Jellyfin**

### ✅ **NVMe Plans (SSH Included + FAST)**
- Tomcat (€17.95/mo) - 950GB NVMe - **✅ SSH + Ultra-fast**
- Raptor (€29.95/mo) - 1.9TB NVMe - **✅ SSH + Ultra-fast**

---

## **Cost-Benefit Analysis for Student Budget**

### **Option 1: Cheapest SSH-Enabled Plan**
**Scorpion (€13.95/mo)** - Tank Streaming
- **Cost increase:** ~€9/mo more than Essential
- **Benefits:**
  - ✅ SSH access → Direct upload possible
  - ✅ 3TB storage (vs 1TB)
  - ✅ 8TB monthly upload (vs 2TB)
  - ⚡ Save 5-10 min per video
  
**Worth it if:** You're processing 20+ videos/month

### **Option 2: Best Value SSH Plan**
**Vault Lite (€16.95/mo)** - App Vault
- **Cost increase:** ~€12/mo more than Essential
- **Benefits:**
  - ✅ SSH access + Custom apps
  - ✅ 6TB storage (2x Scorpion)
  - ✅ 12TB monthly upload
  - ✅ Can run Node.js scripts directly
  
**Worth it if:** You need more storage + flexibility

### **Option 3: NVME Speed Boost**
**Tomcat (€17.95/mo)** - NVMe
- **Cost increase:** ~€13/mo more
- **Benefits:**
  - ✅ SSH access
  - ✅ **NVMe = 10x faster disk**
  - ✅ 15TB monthly upload
  - ⚡ Lightning fast torrent seeding
  
**Worth it if:** Speed is your priority

---

## **Alternative: FREE Optimization (Do This First!)**

**Before upgrading, try this:**

### 🎯 **Optimize Your Current Setup (€0)**

1. **Clean up Jackett indexers** (5 minutes)
   - Remove slow/dead indexers
   - Keep only 5-7 fast ones
   - **Result:** 2x faster searches

2. **Current system works fine!**
   - Your VPS handles the workflow
   - Just needs Jackett optimization
   - **Costs nothing**

---

## **📊 Time Savings Calculation**

### With Direct Upload (SSH Required):
```
Current:  Torrent→Seedbox(30m) + Seedbox→VPS(5m) + VPS→Seek(15m) = 50min
Direct:   Torrent→Seedbox(30m) + Seedbox→Seek(15m) = 45min
Savings:  5 minutes per video
```

### Monthly Impact:
- **10 videos/month:** Save 50 minutes → **€13.95/mo = €16.75/hour saved**
- **50 videos/month:** Save 4 hours → **€13.95/mo = €3.49/hour saved** ✅ Worth it!
- **100 videos/month:** Save 8 hours → **€13.95/mo = €1.74/hour saved** ✅ Great value!

---

## **💡 My Recommendation for Student Budget:**

### **SHORT TERM (Do Now - FREE):**
1. ✅ **Optimize Jackett** - Remove slow indexers
2. ✅ **Keep current seedbox** - It works fine!
3. ✅ **Save €13.95/mo** for now

### **LONG TERM (When Processing 50+ Videos/Month):**
Consider upgrading to:
- **Scorpion (€13.95/mo)** if on tight budget
- **Vault Lite (€16.95/mo)** if you want more storage

---

## **🎯 Bottom Line:**

**Your current setup is perfectly fine!** 

The **real bottleneck** is Jackett indexers (18s searches with 52% failures), not the VPS transfer step.

**Optimize Jackett first (FREE), then decide if you need SSH later.**

---

## **Decision Matrix:**

| Scenario | Recommendation | Cost |
|----------|---------------|------|
| <20 videos/month | Keep current plan + optimize Jackett | **€0** ✅ |
| 20-50 videos/month | Scorpion (€13.95) if speed matters | **€108/year** |
| 50+ videos/month | Scorpion/Vault Lite - good ROI | **€108-204/year** |
| Need max speed | Tomcat NVMe (€17.95) | **€215/year** |

**For a student: I recommend staying on your current plan and optimizing Jackett! 🎓**






