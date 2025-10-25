// AI-powered movie and series recommendation service
import { Movie } from '../types/Movie';
import { TVSeries } from '../types/Series';
import { openRouterService } from './openRouterService';

interface ChatMessage {
  id: string;
  type: 'user' | 'bot';
  content: string;
  timestamp: number;
  recommendations?: (Movie | TVSeries)[];
  isLoading?: boolean;
}

interface RecommendationContext {
  genre?: string[];
  year?: number;
  rating?: number;
  keywords?: string[];
  mood?: string;
  similarTo?: string;
  type?: 'movie' | 'tv' | 'both';
}

class AIRecommendationService {
  private conversationHistory: ChatMessage[] = [];
  private currentContext: RecommendationContext = {};

  // Initialize conversation with welcome message
  public initializeConversation(): ChatMessage[] {
    const welcomeMessage: ChatMessage = {
      id: 'welcome',
      type: 'bot',
      content: "Hi! I'm your AI movie and series recommendation assistant! 🎬\n\nI can help you find the perfect content based on:\n• Genres you love\n• Movies/shows similar to ones you like\n• Your mood or preferences\n• Specific years or ratings\n\nWhat are you in the mood to watch today?",
      timestamp: Date.now()
    };

    this.conversationHistory = [welcomeMessage];
    return this.conversationHistory;
  }

  // Process user message and generate response
  public async processMessage(userMessage: string): Promise<ChatMessage[]> {
    // Add user message to history
    const userChatMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      type: 'user',
      content: userMessage,
      timestamp: Date.now()
    };

    this.conversationHistory.push(userChatMessage);

    // Add loading message
    const loadingMessage: ChatMessage = {
      id: `loading_${Date.now()}`,
      type: 'bot',
      content: "Let me find some great recommendations for you...",
      timestamp: Date.now(),
      isLoading: true
    };

    this.conversationHistory.push(loadingMessage);

    try {
      let context: RecommendationContext;
      let recommendations: (Movie | TVSeries)[] = [];
      let botResponse: string;

      // Use AI if available, otherwise fallback to basic analysis
      if (openRouterService.isConfigured()) {
        console.log('🤖 Using AI-powered analysis');
        
        // Use AI to analyze user query
        const aiAnalysis = await openRouterService.analyzeUserQuery(userMessage);
        context = {
          genre: aiAnalysis.genres.length > 0 ? aiAnalysis.genres : undefined,
          similarTo: aiAnalysis.similarTo || undefined,
          mood: aiAnalysis.mood || undefined,
          year: aiAnalysis.year || undefined,
          rating: aiAnalysis.rating || undefined,
          type: aiAnalysis.type || undefined,
          keywords: aiAnalysis.keywords.length > 0 ? aiAnalysis.keywords : undefined
        };
        
        this.updateContext(context);
        recommendations = await this.generateRecommendations();
        
        // Use AI to generate response
        botResponse = await openRouterService.generateRecommendationResponse(
          userMessage, 
          recommendations, 
          context
        );
      } else {
        console.log('⚠️ AI not configured, using fallback analysis');
        
        // Fallback to basic analysis
        context = this.analyzeUserMessage(userMessage);
        this.updateContext(context);
        recommendations = await this.generateRecommendations();
        botResponse = this.generateBotResponse(userMessage, recommendations);
      }
      
      // Replace loading message with actual response
      const botMessage: ChatMessage = {
        id: `bot_${Date.now()}`,
        type: 'bot',
        content: botResponse,
        timestamp: Date.now(),
        recommendations: recommendations
      };

      // Remove loading message and add bot response
      this.conversationHistory = this.conversationHistory.filter(msg => !msg.isLoading);
      this.conversationHistory.push(botMessage);

    } catch (error) {
      console.error('Error processing message:', error);
      
      // Replace loading message with error response
      const errorMessage: ChatMessage = {
        id: `error_${Date.now()}`,
        type: 'bot',
        content: "Sorry, I encountered an error while finding recommendations. Please try again!",
        timestamp: Date.now()
      };

      this.conversationHistory = this.conversationHistory.filter(msg => !msg.isLoading);
      this.conversationHistory.push(errorMessage);
    }

