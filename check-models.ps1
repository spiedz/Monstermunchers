# * Check Available Models from Z.AI API
$apiKey = "37c254b2fa354a98885b4109021ffa77.qXowBnrXYAAQC2nV"

try {
    Write-Host "🔍 Checking available models from Z.AI API..." -ForegroundColor Cyan
    
    $headers = @{
        "Authorization" = "Bearer $apiKey"
        "Content-Type" = "application/json"
    }
    
    $response = Invoke-RestMethod -Uri "https://api.z.ai/api/anthropic/v1/models" -Headers $headers -Method GET -TimeoutSec 10
    
    Write-Host "✅ API Response received!" -ForegroundColor Green
    Write-Host "📋 Available Models:" -ForegroundColor Cyan
    
    if ($response -and $response.data) {
        foreach ($model in $response.data) {
            Write-Host "  - $($model.id)" -ForegroundColor White
        }
    } else {
        Write-Host "Response structure:" -ForegroundColor Yellow
        $response | ConvertTo-Json -Depth 3
    }
    
} catch {
    Write-Host "❌ Error occurred:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    
    if ($_.Exception.Response) {
        $statusCode = $_.Exception.Response.StatusCode.value__
        Write-Host "Status Code: $statusCode" -ForegroundColor Red
        
        try {
            $errorResponse = $_.Exception.Response.GetResponseStream()
            $reader = New-Object System.IO.StreamReader($errorResponse)
            $errorContent = $reader.ReadToEnd()
            Write-Host "Error Content: $errorContent" -ForegroundColor Red
        } catch {
            Write-Host "Could not read error response" -ForegroundColor Yellow
        }
    }
}




