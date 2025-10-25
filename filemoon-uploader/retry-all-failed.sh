#!/bin/bash
# * Retry all failed videos
# * Resets all failed videos back to 'queued' status

echo "🔄 Retrying all failed videos..."

# * Get API_SECRET from .env
API_SECRET=$(grep API_SECRET /root/filemoon-uploader/.env | cut -d'=' -f2)

RESPONSE=$(curl -s -X POST http://localhost:3001/api/videos/retry-all-failed -H "x-api-key: $API_SECRET")

echo "$RESPONSE" | jq '.' 2>/dev/null || echo "$RESPONSE"

echo ""
echo "✅ Done! Check stats:"
curl -s http://localhost:3001/api/stats | jq '.failed, .queued'

