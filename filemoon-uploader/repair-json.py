#!/usr/bin/env python3
import json
import sys

filepath = '/root/filemoon-uploader/server/database/videos.json'

print(f"Reading {filepath}...")
with open(filepath, 'r') as f:
    data = f.read()

print(f"File size: {len(data)} bytes")

# Find last complete video entry
# Videos end with "}," or "}" before the final "]"
idx = data.rfind('"}')
print(f"Last '}}' found at position: {idx}")

if idx > 0:
    # Truncate to last complete entry and close array
    repaired = data[:idx+3] + '\n]'
    
    # Try to parse
    try:
        videos = json.loads(repaired)
        print(f"✅ SUCCESS! Recovered {len(videos)} videos")
        
        # Save repaired version
        with open(filepath, 'w') as f:
            f.write(repaired)
        print(f"💾 Saved repaired database")
        
    except json.JSONDecodeError as e:
        print(f"❌ Still invalid JSON: {e}")
        sys.exit(1)
else:
    print("❌ Could not find recovery point")
    sys.exit(1)



