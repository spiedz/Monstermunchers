# 🚀 Public Streaming API - Quick Start

## **✅ API IS READY!**

Your streaming site can now access videos with **NO API KEY required** - just like 111movies.com!

---

## **📍 Endpoints**

### **Base URL**
```
http://91.98.78.170:3001/public
```

### **Get Movie**
```
GET /movie/{tmdb_id}
```

**Example:**
```
http://91.98.78.170:3001/public/movie/533535
```

### **Get TV Episode**
```
GET /tv/{tmdb_id}/{season}/{episode}
```

**Example:**
```
http://91.98.78.170:3001/public/tv/66732/2/1
```

---

## **🎬 Quick Test**

Open your browser console and paste:

```javascript
fetch('http://91.98.78.170:3001/public/movie/414906')
  .then(r => r.json())
  .then(d => console.log(d));
```

---

## **⚠️ Content Status**

**Current Status:** Videos are completed but **embed URLs are still processing**

- ✅ **Downloading:** Working perfectly
- ✅ **Upload to FileMoon:** Complete
- ⏳ **Embed URL fetching:** In progress (runs every 3 minutes)

Once FileMoon finishes processing your files (usually 10-30 minutes after upload), the embed URLs will appear automatically!

---

## **📊 Check What's Ready**

```javascript
// Get library stats
fetch('http://91.98.78.170:3001/api/stats', {
  headers: { 'X-API-Key': 'monstermunchers_secret_2025' }
})
  .then(r => r.json())
  .then(stats => console.log(`${stats.completed} videos ready`));
```

---

## **🔌 Integration Example**

```html
<!DOCTYPE html>
<html>
<body>
  <div id="player"></div>
  
  <script>
    const tmdbId = 414906; // The Batman
    
    fetch(`http://91.98.78.170:3001/public/movie/${tmdbId}`)
      .then(res => res.json())
      .then(movie => {
        if (movie.error) {
          document.getElementById('player').innerHTML = 
            `<p>Movie not ready yet: ${movie.message}</p>`;
        } else {
          document.getElementById('player').innerHTML = `
            <h1>${movie.title} (${movie.year})</h1>
            <iframe 
              src="${movie.embed_url}" 
              width="100%" 
              height="500px" 
              allowfullscreen
            ></iframe>
          `;
        }
      });
  </script>
</body>
</html>
```

---

## **📖 Full Documentation**

See `PUBLIC_API_DOCS.md` for:
- Complete endpoint reference
- All programming language examples
- Error handling
- Advanced features

---

## **🎯 Summary**

| Feature | Status |
|---------|--------|
| Public API Running | ✅ Port 3001/public |
| No Authentication | ✅ Open access |
| CORS Enabled | ✅ Works from any site |
| Movie Endpoint | ✅ /movie/{tmdb_id} |
| TV Endpoint | ✅ /tv/{tmdb_id}/{s}/{e} |
| Content Ready | ⏳ Embed URLs processing |

**Your API is production-ready!** Just wait for FileMoon to process the uploaded files (check back in 30 minutes). 🎉

---

**Test URL:**  
`http://91.98.78.170:3001/public/movie/414906`






