# AI Assistant Setup Guide

## OpenRouter API Configuration

To enable AI-powered recommendations, you need to set up a free OpenRouter API key:

### 1. Get Your Free API Key
1. Go to [https://openrouter.ai/](https://openrouter.ai/)
2. Sign up for a free account
3. Navigate to the API Keys section
4. Create a new API key

### 2. Configure the API Key

Create a `.env` file in the `streaming-app` directory with:

```env
REACT_APP_OPENROUTER_API_KEY=your_api_key_here
```

### 3. Restart the Application
After adding the API key, restart the development server:

```bash
npm start
```

## Features

With AI enabled, the assistant will:
- ✅ **Understand natural language** - "I want something scary but not too gory"
- ✅ **Extract complex preferences** - Genres, moods, years, ratings
- ✅ **Generate intelligent responses** - Contextual and helpful
- ✅ **Provide better recommendations** - More accurate and relevant

## Fallback Mode

If no API key is configured, the assistant will use basic keyword matching as a fallback.

## Cost

The `x-ai/grok-4-fast:free` model is completely free with no usage limits!

