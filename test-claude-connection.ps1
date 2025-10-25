# * Claude Code GLM Connection Test Script
# * This script helps test your Claude Code configuration

param(
    [Parameter(Mandatory=$true)]
    [string]$ApiKey
)

Write-Host "🔧 Testing Claude Code GLM Configuration..." -ForegroundColor Green
Write-Host ""

# * Set environment variables
$env:ANTHROPIC_BASE_URL = "https://api.z.ai/api/anthropic"
$env:ANTHROPIC_AUTH_TOKEN = $ApiKey

Write-Host "📡 Environment Variables Set:" -ForegroundColor Cyan
Write-Host "  ANTHROPIC_BASE_URL: $env:ANTHROPIC_BASE_URL" -ForegroundColor White
Write-Host "  ANTHROPIC_AUTH_TOKEN: $($ApiKey.Substring(0,8))..." -ForegroundColor White
Write-Host ""

# * Test API connection
Write-Host "🌐 Testing API Connection..." -ForegroundColor Cyan
try {
    $response = Invoke-RestMethod -Uri "https://api.z.ai/api/anthropic/v1/models" -Headers @{
        "Authorization" = "Bearer $ApiKey"
        "Content-Type" = "application/json"
    } -Method GET -TimeoutSec 10
    
    Write-Host "✅ API Connection Successful!" -ForegroundColor Green
    Write-Host "📋 Available Models:" -ForegroundColor Cyan
    
    if ($response -and $response.data) {
        foreach ($model in $response.data) {
            Write-Host "  - $($model.id)" -ForegroundColor White
        }
    } else {
        Write-Host "  Models data not available in response" -ForegroundColor Yellow
    }
    
} catch {
    Write-Host "❌ API Connection Failed:" -ForegroundColor Red
    Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Red
    
    if ($_.Exception.Response) {
        $statusCode = $_.Exception.Response.StatusCode.value__
        Write-Host "  Status Code: $statusCode" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "🚀 Now trying to launch Claude Code..." -ForegroundColor Green
Write-Host ""

# * Launch Claude Code
try {
    & claude
} catch {
    Write-Host "❌ Failed to launch Claude Code:" -ForegroundColor Red
    Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "💡 Troubleshooting Tips:" -ForegroundColor Yellow
    Write-Host "  1. Make sure Claude Code is installed: npm install -g @anthropic-ai/claude-code" -ForegroundColor White
    Write-Host "  2. Check that your API key is valid" -ForegroundColor White
    Write-Host "  3. Verify your internet connection" -ForegroundColor White
    Write-Host "  4. Try opening a new PowerShell window and running this script again" -ForegroundColor White
}




