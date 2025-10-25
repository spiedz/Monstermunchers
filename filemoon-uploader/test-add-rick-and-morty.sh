#!/bin/bash
# Quick test script to add Rick and Morty S08E01

curl -X POST http://localhost:3001/api/videos \
  -H "X-API-Key: monstermunchers_secret_2025" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Rick and Morty",
    "type": "series",
    "season": 8,
    "episode": 1,
    "year": 2024,
    "priority": 10,
    "searchTitle": "Rick and Morty S08E01"
  }'




