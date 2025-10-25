#!/bin/bash
# Install seedbox helper script on Ultra.cc seedbox

echo "📤 Uploading seedbox-helper.py to seedbox..."

# Upload the helper script
scp seedbox-helper.py spiedz@moon.usbx.me:~/seedbox-helper.py

# Make it executable
ssh spiedz@moon.usbx.me "chmod +x ~/seedbox-helper.py"

echo "✅ Helper script installed!"
echo ""
echo "Test it:"
echo "  ssh spiedz@moon.usbx.me"
echo "  python3 ~/seedbox-helper.py add 'magnet:?xt=urn:btih:TEST'"



