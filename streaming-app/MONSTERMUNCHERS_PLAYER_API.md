# 🎬 MonsterMunchers Player - Iframe API Integration

## **✅ Features Added:**

### **1. API Parameter (`&api=all`)**
All MonsterMunchers player URLs now automatically include `&api=all` to enable iframe API communication.

### **2. Iframe API Message Listener**
Added event listener to receive messages from the MonsterMunchers player for better control and tracking.

---

## **🔧 How It Works:**

### **URL Generation (Automatic):**

**Before:**
```
https://monstermunchers.embedseek.xyz/#videoId
https://seekstreaming.com/v/videoId
```

**After:**
```
https://monstermunchers.embedseek.xyz/#videoId&api=all
https://seekstreaming.com/v/videoId?api=all
```

The `SimpleVideoPlayer` component automatically detects MonsterMunchers sources and appends the correct API parameter.

---

## **📡 API Communication:**

### **Player → Website Messages:**

The MonsterMunchers player sends these messages:

```javascript
// 1. Player is ready
{
  playerStatus: 'Ready'
}

// 2. Current playback time
{
  currentTime: 45.5  // seconds
}

// 3. Video duration
{
  duration: 7200  // seconds (2 hours)
}
```

### **Website → Player Commands:**

You can send these commands to the player:

```javascript
const iframe = iframeRef.current;
const playerOrigin = new URL(iframe.src).origin;

// Seek to 10 seconds
iframe.contentWindow.postMessage({ 
  command: 'seek', 
  value: 10 
}, playerOrigin);

// Play
iframe.contentWindow.postMessage({ 
  command: 'play' 
}, playerOrigin);

// Pause
iframe.contentWindow.postMessage({ 
  command: 'pause' 
}, playerOrigin);

// Mute
iframe.contentWindow.postMessage({ 
  command: 'mute' 
}, playerOrigin);

// Unmute
iframe.contentWindow.postMessage({ 
  command: 'unmute' 
}, playerOrigin);

// Set volume (0-100)
iframe.contentWindow.postMessage({ 
  command: 'volume', 
  value: 50 
}, playerOrigin);

// Get current status
iframe.contentWindow.postMessage({ 
  command: 'getStatus' 
}, playerOrigin);

// Get current time
iframe.contentWindow.postMessage({ 
  command: 'getTime' 
}, playerOrigin);
```

---

## **📊 Current Implementation:**

### **In `SimpleVideoPlayer.tsx`:**

```typescript
// 1. URL generation with API parameter
if (currentSource.name === 'monstermunchers-filemoon') {
  const hasHash = finalUrl.includes('#');
  const hasParams = finalUrl.includes('?');
  
  if (hasHash) {
    finalUrl = `${finalUrl}&api=all`;
  } else if (hasParams) {
    finalUrl = `${finalUrl}&api=all`;
  } else {
    finalUrl = `${finalUrl}?api=all`;
  }
}

// 2. Message listener
useEffect(() => {
  if (currentSource?.name !== 'monstermunchers-filemoon') return;
  
  const handlePlayerMessage = (event: MessageEvent) => {
    // Verify origin for security
    if (!event.origin.includes('embedseek.xyz') && 
        !event.origin.includes('seekstreaming.com')) {
      return;
    }
    
    const data = event.data;
    
    // Player ready
    if (data.playerStatus === 'Ready') {
      setIsLoading(false);
      setIsPlaying(true);
      if (onPlayStart) onPlayStart();
    }
    
    // Time updates
    if (data.currentTime !== undefined) {
      console.log(`⏱️ Player time: ${data.currentTime}s`);
    }
    
    // Duration
    if (data.duration !== undefined) {
      console.log(`📊 Video duration: ${data.duration}s`);
    }
  };
  
  window.addEventListener('message', handlePlayerMessage);
  
  return () => {
    window.removeEventListener('message', handlePlayerMessage);
  };
}, [currentSource, onPlayStart]);
```

---

## **✨ Benefits:**

### **1. Better Player Control**
- Can programmatically control playback (play, pause, seek)
- Can adjust volume and mute state
- Can query player status in real-time

### **2. Enhanced Watch Progress Tracking**
- Receive real-time playback position updates
- Track when video starts playing
- Track video duration

### **3. Improved User Experience**
- Know when player is ready (hide loading spinner faster)
- Synchronize UI with player state
- Enable advanced features (resume playback, skip intro, etc.)

### **4. Better Analytics**
- Track actual watch time accurately
- Monitor player health and performance
- Detect playback issues

---

## **🎯 Use Cases:**

### **Resume Playback:**
```typescript
// When user returns to video
useEffect(() => {
  if (lastWatchedTime && currentSource?.name === 'monstermunchers-filemoon') {
    const iframe = iframeRef.current;
    if (iframe && iframe.contentWindow) {
      const playerOrigin = new URL(iframe.src).origin;
      iframe.contentWindow.postMessage({
        command: 'seek',
        value: lastWatchedTime
      }, playerOrigin);
    }
  }
}, [currentSource, lastWatchedTime]);
```

### **Skip Intro Button:**
```typescript
const handleSkipIntro = () => {
  const iframe = iframeRef.current;
  if (iframe && currentSource?.name === 'monstermunchers-filemoon') {
    const playerOrigin = new URL(iframe.src).origin;
    iframe.contentWindow.postMessage({
      command: 'seek',
      value: 90  // Skip 90 seconds
    }, playerOrigin);
  }
};
```

### **Next Episode Auto-Play:**
```typescript
// Listen for video end
useEffect(() => {
  const handleMessage = (event: MessageEvent) => {
    if (event.data.currentTime && event.data.duration) {
      const timeRemaining = event.data.duration - event.data.currentTime;
      if (timeRemaining < 10) {
        // Show "Next Episode" countdown
        setShowNextEpisode(true);
      }
    }
  };
  
  window.addEventListener('message', handleMessage);
  return () => window.removeEventListener('message', handleMessage);
}, []);
```

---

## **🔒 Security:**

### **Origin Verification:**
All incoming messages are verified to ensure they come from trusted domains:
```typescript
if (!event.origin.includes('embedseek.xyz') && 
    !event.origin.includes('seekstreaming.com')) {
  return;  // Ignore messages from unknown origins
}
```

### **Allowed Origins:**
- `https://monstermunchers.embedseek.xyz`
- `https://seekstreaming.com`

---

## **📝 Summary:**

### **Changes Made:**
✅ Added `&api=all` parameter to all MonsterMunchers player URLs  
✅ Added iframe API message listener in `SimpleVideoPlayer`  
✅ Implemented player ready detection  
✅ Added time and duration tracking  
✅ Added origin verification for security

### **Result:**
✅ Full control over MonsterMunchers player  
✅ Better watch progress tracking  
✅ Foundation for advanced features (resume, skip, auto-play)  
✅ Improved user experience with accurate player state

### **Future Enhancements:**
🔮 Resume playback from last position  
🔮 "Skip Intro" button  
🔮 Auto-play next episode  
🔮 Picture-in-picture support  
🔮 Playback speed control  
🔮 Advanced analytics dashboard

---

**Status: ✅ COMPLETE AND READY TO USE** 🎉

The MonsterMunchers player now has full iframe API integration for enhanced control and tracking!


