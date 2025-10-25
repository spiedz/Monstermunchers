#!/bin/bash
cd ~/filemoon-uploader

# Backup
cp src/public-api.js src/public-api.js.backup

# Replace CORS configuration
cat > /tmp/cors-fix.txt << 'EOF'
// Enable CORS for all origins with explicit headers
app.use(cors());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});
EOF

# Find line number with cors and replace it
LINE=$(grep -n "app.use(cors" src/public-api.js | head -1 | cut -d: -f1)
if [ ! -z "$LINE" ]; then
  # Delete the line and insert new content
  sed -i "${LINE}d" src/public-api.js
  sed -i "${LINE}r /tmp/cors-fix.txt" src/public-api.js
  echo "✅ CORS configuration updated!"
else
  echo "❌ Could not find CORS line"
  exit 1
fi

# Restart PM2
pm2 restart all
pm2 logs --lines 20

echo ""
echo "✅ Done! CORS should now work."
echo "Test from browser: fetch('http://91.98.78.170:3001/api/public/movies').then(r=>r.json()).then(console.log)"


