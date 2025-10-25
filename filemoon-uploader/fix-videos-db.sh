#!/bin/bash
cd /root/filemoon-uploader/server/database
cp videos.json videos-broken-backup.json
echo "Repairing videos.json..."
node -e "const fs=require('fs'); let d=fs.readFileSync('videos.json','utf8'); let i=d.lastIndexOf(JSON.stringify('}'));  if(i>0){d=d.substring(0,i+2)+'\n]'; fs.writeFileSync('videos.json',d); const v=JSON.parse(d); console.log('OK:',v.length);}"



