Mapple
Documentation
Ctrl
K
...
Toggle theme

Embed API Docs
Endpoints
4K Sources
Implementation
Customization
Events & Progress Tracking
Watch Party
Docs
Getting Started
Endpoints
Embed API Endpoints
Learn how to embed movies and TV shows using the Mapple Player API endpoints.

Movie Embed
Endpoint


https://mappletv.uk/watch/movie/{id}?autoPlay=true
Required Parameters

{id}: Movie identifier from IMDB or TMDB
Optional Parameters

title: Controls whether the media title is displayed
poster: Determines if the poster image is shown
autoPlay: Controls whether the media starts playing automatically
startAt: Starts the video at the specified time in seconds
theme: Changes the player's color (hex code format)
Examples


mappletv.uk/watch/movie/1084199
mappletv.uk/watch/movie/1084199?theme=16A085
TV Show Embed
Endpoint


https://mappletv.uk/watch/tv/{id}-{season}-{episode}?autoPlay=true
Required Parameters

{id}: TV show identifier from IMDB or TMDB
{season}: The season number
{episode}: The episode number
Optional Parameters

title: Controls whether the media title is displayed
poster: Determines if the poster image is shown
autoPlay: Controls whether the media starts playing automatically
startAt: Starts the video at the specified time in seconds
theme: Changes the player's color (hex code format)
nextButton: Displays the "Next Episode" button when 90% of the current episode has been watched
autoNext: Automatically plays the next episode when the current one ends (requires autoPlay)
Examples


https://mappletv.uk/watch/tv/83867-1-1
https://mappletv.uk/watch/tv/83867-1-1?nextButton=true&autoPlay=true
Next
4K Sources
On this page
Built by Mapple.

Sponsor
Embed API Endpoints

4K Media API
Access high-quality 4K movies and TV shows through our comprehensive API endpoint.

The 4K Media API provides access to a curated collection of high-quality 4K movies and TV shows. This endpoint allows you to search, filter, and paginate through our extensive library of 2160p content.

Base Endpoint

GET /api/4k_media
Query Parameters
Pagination Parameters
Parameter	Type	Default	Description
page	number	1	Page number for pagination
perPage	number	20	Number of items per page (max 100)
Filtering Parameters
Parameter	Type	Default	Description
search	string	""	Search term to filter by title or year (case-insensitive)
mediaType	string	undefined	Filter by media type: "movie" or "tv"
year	string	""	Filter by release year (e.g., "2023", "2024")
Response Format

{
  "items": [
    {
      "id": "123",
      "title": "Movie Title",
      "release_date": "2023-01-01",
      "error_message": null,
      "created_at": "2023-12-01T10:00:00Z",
      "updated_at": "2023-12-01T10:00:00Z",
      "status": "active",
      "is_tv": false,
      "season_number": null,
      "episode_number": null,
      "highest_quality": "2160p",
      "poster": "https://example.com/poster.jpg",
      "rating": "8.5",
      "media_type": "movie"
    }
  ],
  "total": 150,
  "page": 1,
  "perPage": 20,
  "totalPages": 8,
  "hasNextPage": true,
  "hasPrevPage": false
}
Response Fields
Media Item Fields
Field	Type	Description
id	string | number	TMDB ID of the media
title	string	Title of the movie or TV show
release_date	string	Release date in YYYY-MM-DD format
error_message	string | null	Error message if any issues occurred
created_at	string	ISO timestamp when the record was created
updated_at	string	ISO timestamp when the record was last updated
status	string	Current status of the media
is_tv	boolean	Whether the media is a TV show
season_number	number | null	Season number (TV shows only)
episode_number	number | null	Episode number (TV shows only)
highest_quality	string	Video quality (always "2160p" for 4K content)
poster	string	URL to the poster image
rating	string | null	Rating information
media_type	string	Either "movie" or "tv"
Pagination Fields
Field	Type	Description
total	number	Total number of items available
page	number	Current page number
perPage	number	Number of items per page
totalPages	number	Total number of pages
hasNextPage	boolean	Whether there's a next page
hasPrevPage	boolean	Whether there's a previous page
Examples
Basic Usage

# Get first page of 4K content
curl "https://mappletv.uk/api/4k_media"

# Get second page with 10 items per page
curl "https://mappletv.uk/api/4k_media?page=2&perPage=10"


### Search Examples

