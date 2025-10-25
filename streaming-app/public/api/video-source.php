<?php
/**
 * Video Source API
 * Fetches embed URL from FileMoon uploader service for a given TMDB ID
 * Supports both movies and TV series episodes
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// * Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// * FileMoon Uploader API Configuration
$FILEMOON_API_BASE = 'http://91.98.78.170:3001/api';
$FILEMOON_API_KEY = getenv('FILEMOON_API_KEY') ?: ''; // * Optional: Set in environment

// * Get query parameters
$tmdb_id = isset($_GET['tmdb_id']) ? intval($_GET['tmdb_id']) : null;
$type = isset($_GET['type']) ? $_GET['type'] : 'movie';
$season = isset($_GET['season']) ? intval($_GET['season']) : null;
$episode = isset($_GET['episode']) ? intval($_GET['episode']) : null;

// * Validation
if (!$tmdb_id) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => 'TMDB ID is required',
        'code' => 'MISSING_TMDB_ID'
    ]);
    exit;
}

if ($type === 'series' || $type === 'tv') {
    if (!$season || !$episode) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Season and episode are required for TV series',
            'code' => 'MISSING_SERIES_PARAMS'
        ]);
        exit;
    }
}

/**
 * Query FileMoon uploader service
 * Uses the public API endpoint that doesn't require authentication
 */
function queryFileMoonAPI($base_url, $tmdb_id, $type, $season = null, $episode = null) {
    // * Build query URL
    $query_params = [
        'tmdb_id' => $tmdb_id,
        'status' => 'completed',
        'type' => $type
    ];
    
    if ($season !== null && $episode !== null) {
        $query_params['season'] = $season;
        $query_params['episode'] = $episode;
    }
    
    $query_string = http_build_query($query_params);
    $url = "{$base_url}/videos?{$query_string}";
    
    // * Initialize cURL
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 5); // * 5 second timeout
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 3);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); // * For development
    
    // * Optional: Add API key header if available
    global $FILEMOON_API_KEY;
    if ($FILEMOON_API_KEY) {
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'X-API-Key: ' . $FILEMOON_API_KEY
        ]);
    }
    
    // * Execute request
    $response = curl_exec($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curl_error = curl_error($ch);
    curl_close($ch);
    
    // * Handle errors
    if ($curl_error) {
        error_log("FileMoon API cURL error: {$curl_error}");
        return [
            'success' => false,
            'error' => 'Failed to connect to uploader service',
            'code' => 'CONNECTION_FAILED'
        ];
    }
    
    if ($http_code !== 200) {
        error_log("FileMoon API HTTP {$http_code}: {$url}");
        return [
            'success' => false,
            'error' => "Uploader service returned HTTP {$http_code}",
            'code' => 'HTTP_ERROR',
            'http_code' => $http_code
        ];
    }
    
    // * Parse response
    $data = json_decode($response, true);
    
    if (json_last_error() !== JSON_ERROR_NONE) {
        error_log("FileMoon API JSON parse error: " . json_last_error_msg());
        return [
            'success' => false,
            'error' => 'Invalid JSON response from uploader',
            'code' => 'INVALID_JSON'
        ];
    }
    
    return [
        'success' => true,
        'data' => $data,
        'http_code' => $http_code
    ];
}

// * Query the FileMoon uploader API
$result = queryFileMoonAPI($FILEMOON_API_BASE, $tmdb_id, $type, $season, $episode);

if (!$result['success']) {
    http_response_code(503); // * Service Unavailable
    echo json_encode($result);
    exit;
}

$videos = $result['data'];

// * Check if we got any results
if (empty($videos) || !is_array($videos)) {
    echo json_encode([
        'success' => false,
        'message' => 'Video not yet available',
        'code' => 'NOT_FOUND',
        'requested' => [
            'tmdb_id' => $tmdb_id,
            'type' => $type,
            'season' => $season,
            'episode' => $episode
        ]
    ]);
    exit;
}

// * Get the first (most recent) completed video
$video = $videos[0];

// * Validate required fields
if (!isset($video['embed_url']) || empty($video['embed_url'])) {
    echo json_encode([
        'success' => false,
        'message' => 'Video found but embed URL not available',
        'code' => 'NO_EMBED_URL',
        'video_id' => $video['id'] ?? null,
        'status' => $video['status'] ?? 'unknown'
    ]);
    exit;
}

// * Success! Return video data
echo json_encode([
    'success' => true,
    'embed_url' => $video['embed_url'],
    'download_link' => $video['download_link'] ?? null,
    'file_code' => $video['file_code'] ?? null,
    'title' => $video['title'],
    'quality' => $video['quality'] ?? 'HD',
    'file_size' => $video['file_size'] ?? null,
    'file_size_mb' => isset($video['file_size']) ? round($video['file_size'] / (1024 * 1024), 2) : null,
    'source' => 'monstermunchers-filemoon',
    'provider' => 'MonsterMunchers (Premium HD)',
    'video_id' => $video['id'],
    'completed_at' => $video['completed_at'] ?? null,
    'metadata' => [
        'type' => $video['type'] ?? $type,
        'season' => $video['season'] ?? $season,
        'episode' => $video['episode'] ?? $episode,
        'year' => $video['year'] ?? null,
        'runtime' => $video['runtime'] ?? null,
        'imdb_rating' => $video['imdb_rating'] ?? null
    ]
]);



