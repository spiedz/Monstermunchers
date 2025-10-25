interface OpenRouterAIAnalysis {
  genres: string[];
  similarTo?: string;
  mood?: string;
  year?: number;
  rating?: number;
  type?: 'movie' | 'tv' | 'both';
  keywords: string[];
}

class OpenRouterService {
  private API_KEY: string | undefined;
  private API_URL = 'https://openrouter.ai/api/v1/chat/completions';
  private MODEL = 'x-ai/grok-4-fast:free';

  constructor() {
    this.API_KEY = process.env.REACT_APP_OPENROUTER_API_KEY;
    if (!this.API_KEY) {
      console.warn("OpenRouter API key not found. AI features will be limited.");
    }
  }

  isConfigured(): boolean {
    return !!this.API_KEY;
  }

  private async callAI(messages: any[]): Promise<string> {
    if (!this.API_KEY) {
      throw new Error("OpenRouter API key is not configured.");
    }

    try {
      const response = await fetch(this.API_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${this.API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: this.MODEL,
          messages: messages,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("OpenRouter API error:", errorData);
        throw new Error(`OpenRouter API error: ${response.status} - ${errorData.message || 'Unknown error'}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      console.error("Error calling OpenRouter AI:", error);
      throw error;
    }
  }

  async analyzeUserQuery(userQuery: string): Promise<OpenRouterAIAnalysis> {
    const prompt = `Analyze the following user query for movie/TV show recommendations and extract relevant parameters. Respond ONLY with a JSON object.
    
    User Query: "${userQuery}"

    Extract:
    - genres (array of strings, e.g., ["action", "comedy", "drama"])
    - similarTo (string, title of a movie/show if user asks for something similar)
    - mood (string, e.g., "happy", "sad", "excited", "relaxed", "scared")
    - year (number, specific year or approximate year if a decade is mentioned)
    - rating (number, minimum rating on a scale of 1-10, e.g., 7 for "high rated")
    - type ('movie' | 'tv' | 'both')
    - keywords (array of strings, other important keywords)

    Example JSON response:
    {
      "genres": ["action", "sci-fi"],
      "similarTo": "World War Z",
      "mood": "excited",
      "year": 2010,
      "rating": 7,
      "type": "movie",
      "keywords": ["zombie", "apocalypse"]
    }
    `;

    const aiResponse = await this.callAI([
      { role: "user", content: prompt }
    ]);

    try {
      const parsedResponse = JSON.parse(aiResponse);
      return parsedResponse;
    } catch (error) {
      console.error("Failed to parse AI analysis response:", aiResponse, error);
      return { genres: [], keywords: [] };
    }
  }

  async generateRecommendationResponse(userQuery: string, recommendations: any[], context: any): Promise<string> {
    const recommendationTitles = recommendations.map(r => `${r.title} (${r.year}, ${r.type})`).join(', ');
    const prompt = `The user asked: "${userQuery}".
    Based on this, I found the following recommendations: ${recommendationTitles}.
    The extracted context was: ${JSON.stringify(context)}.
    
    Generate a friendly and helpful chatbot response to the user, introducing the recommendations. Do not list the recommendations in your response, just refer to them generally. Encourage the user to click on the cards below. Keep it concise and engaging.`;

    return this.callAI([
      { role: "user", content: prompt }
    ]);
  }
}

export const openRouterService = new OpenRouterService();
