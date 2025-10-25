#!/usr/bin/env python3
import json
import os

backup_file = '/root/filemoon-uploader/server/database/videos-corrupted-backup.json'
target_file = '/root/filemoon-uploader/server/database/videos.json'

print(f"Reading backup: {backup_file}")
with open(backup_file, 'r') as f:
    data = f.read()

print(f"Original size: {len(data)} bytes")

# Find last complete entry ending with "},
idx = data.rfind('"},')
if idx == -1:
    print("No comma version found, trying without comma")
    idx = data.rfind('}')
    if idx > 0:
        repaired = data[:idx+1] + '\n]'
    else:
        print("ERROR: Could not find recovery point")
        exit(1)
else:
    repaired = data[:idx+2] + '\n  }\n]'

# Validate
try:
    videos = json.loads(repaired)
    print(f"✅ SUCCESS! Recovered {len(videos)} videos")
    
    # Show some examples
    if len(videos) > 0:
        print(f"First video: ID={videos[0]['id']}, Title={videos[0]['title']}")
        print(f"Last video: ID={videos[-1]['id']}, Title={videos[-1]['title']}")
    
    # Save
    with open(target_file, 'w') as f:
        f.write(repaired)
    print(f"💾 Saved to: {target_file}")
    
except json.JSONDecodeError as e:
    print(f"❌ Still invalid: {e}")
    print(f"Last 200 chars: {repaired[-200:]}")
    exit(1)



