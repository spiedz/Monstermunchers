#!/usr/bin/env python3
"""
Seedbox Helper Script
Runs ON the seedbox, communicates with rtorrent via SCGI socket
"""

import sys
import xmlrpc.client

# Connect to rtorrent via SCGI socket
class RTorrentClient:
    def __init__(self, socket_path='~/.config/rtorrent/socket'):
        # Expand home directory
        import os
        socket_path = os.path.expanduser(socket_path)
        self.client = xmlrpc.client.ServerProxy(f'scgi://{socket_path}')
    
    def add_magnet(self, magnet_url):
        """Add torrent via magnet link"""
        try:
            self.client.load.start('', magnet_url)
            return True
        except Exception as e:
            print(f"Error: {e}", file=sys.stderr)
            return False
    
    def list_torrents(self):
        """List all torrents"""
        try:
            return self.client.download_list('')
        except Exception as e:
            print(f"Error: {e}", file=sys.stderr)
            return []
    
    def is_complete(self, info_hash):
        """Check if torrent is complete"""
        try:
            return self.client.d.complete(info_hash.upper()) == 1
        except Exception as e:
            return False
    
    def get_path(self, info_hash):
        """Get torrent file path"""
        try:
            return self.client.d.base_path(info_hash.upper())
        except Exception as e:
            return None

if __name__ == '__main__':
    if len(sys.argv) < 3:
        print("Usage: python3 seedbox-helper.py <command> <args>")
        print("Commands:")
        print("  add <magnet_url>")
        print("  check <info_hash>")
        print("  path <info_hash>")
        sys.exit(1)
    
    command = sys.argv[1]
    client = RTorrentClient()
    
    if command == 'add':
        magnet = sys.argv[2]
        if client.add_magnet(magnet):
            print("OK")
        else:
            sys.exit(1)
    
    elif command == 'check':
        hash = sys.argv[2]
        if client.is_complete(hash):
            print("COMPLETE")
        else:
            print("DOWNLOADING")
    
    elif command == 'path':
        hash = sys.argv[2]
        path = client.get_path(hash)
        if path:
            print(path)
        else:
            sys.exit(1)



