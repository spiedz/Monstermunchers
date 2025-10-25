<?php
/**
 * Real-Time Stats API Endpoint
 * Parses current Nginx access log for today's live stats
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

// Check if requesting today's date
$isToday = ($date === date('Y-m-d'));

// If not today, check for saved stats first
if (!$isToday) {
    $statsFile = "/var/www/stats/{$date}.json";
    if (file_exists($statsFile)) {
        // Return saved stats for past dates
        $statsData = json_decode(file_get_contents($statsFile), true);
        if ($statsData !== null) {
            echo json_encode($statsData);
            exit;
        }
    }
}

// * Parse live stats from Nginx log (for today or if saved stats don't exist)
$nginxDate = date('d/M/Y', strtotime($date));
$logFile = '/var/log/nginx/access.log';

// * Check if log file exists
if (!file_exists($logFile)) {
    http_response_code(500);
    echo json_encode(['error' => 'Log file not found']);
    exit;
}

try {
    // * Execute grep commands to parse stats
    $totalRequests = (int)shell_exec("grep '$nginxDate' '$logFile' | wc -l");
    $uniqueVisitors = (int)shell_exec("grep '$nginxDate' '$logFile' | awk '{print \$1}' | sort -u | wc -l");
    $pageViews = (int)shell_exec("grep '$nginxDate' '$logFile' | grep -E '(GET|POST)' | grep -vE '\\.(js|css|png|jpg|jpeg|gif|ico|woff|woff2|svg|webp|ttf|eot|otf|map)' | wc -l");
    $moviePages = (int)shell_exec("grep '$nginxDate' '$logFile' | grep -E 'GET /movie/' | wc -l");
    $seriesPages = (int)shell_exec("grep '$nginxDate' '$logFile' | grep -E 'GET /series/' | wc -l");
    $homepageViews = (int)shell_exec("grep '$nginxDate' '$logFile' | grep 'GET / HTTP' | wc -l");
    $searchQueries = (int)shell_exec("grep '$nginxDate' '$logFile' | grep -E 'GET /search' | wc -l");
    
    // * Calculate concurrent users (active in last 5 minutes)
    $concurrentUsers = 0;
    if ($isToday) {
        // Get current time and 5 minutes ago
        $currentTime = date('H:i:s');
        $fiveMinutesAgo = date('H:i:s', strtotime('-5 minutes'));
        
        // Count unique IPs in the last 5 minutes
        $concurrentUsers = (int)shell_exec("grep '$nginxDate' '$logFile' | awk -v start='$fiveMinutesAgo' -v end='$currentTime' '{split(\$4,a,\":\"); time=a[2]\":\"a[3]\":\"a[4]; if (time >= start && time <= end) print \$1}' | sort -u | wc -l");
    }
    
    // * Parse hourly breakdown
    $hourlyData = shell_exec("grep '$nginxDate' '$logFile' | awk '{print \$4}' | cut -d: -f2 | sort | uniq -c | awk '{printf \"%s:%s\\n\", \$2, \$1}'");
    $hourlyBreakdown = [];
    if ($hourlyData) {
        foreach (explode("\n", trim($hourlyData)) as $line) {
            if (empty($line)) continue;
            list($hour, $count) = explode(':', $line);
            $hourlyBreakdown[] = [
                'hour' => str_pad($hour, 2, '0', STR_PAD_LEFT) . ':00',
                'requests' => (int)$count
            ];
        }
    }
    
    // * Parse response codes
    $responseData = shell_exec("grep '$nginxDate' '$logFile' | awk '{print \$9}' | sort | uniq -c | sort -rn");
    $responseCodes = [];
    if ($responseData) {
        foreach (explode("\n", trim($responseData)) as $line) {
            if (empty($line)) continue;
            preg_match('/\s*(\d+)\s+(\d+)/', $line, $matches);
            if (count($matches) === 3) {
                $responseCodes[] = [
                    'code' => $matches[2],
                    'count' => (int)$matches[1]
                ];
            }
        }
    }
    
    // * Parse top pages
    $topPagesData = shell_exec("grep '$nginxDate' '$logFile' | awk '{print \$7}' | grep -vE '\\.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|webp|gz|json)' | sort | uniq -c | sort -rn | head -10");
    $topPages = [];
    if ($topPagesData) {
        foreach (explode("\n", trim($topPagesData)) as $line) {
            if (empty($line)) continue;
            preg_match('/\s*(\d+)\s+(.+)/', $line, $matches);
            if (count($matches) === 3) {
                $topPages[] = [
                    'path' => $matches[2],
                    'views' => (int)$matches[1]
                ];
            }
        }
    }
    
    // * Parse search queries with timestamps (most recent 10)
    // Match both "/search?q=..." and "/search?q=...&type=..." patterns
    // Changed regex to [^& ]+ which captures everything except & or space (which marks end of URL in logs)
    $searchData = shell_exec("grep '$nginxDate' '$logFile' | grep 'GET /search' | grep 'q=' | awk '{split(\$4,a,\":\"); time=a[2]\":\"a[3]\":\"a[4]; match(\$0, /q=([^& ]+)/, query); if (query[1] != \"\") print time\" \"query[1]}' | tail -20 | tac");
    $searchQueriesList = [];
    if ($searchData) {
        $seen = []; // Track unique queries (deduplicate)
        $count = 0;
        foreach (explode("\n", trim($searchData)) as $line) {
            if (empty($line) || $count >= 10) continue;
            // Split on first space only: "HH:MM:SS URL_ENCODED_QUERY"
            $parts = explode(' ', $line, 2);
            if (count($parts) === 2) {
                $timestamp = $parts[0];
                $queryEncoded = $parts[1];
                // Decode the URL-encoded query (e.g., why%20not%20work%3F -> why not work?)
                $query = urldecode($queryEncoded);
                // Skip empty queries, very short queries, and duplicates
                if (!empty($query) && strlen($query) > 0 && !isset($seen[strtolower($query)])) {
                    $searchQueriesList[] = [
                        'query' => $query,
                        'timestamp' => $timestamp
                    ];
                    $seen[strtolower($query)] = true;
                    $count++;
                }
            }
        }
    }
    
    // * Build response with guaranteed arrays (use array_values to reindex)
    $response = [
        'date' => $date,
        'totalRequests' => (int)$totalRequests,
        'uniqueVisitors' => (int)$uniqueVisitors,
        'concurrentUsers' => (int)$concurrentUsers, // Users active in last 5 minutes
        'pageViews' => (int)$pageViews,
        'moviePages' => (int)$moviePages,
        'seriesPages' => (int)$seriesPages,
        'homepageViews' => (int)$homepageViews,
        'searchQueries' => (int)$searchQueries,
        'hourlyBreakdown' => is_array($hourlyBreakdown) && count($hourlyBreakdown) > 0 ? array_values($hourlyBreakdown) : [],
        'responseCodes' => is_array($responseCodes) && count($responseCodes) > 0 ? array_values($responseCodes) : [],
        'topPages' => is_array($topPages) && count($topPages) > 0 ? array_values($topPages) : [],
        'searchQueriesList' => is_array($searchQueriesList) && count($searchQueriesList) > 0 ? array_values($searchQueriesList) : [],
        'topVisitors' => [], // Privacy: don't expose IPs in real-time
        'isLive' => $isToday,
        'timestamp' => date('c'),
        'source' => $isToday ? 'realtime' : 'nginx-log'
    ];
    
    echo json_encode($response);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'error' => 'Failed to parse stats',
        'message' => $e->getMessage()
    ]);
}

