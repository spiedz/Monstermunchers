# * Test specific model names
$apiKey = "37c254b2fa354a98885b4109021ffa77.qXowBnrXYAAQC2nV"

$testModels = @(
    "glm-4-flash-8b",
    "glm-4-9b", 
    "glm-4-flash",
    "glm-4",
    "glm-4-6",
    "claude-3-haiku",
    "claude-3-sonnet",
    "claude-3-opus"
)

$headers = @{
    "Authorization" = "Bearer $apiKey"
    "Content-Type" = "application/json"
    "anthropic-version" = "2023-06-01"
}

Write-Host "🧪 Testing model names..." -ForegroundColor Cyan

foreach ($model in $testModels) {
    Write-Host "Testing: $model" -ForegroundColor Yellow
    
    $body = @{
        model = $model
        max_tokens = 10
        messages = @(
            @{
                role = "user"
                content = "Hello"
            }
        )
    } | ConvertTo-Json -Depth 3
    
    try {
        $response = Invoke-RestMethod -Uri "https://api.z.ai/api/anthropic/v1/messages" -Headers $headers -Body $body -Method POST -TimeoutSec 5
        Write-Host "✅ $model - SUCCESS!" -ForegroundColor Green
        break
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        Write-Host "❌ $model - Failed (Status: $statusCode)" -ForegroundColor Red
    }
}




