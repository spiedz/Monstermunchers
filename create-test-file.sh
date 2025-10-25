#!/bin/bash
# Run this on your streaming server (46.62.199.210)

cat > /var/www/html/test-api.html << 'EOF'
<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>API Test</title>
<style>body{font-family:Arial;max-width:800px;margin:50px auto;padding:20px;background:#667eea;color:#fff}.container{background:#fff;color:#333;padding:30px;border-radius:15px}button{background:#667eea;color:#fff;border:none;padding:15px 30px;margin:10px;border-radius:8px;cursor:pointer;font-weight:bold}.result{margin-top:20px;padding:15px;border-radius:8px;font-family:monospace}.success{background:#d4edda;color:#155724}.error{background:#f8d7da;color:#721c24}</style>
</head><body><div class="container"><h1>🔍 API Test</h1>
<button onclick="test()">Test API</button><div id="r"></div></div>
<script>
async function test(){
const d=document.getElementById('r');
d.innerHTML='<div class="result">Testing...</div>';
try{
const res=await fetch('http://91.98.78.170:3001/api/public/movies');
const data=await res.json();
d.innerHTML='<div class="result success">✅ SUCCESS!<br>Movies: '+data.total+'<br>API works!</div>';
}catch(e){
const isCORS=e.toString().includes('CORS')||e.toString().includes('Failed to fetch');
if(isCORS){
d.innerHTML='<div class="result error">❌ CORS ERROR<br><br>FIX:<br>ssh root@91.98.78.170<br>cd ~/filemoon-uploader<br>nano src/public-api.js<br>Change: app.use(cors())<br>To: app.use(cors({origin:"*"}))<br>pm2 restart all</div>';
}else{
d.innerHTML='<div class="result error">❌ ERROR: '+e+'</div>';
}}}
</script></body></html>
EOF

echo "File created! Visit: http://your-domain.com/test-api.html"