    return this.conversationHistory;
  }

  // Analyze user message to extract preferences
  private analyzeUserMessage(message: string): RecommendationContext {
    const lowerMessage = message.toLowerCase();
    const context: RecommendationContext = {};

    // Extract genre preferences with more comprehensive keywords
    const genreKeywords = {
      'action': ['action', 'adventure', 'thriller', 'war', 'fighting', 'explosive', 'gun', 'battle', 'combat', 'martial arts', 'superhero', 'spy'],
      'comedy': ['comedy', 'funny', 'humor', 'laugh', 'hilarious', 'comic', 'satire', 'parody', 'stand-up'],
      'drama': ['drama', 'emotional', 'serious', 'deep', 'touching', 'heartfelt', 'moving', 'powerful'],
      'horror': ['horror', 'scary', 'frightening', 'terrifying', 'creepy', 'spooky', 'haunted', 'monster', 'zombie', 'ghost'],
      'sci-fi': ['sci-fi', 'science fiction', 'futuristic', 'space', 'alien', 'robot', 'cyberpunk', 'dystopian', 'time travel', 'apocalypse'],
      'romance': ['romance', 'romantic', 'love', 'relationship', 'dating', 'couple', 'wedding', 'chick flick'],
      'mystery': ['mystery', 'suspense', 'detective', 'crime', 'murder', 'investigation', 'whodunit', 'thriller'],
      'fantasy': ['fantasy', 'magic', 'supernatural', 'mythical', 'wizard', 'dragon', 'medieval', 'fairy tale', 'magical'],
      'documentary': ['documentary', 'real', 'true story', 'factual', 'biography', 'history', 'nature', 'educational'],
      'animation': ['animation', 'animated', 'cartoon', 'pixar', 'disney', 'anime', 'kids'],
      'family': ['family', 'kids', 'children', 'parent', 'family-friendly', 'suitable'],
      'thriller': ['thriller', 'suspense', 'tense', 'edge-of-seat', 'nail-biting'],
      'crime': ['crime', 'gangster', 'mafia', 'heist', 'prison', 'drug', 'underworld']
    };

    for (const [genre, keywords] of Object.entries(genreKeywords)) {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        if (!context.genre) context.genre = [];
        context.genre.push(genre);
      }
    }

    // Extract year preferences with more patterns
    const yearMatch = message.match(/\b(19|20)\d{2}\b/);
    if (yearMatch) {
      context.year = parseInt(yearMatch[0]);
    }

    // Extract decade preferences
    const decadeMatch = message.match(/\b(19|20)\d{0}s\b/);
    if (decadeMatch) {
      const decade = parseInt(decadeMatch[0].replace('s', ''));
      context.year = decade + 5; // Middle of the decade
    }

    // Extract rating preferences with more patterns
    const ratingMatch = message.match(/\b([0-9]|10)\/10\b|\b([0-9]|10) stars?\b|\bhigh rated\b|\bgood rated\b|\bwell rated\b/);
    if (ratingMatch) {
      if (ratingMatch[1] || ratingMatch[2]) {
        context.rating = parseInt(ratingMatch[1] || ratingMatch[2]);
      } else {
        context.rating = 7; // High rated
      }
    }

    // Extract mood preferences with more keywords
    const moodKeywords = {
      'happy': ['happy', 'uplifting', 'feel good', 'cheerful', 'bright', 'positive', 'light', 'fun'],
      'sad': ['sad', 'emotional', 'tearjerker', 'melancholy', 'depressing', 'heartbreaking', 'touching'],
      'excited': ['exciting', 'thrilling', 'adrenaline', 'intense', 'action-packed', 'fast-paced', 'energetic'],
      'relaxed': ['relaxing', 'calm', 'peaceful', 'chill', 'slow', 'quiet', 'gentle', 'easy'],
      'scared': ['scary', 'frightening', 'terrifying', 'horror', 'creepy', 'spooky', 'intense']
    };

    for (const [mood, keywords] of Object.entries(moodKeywords)) {
      if (keywords.some(keyword => lowerMessage.includes(keyword))) {
        context.mood = mood;
        break;
      }
    }

    // Extract "similar to" preferences with more patterns
    const similarPatterns = [
      /similar to (.+?)(?:\s|$)/i,
      /like (.+?)(?:\s|$)/i,
      /movies like (.+?)(?:\s|$)/i,
      /shows like (.+?)(?:\s|$)/i,
      /something like (.+?)(?:\s|$)/i,
      /recommendations like (.+?)(?:\s|$)/i
    ];

    for (const pattern of similarPatterns) {
      const match = message.match(pattern);
      if (match) {
        context.similarTo = match[1].trim();
        break;
      }
    }

    // Extract content type with more patterns
    if (lowerMessage.includes('movie') || lowerMessage.includes('film') || lowerMessage.includes('cinema')) {
      context.type = 'movie';
    } else if (lowerMessage.includes('series') || lowerMessage.includes('show') || lowerMessage.includes('tv') || lowerMessage.includes('episode')) {
      context.type = 'tv';
    }

    // Extract quality preferences
    if (lowerMessage.includes('best') || lowerMessage.includes('top') || lowerMessage.includes('greatest') || lowerMessage.includes('award')) {
      context.rating = 8;
    }

    // Extract keywords with better filtering
    const stopWords = ['like', 'want', 'looking', 'for', 'something', 'good', 'great', 'amazing', 'please', 'help', 'me', 'find', 'recommend', 'suggest'];
    const keywords = message.split(' ')
      .filter(word => 
        word.length > 3 && 
        !stopWords.includes(word.toLowerCase()) &&
        !/^\d+$/.test(word) // Remove pure numbers
      );
    
    if (keywords.length > 0) {
      context.keywords = keywords;
    }

    console.log('🎯 Analyzed context:', context);
    return context;
  }

  // Update current context with new information
  private updateContext(newContext: RecommendationContext): void {
    this.currentContext = {
      ...this.currentContext,
      ...newContext
    };
  }

  // Generate recommendations based on current context
  private async generateRecommendations(): Promise<(Movie | TVSeries)[]> {
    try {
      const recommendations: (Movie | TVSeries)[] = [];
      const context = this.currentContext;

      // Strategy 1: Similar content (highest priority)
      if (context.similarTo) {
        console.log('🎯 Using similar content strategy for:', context.similarTo);
        const similarResults = await this.findSimilarContent(context.similarTo);
        recommendations.push(...similarResults);
      }

      // Strategy 2: Genre-based with smart filtering
      if (context.genre && context.genre.length > 0) {
        console.log('🎯 Using genre strategy for:', context.genre);
        const genreResults = await this.findContentByGenre(context.genre);
        recommendations.push(...genreResults);
      }

      // Strategy 3: Keyword-based search
      if (context.keywords && context.keywords.length > 0) {
        console.log('🎯 Using keyword strategy for:', context.keywords);
        const keywordResults = await this.findContentByKeywords(context.keywords);
        recommendations.push(...keywordResults);
      }

      // Strategy 4: Mood-based recommendations
      if (context.mood && recommendations.length < 6) {
        console.log('🎯 Using mood strategy for:', context.mood);
        const moodResults = await this.findContentByMood(context.mood);
        recommendations.push(...moodResults);
      }

      // Strategy 5: Popular content as fallback
      if (recommendations.length < 4) {
        console.log('🎯 Using popular content fallback');
        const popularResults = await this.findPopularContent(context.type);
        recommendations.push(...popularResults);
      }

      // Apply filters
      let filteredRecommendations = this.removeDuplicates(recommendations);

      // Year filter
      if (context.year) {
        filteredRecommendations = filteredRecommendations.filter(item => 
          Math.abs(item.year - context.year!) <= 3
        );
      }

      // Rating filter
      if (context.rating) {
        filteredRecommendations = filteredRecommendations.filter(item => 
          item.rating >= context.rating! - 0.5
        );
      }

      // Content type filter
      if (context.type && context.type !== 'both') {
        filteredRecommendations = filteredRecommendations.filter(item => 
          item.type === context.type
        );
      }

      // Quality filter - remove very low rated content
      filteredRecommendations = filteredRecommendations.filter(item => 
        item.rating >= 5.5
      );

      // Sort by rating and popularity
      filteredRecommendations.sort((a, b) => {
        // Prioritize higher ratings
        if (Math.abs(a.rating - b.rating) > 0.5) {
          return b.rating - a.rating;
        }
        // Then by year (newer first)
        return b.year - a.year;
      });

      console.log('🎯 Final recommendations count:', filteredRecommendations.length);
      return filteredRecommendations.slice(0, 8);

    } catch (error) {
      console.error('Error generating recommendations:', error);
      return [];
    }
  }

  // Find content similar to a specific title
  private async findSimilarContent(title: string): Promise<(Movie | TVSeries)[]> {
    try {
      // Search for the title first
      const searchResponse = await fetch(
        `https://api.themoviedb.org/3/search/multi?api_key=87c9faf23ab25ddb9721b7f23f0c2579&query=${encodeURIComponent(title)}&language=en-US&page=1`
      );

      if (!searchResponse.ok) return [];

      const searchData = await searchResponse.json();
      const results = searchData.results || [];

      if (results.length === 0) return [];

      // Get the first result and find similar content
      const firstResult = results[0];
      const contentType = firstResult.media_type === 'tv' ? 'tv' : 'movie';
      const contentId = firstResult.id;

      // Get similar content
      const similarResponse = await fetch(
        `https://api.themoviedb.org/3/${contentType}/${contentId}/similar?api_key=87c9faf23ab25ddb9721b7f23f0c2579&language=en-US&page=1`
      );

      if (!similarResponse.ok) return [];

      const similarData = await similarResponse.json();
      const similarResults = this.processTMDBResults(similarData.results || []);

      // Also get recommendations (often better than similar)
      const recommendationsResponse = await fetch(
        `https://api.themoviedb.org/3/${contentType}/${contentId}/recommendations?api_key=87c9faf23ab25ddb9721b7f23f0c2579&language=en-US&page=1`
      );

      let recommendationResults: (Movie | TVSeries)[] = [];
      if (recommendationsResponse.ok) {
        const recommendationsData = await recommendationsResponse.json();
        recommendationResults = this.processTMDBResults(recommendationsData.results || []);
      }

      // Combine and deduplicate results
      const combinedResults = [...similarResults, ...recommendationResults];
      return this.removeDuplicates(combinedResults).slice(0, 8);

    } catch (error) {
      console.error('Error finding similar content:', error);
      return [];
    }
  }

  // Find content by genre
  private async findContentByGenre(genres: string[]): Promise<(Movie | TVSeries)[]> {
    try {
      const genreMap: { [key: string]: number } = {
        'action': 28,
        'adventure': 12,
        'comedy': 35,
        'drama': 18,
        'horror': 27,
        'sci-fi': 878,
        'romance': 10749,
        'mystery': 9648,
        'fantasy': 14,
        'documentary': 99,
        'thriller': 53,
        'animation': 16,
        'family': 10751,
        'crime': 80,
        'war': 10752,
        'western': 37,
        'music': 10402,
        'history': 36
      };

      const genreIds = genres
        .map(genre => genreMap[genre])
        .filter(id => id !== undefined)
        .slice(0, 3); // Limit to 3 genres

      if (genreIds.length === 0) return [];

      const results: (Movie | TVSeries)[] = [];

      // Search movies with better filtering
      const movieResponse = await fetch(
        `https://api.themoviedb.org/3/discover/movie?api_key=87c9faf23ab25ddb9721b7f23f0c2579&with_genres=${genreIds.join(',')}&language=en-US&page=1&sort_by=vote_average.desc&vote_count.gte=100&with_original_language=en`
      );

      if (movieResponse.ok) {
        const movieData = await movieResponse.json();
        results.push(...this.processTMDBResults(movieData.results || []));
      }

      // Search TV shows with better filtering
      const tvResponse = await fetch(
        `https://api.themoviedb.org/3/discover/tv?api_key=87c9faf23ab25ddb9721b7f23f0c2579&with_genres=${genreIds.join(',')}&language=en-US&page=1&sort_by=vote_average.desc&vote_count.gte=50&with_original_language=en`
      );

      if (tvResponse.ok) {
        const tvData = await tvResponse.json();
        results.push(...this.processTMDBResults(tvData.results || []));
      }

      // Sort by rating and remove low-rated content
      return results
        .filter(item => item.rating >= 6.0)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 8);

    } catch (error) {
      console.error('Error finding content by genre:', error);
      return [];
    }
  }

  // Find content by keywords
  private async findContentByKeywords(keywords: string[]): Promise<(Movie | TVSeries)[]> {
    try {
      const query = keywords.join(' ');
      const results: (Movie | TVSeries)[] = [];

      // Search movies
      const movieResponse = await fetch(
        `https://api.themoviedb.org/3/search/movie?api_key=87c9faf23ab25ddb9721b7f23f0c2579&query=${encodeURIComponent(query)}&language=en-US&page=1&sort_by=vote_average.desc`
      );

      if (movieResponse.ok) {
        const movieData = await movieResponse.json();
        results.push(...this.processTMDBResults(movieData.results || []));
      }

      // Search TV shows
      const tvResponse = await fetch(
        `https://api.themoviedb.org/3/search/tv?api_key=87c9faf23ab25ddb9721b7f23f0c2579&query=${encodeURIComponent(query)}&language=en-US&page=1&sort_by=vote_average.desc`
      );

      if (tvResponse.ok) {
        const tvData = await tvResponse.json();
        results.push(...this.processTMDBResults(tvData.results || []));
      }

      // Filter and sort by rating
      return results
        .filter(item => item.rating >= 6.0)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 6);

    } catch (error) {
      console.error('Error finding content by keywords:', error);
      return [];
    }
  }

  // Find content by mood
  private async findContentByMood(mood: string): Promise<(Movie | TVSeries)[]> {
    try {
      const moodGenres: { [key: string]: string[] } = {
        'happy': ['comedy', 'animation', 'family', 'music'],
        'sad': ['drama', 'romance'],
        'excited': ['action', 'adventure', 'thriller', 'sci-fi'],
        'relaxed': ['comedy', 'family', 'documentary'],
        'scared': ['horror', 'thriller', 'mystery']
      };

      const genres = moodGenres[mood] || ['drama'];
      return await this.findContentByGenre(genres);

    } catch (error) {
      console.error('Error finding content by mood:', error);
      return [];
    }
  }

  // Find popular content as fallback
  private async findPopularContent(type?: 'movie' | 'tv' | 'both'): Promise<(Movie | TVSeries)[]> {
    try {
      const results: (Movie | TVSeries)[] = [];

      if (!type || type === 'movie' || type === 'both') {
        const movieResponse = await fetch(
          `https://api.themoviedb.org/3/movie/popular?api_key=87c9faf23ab25ddb9721b7f23f0c2579&language=en-US&page=1`
        );
        if (movieResponse.ok) {
          const movieData = await movieResponse.json();
          results.push(...this.processTMDBResults(movieData.results || []));
        }
      }

      if (!type || type === 'tv' || type === 'both') {
        const tvResponse = await fetch(
          `https://api.themoviedb.org/3/tv/popular?api_key=87c9faf23ab25ddb9721b7f23f0c2579&language=en-US&page=1`
        );
        if (tvResponse.ok) {
          const tvData = await tvResponse.json();
          results.push(...this.processTMDBResults(tvData.results || []));
        }
      }

      return results
        .filter(item => item.rating >= 6.5)
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 6);

    } catch (error) {
      console.error('Error finding popular content:', error);
      return [];
    }
  }

  // Process TMDB API results into our format
  private processTMDBResults(results: any[]): (Movie | TVSeries)[] {
    return results.map(item => ({
      id: item.id.toString(),
      title: item.title || item.name,
      year: new Date(item.release_date || item.first_air_date).getFullYear() || 0,
      rating: item.vote_average || 0,
      genre: item.genre_ids ? item.genre_ids.join(', ') : 'N/A',
      poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : this.getDefaultPoster(),
      backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : this.getDefaultPoster(),
      plot: item.overview || 'No plot available',
      imdbId: item.id.toString(),
      tmdbId: item.id.toString(),
      type: item.media_type === 'tv' ? 'tv' : 'movie',
      // TV-specific properties
      ...(item.media_type === 'tv' && {
        numberOfSeasons: item.number_of_seasons || 0,
        numberOfEpisodes: item.number_of_episodes || 0,
        firstAirDate: item.first_air_date,
        lastAirDate: item.last_air_date,
        status: item.status,
        seasons: []
      })
    }));
  }

  // Remove duplicate recommendations
  private removeDuplicates(recommendations: (Movie | TVSeries)[]): (Movie | TVSeries)[] {
    const seen = new Set();
    return recommendations.filter(item => {
      const key = `${item.id}_${item.type}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // Generate bot response based on context and recommendations
  private generateBotResponse(userMessage: string, recommendations: (Movie | TVSeries)[]): string {
    if (recommendations.length === 0) {
      return "I couldn't find any recommendations based on your request. Could you try being more specific? For example:\n• \"Action movies from 2020\"\n• \"Comedy shows like The Office\"\n• \"Horror movies with high ratings\"\n• \"Something to watch with my family\"\n• \"Best sci-fi series of all time\"";
    }

    const context = this.currentContext;
    let response = "Here are some great recommendations for you! 🎬\n\n";

    // Generate contextual response based on what was found
    if (context.similarTo) {
      response += `Based on "${context.similarTo}", I found these similar titles:\n\n`;
    } else if (context.genre && context.genre.length > 0) {
      const genreText = context.genre.length === 1 ? context.genre[0] : `${context.genre.slice(0, -1).join(', ')} and ${context.genre[context.genre.length - 1]}`;
      response += `Here are some excellent ${genreText} ${context.type || 'movies and shows'}:\n\n`;
    } else if (context.keywords && context.keywords.length > 0) {
      response += `Based on your interest in "${context.keywords.join(' ')}", here's what I found:\n\n`;
    } else if (context.mood) {
      const moodText = {
        'happy': 'uplifting and feel-good',
        'sad': 'emotional and touching',
        'excited': 'thrilling and action-packed',
        'relaxed': 'calm and peaceful',
        'scared': 'scary and intense'
      }[context.mood] || 'great';
      response += `Here are some ${moodText} recommendations:\n\n`;
    } else {
      response += `Here are some recommendations based on your preferences:\n\n`;
    }

    // Add specific details about the recommendations
    const topRated = recommendations.filter(r => r.rating >= 8.0);
    const recent = recommendations.filter(r => r.year >= 2020);
    
    if (topRated.length > 0) {
      response += `⭐ ${topRated.length} of these are highly rated (8.0+)\n`;
    }
    if (recent.length > 0) {
      response += `🆕 ${recent.length} are from 2020 or later\n`;
    }
    response += '\n';

    // Add personality and helpful suggestions
    const personalityResponses = [
      "I think you'll love these!",
      "These should be perfect for you!",
      "I'm excited to share these with you!",
      "These are some of my favorites!",
      "I hope you enjoy these recommendations!",
      "These are handpicked just for you!",
      "I'm confident you'll find something great here!"
    ];

    const randomResponse = personalityResponses[Math.floor(Math.random() * personalityResponses.length)];
    response += `${randomResponse}\n\n`;

    // Add helpful suggestions based on context
    if (context.genre && context.genre.length > 0) {
      response += `💡 Try asking for more specific genres like "thriller" or "romance" for even better results!\n`;
    }
    if (context.year) {
      response += `💡 You can also ask for different time periods like "movies from the 90s" or "recent releases"!\n`;
    }
    if (!context.similarTo) {
      response += `💡 Try "movies like [your favorite title]" for personalized recommendations!\n`;
    }

    response += `\nLet me know what you think, or ask for more specific recommendations! 😊`;

    return response;
  }

  // Get default poster
  private getDefaultPoster(): string {
    return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjgwIiBoZWlnaHQ9IjQwMCIgdmlld0JveD0iMCAwIDI4MCA0MDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyODAiIGhlaWdodD0iNDAwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjE0MCIgeT0iMjAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjOTRBM0I4IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPk5vIEltYWdlPC90ZXh0Pgo8L3N2Zz4K';
  }

  // Get conversation history
  public getConversationHistory(): ChatMessage[] {
    return this.conversationHistory;
  }

  // Clear conversation
  public clearConversation(): void {
    this.conversationHistory = [];
    this.currentContext = {};
  }

  // Get current context
  public getCurrentContext(): RecommendationContext {
    return this.currentContext;
  }
}

// Export singleton instance
export const aiRecommendationService = new AIRecommendationService();
