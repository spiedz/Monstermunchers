# Claude Code with GLM 4.6 Setup

This setup configures Claude Code to use GLM 4.6 models through the Z.AI API.

## Configuration Files

### 1. Settings Configuration
The `.claude/settings.local.json` file has been updated with:
```json
{
  "env": {
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "glm-4.5-air",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "glm-4.6",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "glm-4.6"
  }
}
```

## Launch Options

### Option 1: PowerShell Script (Recommended)
```powershell
.\start-claude-glm.ps1 YOUR-ZAI-API-KEY
```

### Option 2: Batch File
```cmd
start-claude-glm.bat YOUR-ZAI-API-KEY
```

### Option 3: Manual Command
```powershell
$env:ANTHROPIC_BASE_URL="https://api.z.ai/api/anthropic"
$env:ANTHROPIC_AUTH_TOKEN="YOUR-ZAI-API-KEY"
claude
```

## Prerequisites

1. **Claude Code Installation**: Make sure Claude Code is installed
   ```bash
   npm install -g @anthropic-ai/claude-code
   ```

2. **Z.AI API Key**: Get your API key from [Z.AI](https://z.ai)

## Model Configuration

- **Haiku**: `glm-4.5-air` (fast, cost-effective)
- **Sonnet**: `glm-4.6` (balanced performance)
- **Opus**: `glm-4.6` (highest capability)

## Troubleshooting

- If you get "command not found", ensure Claude Code is installed and in your PATH
- Make sure your Z.AI API key is valid and has sufficient credits
- Check that the environment variables are set correctly

## Security Note

⚠️ **Never commit your actual API key to version control!**
The scripts use parameters to avoid hardcoding sensitive information.




