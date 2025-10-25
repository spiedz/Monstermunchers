#!/usr/bin/env python3
import requests

url = "https://api.themoviedb.org/3/discover/movie"
params = {
    "api_key": "87c9faf23ab25ddb9721b7f23f0c2579",
    "sort_by": "popularity.desc",
    "page": 1,
    "vote_average.gte": 6.0,
    "vote_count.gte": 500,
    "include_adult": False,
    "with_original_language": "en"
}

response = requests.get(url, params=params)
data = response.json()
print("Top 10 popular movies from TMDB:")
for i, movie in enumerate(data["results"][:10], 1):
    print(f"{i}. {movie['title']} (ID: {movie['id']}, Rating: {movie['vote_average']}, Votes: {movie['vote_count']})")