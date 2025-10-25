import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Movie } from '../types/Movie';
import { TVSeries } from '../types/Series';
import { aiRecommendationService } from '../services/aiRecommendationService';
import { openRouterService } from '../services/openRouterService';

interface ChatMessage {
  id: string;
  type: 'user' | 'bot';
  content: string;
  timestamp: number;
  recommendations?: (Movie | TVSeries)[];
  isLoading?: boolean;
}

const AIChatbotPage: React.FC = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isAIConfigured, setIsAIConfigured] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Initialize conversation on component mount
  useEffect(() => {
    const initialMessages = aiRecommendationService.initializeConversation();
    setMessages(initialMessages);
    setIsAIConfigured(openRouterService.isConfigured());
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Handle sending message
  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    setIsTyping(true);

    try {
      const updatedMessages = await aiRecommendationService.processMessage(userMessage);
      setMessages(updatedMessages);
    } catch (error) {
      console.error('Error processing message:', error);
      const errorMessage: ChatMessage = {
        id: `error_${Date.now()}`,
        type: 'bot',
        content: "Sorry, I encountered an error. Please try again!",
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  // Handle Enter key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Handle movie/series click
  const handleRecommendationClick = (item: Movie | TVSeries) => {
    if (item.type === 'tv') {
      navigate(`/series/${item.id}`);
    } else {
      navigate(`/movie/${item.id}`);
    }
  };

  // Format timestamp
  const formatTime = (timestamp: number): string => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Render message content with line breaks
  const renderMessageContent = (content: string) => {
    return content.split('\n').map((line, index) => (
      <span key={index}>
        {line}
        {index < content.split('\n').length - 1 && <br />}
      </span>
    ));
  };

  // Render recommendation cards
  const renderRecommendations = (recommendations: (Movie | TVSeries)[]) => {
    if (!recommendations || recommendations.length === 0) return null;

    return (
      <div className="mt-4 space-y-3">
        <div className="text-sm font-semibold text-primary mb-2">🎬 Recommendations:</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {recommendations.map((item) => (
            <div
              key={`${item.id}_${item.type}`}
              onClick={() => handleRecommendationClick(item)}
              className="bg-white/5 border border-white/10 rounded-lg p-3 hover:bg-white/10 transition-all duration-300 cursor-pointer group"
            >
              <div className="flex gap-3">
                <img
                  src={item.poster}
                  alt={item.title}
                  className="w-16 h-20 object-cover rounded-lg flex-shrink-0"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iODAiIHZpZXdCb3g9IjAgMCA2NCA4MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjgwIiBmaWxsPSIjMzM0MTU1Ii8+Cjx0ZXh0IHg9IjMyIiB5PSI0MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iIzk0QTNCQyIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjEwIj5ObyBJbWFnZTwvdGV4dD4KPC9zdmc+Cg==';
                  }}
                />
                <div className="flex-grow min-w-0">
                  <h4 className="text-white font-medium text-sm group-hover:text-primary transition-colors truncate">
                    {item.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-primary text-xs font-semibold">{item.year}</span>
                    <div className="flex items-center gap-1">
                      <span className="text-yellow-400 text-xs">⭐</span>
                      <span className="text-white text-xs font-semibold">
                        {typeof item.rating === 'number' ? item.rating.toFixed(1) : '0.0'}
                      </span>
                    </div>
                  </div>
                  <div className="text-gray-400 text-xs mt-1 truncate">
                    {item.genre}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className={`text-xs px-2 py-1 rounded ${
                      item.type === 'tv' 
                        ? 'bg-purple-500/20 text-purple-400' 
                        : 'bg-blue-500/20 text-blue-400'
                    }`}>
                      {item.type === 'tv' ? '📺 Series' : '🎬 Movie'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Quick suggestion buttons
  const quickSuggestions = [
    "Action movies like John Wick",
    "Comedy shows like The Office",
    "Horror movies with high ratings",
    "Best sci-fi series of all time",
    "Romantic comedies from 2020",
    "Something to watch with family",
    "Thriller movies that will keep me on edge",
    "Animated movies for kids",
    "Documentaries about nature",
    "Crime series like Breaking Bad"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark to-dark-secondary">
      {/* Header */}
      <div className="bg-dark-secondary/95 backdrop-blur-lg border-b border-white/10 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/')}
                className="flex items-center gap-2 px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white hover:bg-white/20 transition-colors text-sm"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </button>
              <div>
                <h1 className="text-xl font-bold text-white">AI Movie Assistant</h1>
                <p className="text-sm text-gray-400">Get personalized recommendations</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm text-gray-400">Online</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isAIConfigured ? 'bg-blue-400' : 'bg-yellow-400'}`}></div>
                <span className="text-sm text-gray-400">
                  {isAIConfigured ? 'AI Powered' : 'Basic Mode'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI Setup Notice */}
      {!isAIConfigured && (
        <div className="container mx-auto px-4 py-4">
          <div className="max-w-4xl mx-auto">
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-yellow-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <div>
                  <h4 className="text-yellow-400 font-medium text-sm mb-2">🤖 AI Not Configured</h4>
                  <p className="text-yellow-300 text-xs mb-2">
                    For the best experience, set up AI-powered recommendations. See <code className="bg-yellow-500/20 px-1 rounded">AI_SETUP.md</code> for instructions.
                  </p>
                  <p className="text-yellow-300 text-xs">
                    Currently running in basic mode with keyword matching.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chat Container */}
      <div className="container mx-auto px-4 py-6">
        <div className="max-w-4xl mx-auto">
          {/* Chat Messages */}
          <div className="bg-white/5 border border-white/10 rounded-2xl h-[600px] overflow-y-auto p-6 mb-6">
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                      message.type === 'user'
                        ? 'bg-primary text-white'
                        : 'bg-white/10 text-gray-100'
                    }`}
                  >
                    <div className="text-sm">
                      {renderMessageContent(message.content)}
                    </div>
                    <div className="text-xs opacity-70 mt-1">
                      {formatTime(message.timestamp)}
                    </div>
                    {message.recommendations && renderRecommendations(message.recommendations)}
                  </div>
                </div>
              ))}
              
              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-white/10 text-gray-100 rounded-2xl px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                      </div>
                      <span className="text-sm">AI is thinking...</span>
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Quick Suggestions */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Quick suggestions:</h3>
            <div className="flex flex-wrap gap-2">
              {quickSuggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => setInputValue(suggestion)}
                  className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-gray-300 hover:bg-white/10 hover:border-primary/50 transition-all duration-300"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>

          {/* Input Area */}
          <div className="flex gap-3">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me about movies or shows you'd like to watch..."
              className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
              disabled={isTyping}
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isTyping}
              className="px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center gap-2"
            >
              {isTyping ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                  </svg>
                  Send
                </>
              )}
            </button>
          </div>

          {/* Tips */}
          <div className="mt-6 bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-blue-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <h4 className="text-blue-400 font-medium text-sm mb-2">💡 Tips for better recommendations:</h4>
                <ul className="text-blue-300 text-xs space-y-1">
                  <li>• Be specific about genres, years, or ratings you prefer</li>
                  <li>• Mention movies or shows you liked to find similar content</li>
                  <li>• Describe your mood or what you're in the mood for</li>
                  <li>• Ask for movies, series, or both</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIChatbotPage;
