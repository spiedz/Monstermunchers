#!/bin/bash
# Test SeekStreaming Tus upload

# Get credentials
RESPONSE=$(curl -s -H 'api-token: 65a98599584477089deab199' https://seekstreaming.com/api/v1/video/upload)
TUS_URL=$(echo "$RESPONSE" | grep -o '"tusUrl":"[^"]*"' | cut -d'"' -f4 | sed 's/\\//g')
TOKEN=$(echo "$RESPONSE" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

echo "Tus URL: $TUS_URL"
echo "Token: ${TOKEN:0:20}..."
echo ""
echo "Testing Tus upload creation..."
echo ""

# Test Tus upload
curl -s -X POST "$TUS_URL" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Tus-Resumable: 1.0.0" \
  -H "Upload-Length: 1000000" \
  -H "Upload-Metadata: filename dGVzdC52aWRlby5ta3Y=" \
  -H "Content-Length: 0" \
  -w "\n\nHTTP Status: %{http_code}\n"