```bash
# Search for movies with "zombie" in the title
curl "https://mappletv.uk/api/4k_media?search=zombie"

# Search for TV shows with "walking" in the title
curl "https://mappletv.uk/api/4k_media?search=walking&mediaType=tv"

# Search for content from 2025
curl "https://mappletv.uk/api/4k_media?search=2025"

# Search for content from 2024 with "marvel" in title
curl "https://mappletv.uk/api/4k_media?search=2024&mediaType=movie"

Filtering Examples

# Get only movies
curl "https://mappletv.uk/api/4k_media?mediaType=movie"

# Get only TV shows
curl "https://mappletv.uk/api/4k_media?mediaType=tv"

# Get TV shows with pagination
curl "https://mappletv.uk/api/4k_media?mediaType=tv&page=1&perPage=15"
Year Filtering Examples

# Get movies from 2023
curl "https://mappletv.uk/api/4k_media?year=2023&mediaType=movie"

# Get TV shows from 2024
curl "https://mappletv.uk/api/4k_media?year=2024&mediaType=tv"

# Get all 4K content from 2022
curl "https://mappletv.uk/api/4k_media?year=2022"

Combined Examples

# Search for action movies from 2023 with pagination
curl "https://mappletv.uk/api/4k_media?search=action&mediaType=movie&year=2023&page=2&perPage=25"

# Search for recent TV shows from 2024
curl "https://mappletv.uk/api/4k_media?search=2024&mediaType=tv&year=2024&perPage=30"

# Get all movies with "marvel" in title from 2023
curl "https://mappletv.uk/api/4k_media?search=marvel&mediaType=movie&year=2023"

JavaScript/TypeScript Examples
Using Fetch API

// Basic fetch
const response = await fetch('/api/4k_media?page=1&perPage=20');
const data = await response.json();

// Search with filters
const searchResponse = await fetch('/api/4k_media?search=marvel&mediaType=movie');
const searchData = await searchResponse.json();
Using Axios

import axios from 'axios';

// Get 4K movies
const getMovies = async (page = 1) => {
  const response = await axios.get('/api/4k_media', {
    params: {
      mediaType: 'movie',
      page,
      perPage: 20
    }
  });
  return response.data;
};

// Search 4K content
const searchContent = async (query, mediaType = null) => {
  const params = { search: query };
  if (mediaType) params.mediaType = mediaType;
  
  const response = await axios.get('/api/4k_media', { params });
  return response.data;
};
Error Handling
The API returns appropriate HTTP status codes:

200 - Success
500 - Server error
Error response format:


{
  "error": "Failed to fetch 4K media",
  "items": [],
  "total": 0,
  "page": 1,
  "perPage": 20,
  "totalPages": 0,
  "hasNextPage": false,
  "hasPrevPage": false
}
Rate Limiting
Please be mindful of API usage and implement appropriate rate limiting in your applications. The API is designed to handle reasonable request volumes.

Notes
All content returned is in 4K (2160p) quality
TV shows are automatically deduplicated (only one entry per show)
Search is case-insensitive and matches partial titles or years
Results are sorted by release date (newest first)

Implementation
How to embed Mapple Player in your site using HTML or React.

Copy and paste this code into your HTML where you want the player to appear:


<iframe
  src="mappletv.uk/watch/movie/1084199"
  width="100%"
  height="100%"
  frameborder="0"
  allowfullscreen
  allow="encrypted-media"
></iframe>
Responsive Implementation
Wrap the iframe in this container to maintain the correct 16:9 aspect ratio:


<!-- 16:9 Aspect Ratio Container -->
<div style="position: relative; padding-bottom: 56.25%; height: 0;">
  <iframe
    src="mappletv.uk/watch/movie/1084199"
    style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;"
    frameborder="0"
    allowfullscreen
    allow="encrypted-media"
  ></iframe>
</div>
Responsive with Tailwind CSS

<div className="relative w-full pt-[56.25%]">
  <iframe
    src="mappletv.uk/watch/movie/1084199"
    className="absolute top-0 left-0 w-full h-full"
    frameBorder="0"
    allowFullScreen
    allow="encrypted-media"
  ></iframe>
</div>

Customization & Features
Customize the player and explore advanced features.

Customize the player's color by adding the theme parameter:

Green Theme


<iframe src="mappletv.uk/watch/movie/1084199?theme=16A085"></iframe>
Blue Theme


<iframe src="mappletv.uk/watch/movie/1084199?theme=2980B9"></iframe>
Purple Theme


<iframe src="mappletv.uk/watch/movie/1084199?theme=9B59B6"></iframe>
Advanced Features
Complete Feature Example


<iframe
  src="https://mappletv.uk/watch/tv/83867-1-1?autoPlay=true&title=true"
  width="100%"
  height="100%"
  frameborder="0"
  allowfullscreen
  allow="encrypted-media"
></iframe>
Feature Compatibility Matrix
Feature	Movies	TV Shows
Color Themes	✓	✓
AutoPlay	✓	✓
Start Time	✓	✓
Poster Display	✓	✓
Next Episode	✗	✓
Auto Next	✗	✓
Previous
Implementation
Next
Events & Progress Tracking
On this page


Events & Progress Tracking
Track player events and progress for analytics or resume features.

The player can send watch progress events to the parent window. You can save this progress to localStorage or your own backend.

Available Events
play: Triggered when video starts playing
pause: Triggered when video is paused
seeked: Triggered when user seeks to a different timestamp
ended: Triggered when video playback ends
timeupdate: Triggered periodically during playback
Event Data Structure

{
  "type": "PLAYER_EVENT",
  "data": {
    "event": "play" | "pause" | "seeked" | "ended" | "timeupdate",
    "currentTime": number,
    "duration": number,
    "tmdbId": number,
    "mediaType": "movie" | "tv",
    "season?": number,
    "episode?": number
  }
}
Event Listener Implementation
Add this script where your iframe is located. For React/Next.js, place it in a useEffect hook.


window.addEventListener('message', ({ origin, data }) => {
  if (origin !== 'https://mappletv.uk' || !data) {
    return;
  }
  if (data.type === 'PLAYER_EVENT') {
    const { event, currentTime, duration } = data.data;
    console.log(`Player event: ${event} at ${currentTime}s of ${duration}s`);
    // Add custom event handling logic here
  }
});
Direct Media Data Event Listener
This simpler event listener directly captures and stores the complete media data structure:


window.addEventListener('message', ({ origin, data }) => {
  if (origin !== 'https://mappletv.uk' || !data) {
    return;
  }
  if (data.type === 'MEDIA_DATA') {
    localStorage.setItem('mapplePlayerProgress', JSON.stringify(data.data));
  }
});
Stored Data Structure Example

{
  "63174": {
    "id": 63174,
    "type": "tv",
    "title": "Lucifer",
    "poster_path": "/ekZobS8isE6mA53RAiGDG9hB9kA.jpg",
    "backdrop_path": "/hEjP1Twp1Z8BFFq8HvzAp4hFt.jpg",
    "progress": {
      "watched": 793.207692,
      "duration": 2695.3689
    },
    "last_season_watched": 1,
    "last_episode_watched": 1,
    "show_progress": {
      "s1e1": {
        "progress": {
          "watched": 793.207692,
          "duration": 2695.3689
        }
      }
    },
    "last_updated": 1742578021768
  },
  "533535": {
    "id": 533535,
    "type": "movie",
    "title": "Deadpool & Wolverine",
    "poster_path": "/bc8dVyu20EUxruj7yt4E6DMuBfo.jpg",
    "backdrop_path": "/by8a9F8eP7djQz1WzSDnptyT.jpg",
    "progress": {
      "watched": 353.582349,
      "duration": 7667.227
    },
    "last_updated": 174257064433
  }
}
Watch Party
Create synchronized viewing experiences with friends using watch party functionality.

The Watch Party feature allows multiple users to watch the same content simultaneously with synchronized playback. When a user creates a watch party, a unique room ID is generated and shared with other participants.

How It Works
Enable Watch Party: Add watchParty=true to your iframe URL to show the watch party button
Create Party: Users click the watch party button to create a new room
Share Room ID: The room ID is sent to the parent window via postMessage
Join Party: Other users can join using the shared room ID
Enabling Watch Party
To show the watch party button in the player, add the watchParty=true query parameter to your iframe URL. For synchronized playback, you should also include autoPlay=true:


<iframe
  src="https://mappletv.uk/watch/movie/181812?watchParty=true&autoPlay=true"
  width="100%"
  height="100%"
  frameborder="0"
  allowfullscreen
  allow="encrypted-media"
></iframe>
Note:

For proper watch party synchronization, always combine watchParty=true with autoPlay=true. This ensures both the host and members start playback simultaneously.

Note:

The watch party button will only appear when watchParty=true is included in the URL. Without this parameter, the button remains hidden.

Event Listener
Set up an event listener to capture watch party creation events:


window.addEventListener('message', ({ origin, data }) => {
  if (origin !== 'https://mappletv.uk' || !data) {
    return;
  }
  if (data.type === 'WATCH_PARTY') {
    localStorage.setItem('mappleWatchParty', JSON.stringify(data.data));
    console.log('Watch party created:', data.data);
  }
});
Watch Party Data Structure
When a watch party is created, the following data is sent to the parent window:


{
  "type": "WATCH_PARTY",
  "data": {
    "roomId": "DIHQQ3",
    "userId": "oqpdl2btw3s"
  }
}
Data Fields
Field	Type	Description
roomId	string	Unique 6-character room identifier
userId	string	Unique identifier for the user who created the party
Joining a Watch Party
To join an existing watch party, add the partyId parameter to your iframe URL. Remember to include autoPlay=true for synchronized playback:


<iframe
  src="https://mappletv.uk/watch/movie/181812?partyId=DIHQQ3&watchParty=true&autoPlay=true"
  width="100%"
  height="100%"
  frameborder="0"
  allowfullscreen
  allow="encrypted-media"
></iframe>
Complete Implementation Example
Here's a complete example showing how to implement watch party functionality:


<!DOCTYPE html>
<html>
<head>
    <title>Mapple Player with Watch Party</title>
</head>
<body>
    <div id="player-container">
        <iframe
            id="mapple-player"
            src="https://mappletv.uk/watch/movie/181812?watchParty=true&autoPlay=true"
            width="100%"
            height="400"
            frameborder="0"
            allowfullscreen
            allow="encrypted-media"
        ></iframe>
    </div>

    <div id="watch-party-info" style="display: none;">
        <h3>Watch Party Created!</h3>
        <p>Room ID: <span id="room-id"></span></p>
        <p>Share this link with friends:</p>
        <input type="text" id="share-link" readonly style="width: 100%;">
    </div>

    <script>
        // Listen for watch party events
        window.addEventListener('message', ({ origin, data }) => {
            if (origin !== 'https://mappletv.uk' || !data) {
                return;
            }
            
            if (data.type === 'WATCH_PARTY') {
                const { roomId, userId } = data.data;
                
                // Store in localStorage
                localStorage.setItem('mappleWatchParty', JSON.stringify(data.data));
                
                // Show watch party info
                document.getElementById('room-id').textContent = roomId;
                document.getElementById('share-link').value = 
                    `${window.location.origin}?partyId=${roomId}`;
                document.getElementById('watch-party-info').style.display = 'block';
                
                console.log('Watch party created:', { roomId, userId });
            }
        });

        // Check for partyId in URL to join existing party
        const urlParams = new URLSearchParams(window.location.search);
        const partyId = urlParams.get('partyId');
        
        if (partyId) {
            const iframe = document.getElementById('mapple-player');
            const currentSrc = iframe.src;
            const separator = currentSrc.includes('?') ? '&' : '?';
            iframe.src = `${currentSrc}${separator}partyId=${partyId}`;
        }
    </script>
</body>
</html>
React/Next.js Implementation
For React applications, you can implement watch party functionality using hooks:


import { useEffect, useState } from 'react';

export default function MapplePlayerWithWatchParty({ movieId, partyId }) {
  const [watchPartyData, setWatchPartyData] = useState(null);
  const [shareLink, setShareLink] = useState('');

  useEffect(() => {
    const handleMessage = ({ origin, data }) => {
      if (origin !== 'https://mappletv.uk' || !data) {
        return;
      }
      
      if (data.type === 'WATCH_PARTY') {
        setWatchPartyData(data.data);
        setShareLink(`${window.location.origin}?partyId=${data.data.roomId}`);
        localStorage.setItem('mappleWatchParty', JSON.stringify(data.data));
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const iframeUrl = `https://mappletv.uk/watch/movie/${movieId}?watchParty=true&autoPlay=true${
    partyId ? `&partyId=${partyId}` : ''
  }`;

  return (
    <div>
      <iframe
        src={iframeUrl}
        width="100%"
        height="400"
        frameBorder="0"
        allowFullScreen
        allow="encrypted-media"
      />
      
      {watchPartyData && (
        <div className="watch-party-info">
          <h3>Watch Party Created!</h3>
          <p>Room ID: {watchPartyData.roomId}</p>
          <p>Share this link: {shareLink}</p>
        </div>
      )}
    </div>
  );
}
Synchronization Requirements
For watch parties to work properly, both the host and all members must use autoPlay=true. This ensures:

Synchronized start: All participants begin playback at the same time
Consistent timing: Video progress stays aligned across all viewers
Better experience: Prevents confusion from different start times
Required Parameters
watchParty=true - Shows the watch party button
autoPlay=true - Enables synchronized playback
partyId=ROOM_ID - Joins an existing party (for members)
Best Practices
Always combine watchParty=true with autoPlay=true for proper synchronization
Store room IDs securely - consider using your backend to manage room persistence
Handle room expiration - implement logic to handle when rooms become inactive
User feedback - provide clear UI feedback when parties are created or joined
Error handling - handle cases where room IDs are invalid or expired
Test synchronization - verify that all participants start playback simultaneously
Troubleshooting
Watch Party Button Not Showing
Ensure watchParty=true is included in the iframe URL
Check that the URL is properly formatted with correct query parameters
Cannot Join Watch Party
Verify the partyId parameter is correctly added to the URL
Ensure the room ID is valid and hasn't expired
Check that both users have watchParty=true enabled
Event Listener Not Working
Verify the origin check matches https://mappletv.uk
Ensure the event listener is set up before the iframe loads
Check browser console for any JavaScript errors