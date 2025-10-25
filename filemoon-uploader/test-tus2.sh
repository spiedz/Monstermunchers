#!/bin/bash
# Test SeekStreaming Tus upload with token as query param

# Get credentials
RESPONSE=$(curl -s -H 'api-token: 65a98599584477089deab199' https://seekstreaming.com/api/v1/video/upload)
TUS_URL=$(echo "$RESPONSE" | grep -o '"tusUrl":"[^"]*"' | cut -d'"' -f4 | sed 's/\\//g')
TOKEN=$(echo "$RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

echo "Test 1: Token in Authorization header"
curl -s -X POST "$TUS_URL" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Tus-Resumable: 1.0.0" \
  -H "Upload-Length: 1000000" \
  -H "Upload-Metadata: filename dGVzdC52aWRlby5ta3Y=" \
  -H "Content-Length: 0"
echo ""
echo ""

echo "Test 2: Token as query parameter"
curl -s -X POST "${TUS_URL}?token=${TOKEN}" \
  -H "Tus-Resumable: 1.0.0" \
  -H "Upload-Length: 1000000" \
  -H "Upload-Metadata: filename dGVzdC52aWRlby5ta3Y=" \
  -H "Content-Length: 0"
echo ""
echo ""

echo "Test 3: Token in X-Auth-Token header"
curl -s -X POST "$TUS_URL" \
  -H "X-Auth-Token: $TOKEN" \
  -H "Tus-Resumable: 1.0.0" \
  -H "Upload-Length: 1000000" \
  -H "Upload-Metadata: filename dGVzdC52aWRlby5ta3Y=" \
  -H "Content-Length: 0"




