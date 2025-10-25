# * Test GLM model name variations
$apiKey = "37c254b2fa354a98885b4109021ffa77.qXowBnrXYAAQC2nV"

$testModels = @(
    # Original guide names
    "glm-4.5-air",
    "glm-4.6",
    
    # Common variations
    "glm-4-5-air",
    "glm-4-6",
    "glm-4-flash-8b",
    "glm-4-9b",
    "glm-4-flash",
    "glm-4",
    "glm-4-air",
    "glm-4.5",
    "glm-4.6-flash",
    "glm-4.6-air",
    
    # Z.AI specific variations
    "zai-glm-4.5-air",
    "zai-glm-4.6",
    "zai-glm-4-flash",
    "zai-glm-4",
    
    # Other possible formats
    "glm4-5-air",
    "glm4-6",
    "glm4-flash",
    "glm4",
    
    # With different separators
    "glm_4_5_air",
    "glm_4_6",
    "glm_4_flash",
    "glm_4"
)

$headers = @{
    "Authorization" = "Bearer $apiKey"
    "Content-Type" = "application/json"
    "anthropic-version" = "2023-06-01"
}

Write-Host "🧪 Testing GLM model name variations..." -ForegroundColor Cyan
Write-Host ""

$workingModels = @()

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
        $workingModels += $model
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.value__
        Write-Host "❌ $model - Failed (Status: $statusCode)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "🎉 Working GLM Models Found:" -ForegroundColor Green
foreach ($model in $workingModels) {
    Write-Host "  ✅ $model" -ForegroundColor Green
}

if ($workingModels.Count -eq 0) {
    Write-Host "❌ No GLM models found. The Z.AI API might only support standard Claude models." -ForegroundColor Red
    Write-Host "💡 The original guide might be outdated or incorrect." -ForegroundColor Yellow
}




