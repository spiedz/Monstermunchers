#!/bin/bash
# Test X-Auth-Token header with verbose output

RESPONSE=$(curl -s -H 'api-token: 65a98599584477089deab199' https://seekstreaming.com/api/v1/video/upload)
TUS_URL=$(echo "$RESPONSE" | grep -o '"tusUrl":"[^"]*"' | cut -d'"' -f4 | sed 's/\\//g')
TOKEN=$(echo "$RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

echo "Testing X-Auth-Token header..."
curl -i -X POST "$TUS_URL" \
  -H "X-Auth-Token: $TOKEN" \
  -H "Tus-Resumable: 1.0.0" \
  -H "Upload-Length: 1000000" \
  -H "Upload-Metadata: filename dGVzdC52aWRlby5ta3Y=,filetype dmlkZW8vbXA0" \
  -H "Content-Length: 0"




