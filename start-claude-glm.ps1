# * GLM 4.6 Claude Code Launcher
# * This script launches Claude Code with GLM 4.6 configuration
# * Make sure to replace YOUR-ZAI-API-KEY with your actual API key

param(
    [Parameter(Mandatory=$true)]
    [string]$ApiKey
)

# * Set environment variables for GLM 4.6
$env:ANTHROPIC_BASE_URL = "https://api.z.ai/api/anthropic"
$env:ANTHROPIC_AUTH_TOKEN = $ApiKey

Write-Host "🚀 Starting Claude Code with GLM 4.6..." -ForegroundColor Green
Write-Host "📡 Base URL: $env:ANTHROPIC_BASE_URL" -ForegroundColor Cyan
Write-Host "🔑 API Key: $($ApiKey.Substring(0,8))..." -ForegroundColor Cyan

# * Launch Claude Code
try {
    & claude
} catch {
    Write-Error "❌ Failed to launch Claude Code. Make sure it's installed and in your PATH."
    Write-Host "💡 You can install Claude Code with: npm install -g @anthropic-ai/claude-code" -ForegroundColor Yellow
    exit 1
}




