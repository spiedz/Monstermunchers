#!/usr/bin/env python3
"""
Test direct upload API
"""

import requests
import json

def test_direct_upload():
    # Test direct upload API with a Breaking Bad S05 episode
    api_url = 'http://localhost:3001/api/upload'
    payload = {
        'videoId': 3839,  # Breaking Bad S05 S05E07
        'filePath': '/root/filemoon-uploader/server/season-packs/Breaking Bad S05 1080p BluRay AV1 Opus [AV1D]/Breaking Bad S05 07.mkv',
        'title': 'Breaking Bad S05 S05E07'
    }
    
    try:
        response = requests.post(api_url, json=payload, timeout=10)
        print(f'Response status: {response.status_code}')
        print(f'Response: {response.text}')
    except Exception as e:
        print(f'Error: {e}')

if __name__ == "__main__":
    test_direct_upload()


