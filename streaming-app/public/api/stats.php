<?php
/**
 * Stats API Endpoint
 * Reads daily stats from /var/www/stats/ directory
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

// Get date parameter (default to today)
$date = isset($_GET['date']) ? $_GET['date'] : date('Y-m-d');

// Validate date format
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid date format. Use YYYY-MM-DD']);
    exit;
}

// Path to stats file
$statsFile = "/var/www/stats/{$date}.json";

// Check if file exists
if (!file_exists($statsFile)) {
    // Return empty stats if file doesn't exist
    echo json_encode([
        'date' => $date,
        'totalRequests' => 0,
        'uniqueVisitors' => 0,
        'pageViews' => 0,
        'moviePages' => 0,
        'seriesPages' => 0,
        'homepageViews' => 0,
        'searchQueries' => 0,
        'topPages' => [],
        'topVisitors' => [],
        'hourlyBreakdown' => [],
        'responseCodes' => [],
        'searchQueriesList' => [],
        'error' => 'No data available for this date'
    ]);
    exit;
}

// Read and parse the stats file
$statsData = json_decode(file_get_contents($statsFile), true);

if ($statsData === null) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to parse stats file']);
    exit;
}

// Add empty arrays for fields that aren't in the saved stats
// (These would require parsing the full nginx log, which we're not doing here)
$response = array_merge([
    'topPages' => [],
    'topVisitors' => [],
    'hourlyBreakdown' => [],
    'responseCodes' => [],
    'searchQueriesList' => []
], $statsData);

echo json_encode($response);















