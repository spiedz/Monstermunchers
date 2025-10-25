@echo off
REM * GLM 4.6 Claude Code Launcher (Batch version)
REM * Usage: start-claude-glm.bat YOUR-ZAI-API-KEY

if "%1"=="" (
    echo ❌ Error: Please provide your ZAI API key as an argument
    echo 💡 Usage: start-claude-glm.bat YOUR-ZAI-API-KEY
    pause
    exit /b 1
)

echo 🚀 Starting Claude Code with GLM 4.6...
echo 📡 Base URL: https://api.z.ai/api/anthropic
echo 🔑 API Key: %1

set ANTHROPIC_BASE_URL=https://api.z.ai/api/anthropic
set ANTHROPIC_AUTH_TOKEN=%1

claude

if errorlevel 1 (
    echo ❌ Failed to launch Claude Code. Make sure it's installed and in your PATH.
    echo 💡 You can install Claude Code with: npm install -g @anthropic-ai/claude-code
    pause
)




