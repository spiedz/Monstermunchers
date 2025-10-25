import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';

interface FAQItem {
  question: string;
  answer: string | React.ReactElement;
  category: string;
}

const HelpPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const categories = [
    { id: 'all', name: 'All Topics', icon: '📚' },
    { id: 'getting-started', name: 'Getting Started', icon: '🚀' },
    { id: 'playback', name: 'Playback Issues', icon: '▶️' },
    { id: 'features', name: 'Features', icon: '⭐' },
    { id: 'account', name: 'Account & Privacy', icon: '🔒' },
    { id: 'technical', name: 'Technical', icon: '🔧' },
  ];

  const faqs: FAQItem[] = [
    // Getting Started
    {
      category: 'getting-started',
      question: 'What is MonsterMunchers?',
      answer: 'MonsterMunchers is a free content aggregation platform that provides access to thousands of movies, TV series, and anime from multiple streaming sources. We don\'t host content ourselves - we simply provide links to existing streaming services.'
    },
    {
      category: 'getting-started',
      question: 'Do I need to create an account?',
      answer: 'No! MonsterMunchers is completely free and doesn\'t require registration. Your watch history and progress are saved locally in your browser, so no account is needed.'
    },
    {
      category: 'getting-started',
      question: 'How do I search for content?',
      answer: 'Use the search bar at the top of any page. You can search by movie/series title, actor names, or keywords. Use the filters to narrow down results by type (movie/TV/anime), year, rating, and genre.'
    },
    {
      category: 'getting-started',
      question: 'Is MonsterMunchers really free?',
      answer: 'Yes! 100% free with no hidden costs, no subscription fees, and no credit card required. We may display some ads from third-party streaming sources, but the service itself is completely free.'
    },

    // Playback Issues
    {
      category: 'playback',
      question: 'Video won\'t play - what should I do?',
      answer: (
        <div className="space-y-2">
          <p>Try these solutions in order:</p>
          <ol className="list-decimal list-inside space-y-1 ml-4">
            <li>Switch to a different video source using the source selector</li>
            <li>Refresh the page (F5 or Ctrl+R)</li>
            <li>Clear your browser cache and cookies</li>
            <li>Try a different browser (Chrome, Firefox, Edge)</li>
            <li>Disable ad blockers temporarily</li>
            <li>Check your internet connection</li>
          </ol>
          <p className="mt-2">If none work, the content may be temporarily unavailable from all sources.</p>
        </div>
      )
    },
    {
      category: 'playback',
      question: 'Why does the video keep buffering?',
      answer: (
        <div className="space-y-2">
          <p>Buffering is usually caused by:</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>Slow internet:</strong> Ensure you have at least 5 Mbps for HD streaming</li>
            <li><strong>Network congestion:</strong> Try watching during off-peak hours</li>
            <li><strong>Server load:</strong> Switch to a different video source</li>
            <li><strong>Too many tabs:</strong> Close other browser tabs</li>
          </ul>
        </div>
      )
    },
    {
      category: 'playback',
      question: 'The subtitles aren\'t working',
      answer: 'Subtitle availability depends on the streaming source. Try switching to a different source using the source selector. Not all sources provide subtitles for all content.'
    },
    {
      category: 'playback',
      question: 'Can I download videos for offline viewing?',
      answer: 'No, MonsterMunchers only provides streaming links. We don\'t offer download functionality. Content must be streamed online from third-party sources.'
    },

    // Features
    {
      category: 'features',
      question: 'How does the continue watching feature work?',
      answer: 'Your watch progress is automatically saved in your browser\'s local storage. When you return, you\'ll see your recently watched content and can pick up where you left off. This data stays on your device and is never sent to our servers.'
    },
    {
      category: 'features',
      question: 'What are the different video sources?',
      answer: (
        <div className="space-y-2">
          <p>We provide multiple streaming sources for each title:</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>VidZee:</strong> Fast loading, generally reliable</li>
            <li><strong>111Movies:</strong> Good backup source</li>
            <li><strong>VidLink:</strong> Alternative option</li>
            <li><strong>Others:</strong> Additional backup sources</li>
          </ul>
          <p className="mt-2">If one source doesn\'t work, try another!</p>
        </div>
      )
    },
    {
      category: 'features',
      question: 'How do AI recommendations work?',
      answer: 'Our AI chatbot analyzes movie plots, genres, ratings, and viewing patterns to suggest content you might enjoy. The more you use it, the better the recommendations become. Try the AI Assistant in the navigation menu!'
    },
    {
      category: 'features',
      question: 'Can I create a watchlist?',
      answer: 'This feature is coming soon! For now, you can use bookmarks in your browser or join our Discord to get notified when the watchlist feature launches.'
    },

    // Account & Privacy
    {
      category: 'account',
      question: 'What data do you collect?',
      answer: (
        <div className="space-y-2">
          <p>We collect minimal data:</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>Watch history:</strong> Stored locally in your browser only</li>
            <li><strong>Analytics:</strong> Anonymous usage statistics (with your consent)</li>
            <li><strong>No account data:</strong> We don\'t require or store login info</li>
          </ul>
          <p className="mt-2">See our{' '}
            <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
            {' '}for details.
          </p>
        </div>
      )
    },
    {
      category: 'account',
      question: 'How do I clear my watch history?',
      answer: 'Your watch history is stored in your browser. To clear it, clear your browser\'s local storage or site data for monstermunchers.club. This will reset all locally saved data including watch progress.'
    },
    {
      category: 'account',
      question: 'Is my viewing activity private?',
      answer: 'Yes. Your watch history is stored only on your device, not on our servers. We cannot see what you watch. However, third-party streaming sources may have their own privacy policies.'
    },

    // Technical
    {
      category: 'technical',
      question: 'Which browsers are supported?',
      answer: 'MonsterMunchers works best on modern browsers: Chrome, Firefox, Safari, Edge (latest versions). For the best experience, keep your browser updated. Internet Explorer is not supported.'
    },
    {
      category: 'technical',
      question: 'Does MonsterMunchers work on mobile?',
      answer: 'Yes! MonsterMunchers is fully optimized for mobile devices. You can stream on smartphones and tablets using any mobile browser. For iOS users, you can add MonsterMunchers to your home screen for an app-like experience.'
    },
    {
      category: 'technical',
      question: 'Can I use MonsterMunchers with a VPN?',
      answer: 'Yes, you can use a VPN. However, some streaming sources may block VPN connections. If you experience issues, try disabling your VPN or switching to a different video source.'
    },
    {
      category: 'technical',
      question: 'Why do I see ads?',
      answer: 'MonsterMunchers itself is ad-free. However, the third-party streaming sources we link to may display ads. These ads help keep those services free. You can try different sources to find the best viewing experience.'
    },
    {
      category: 'technical',
      question: 'The site is slow - how can I improve performance?',
      answer: (
        <div className="space-y-2">
          <p>Try these optimization tips:</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Clear your browser cache</li>
            <li>Disable browser extensions temporarily</li>
            <li>Close unused tabs</li>
            <li>Check your internet speed</li>
            <li>Use a wired connection instead of Wi-Fi if possible</li>
          </ul>
        </div>
      )
    },
  ];

  const filteredFAQs = faqs.filter(faq => {
    const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
    const matchesSearch = searchQuery === '' || 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (typeof faq.answer === 'string' && faq.answer.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <>
      <SEO
        title="Help Center & FAQ - MonsterMunchers"
        description="Get help with MonsterMunchers. Find answers to common questions about streaming, features, troubleshooting, and more."
        keywords="help, faq, support, troubleshooting, how to, guide, questions"
      />

      <div className="min-h-screen py-12 px-4">
        <div className="container mx-auto max-w-5xl">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Help Center
            </h1>
            <p className="text-xl text-gray-400">
              Find answers to your questions and get the help you need
            </p>
          </div>

          {/* Search */}
          <div className="mb-8">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for help..."
                className="w-full px-6 py-4 bg-dark-secondary border border-white/10 rounded-2xl text-white placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all pl-14"
              />
              <svg className="w-6 h-6 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          {/* Categories */}
          <div className="mb-8">
            <div className="flex flex-wrap gap-3">
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setActiveCategory(category.id)}
                  className={`px-4 py-2 rounded-xl font-medium transition-all duration-300 ${
                    activeCategory === category.id
                      ? 'bg-primary text-white'
                      : 'bg-dark-secondary text-gray-400 hover:text-white hover:bg-dark-tertiary border border-white/10'
                  }`}
                >
                  <span className="mr-2">{category.icon}</span>
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          {/* FAQ List */}
          <div className="space-y-4 mb-12">
            {filteredFAQs.length > 0 ? (
              filteredFAQs.map((faq, index) => (
                <div
                  key={index}
                  className="bg-dark-secondary rounded-xl border border-white/10 overflow-hidden"
                >
                  <button
                    onClick={() => setExpandedIndex(expandedIndex === index ? null : index)}
                    className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-white/5 transition-colors"
                  >
                    <span className="text-white font-semibold pr-4">{faq.question}</span>
                    <svg
                      className={`w-5 h-5 text-primary flex-shrink-0 transition-transform duration-300 ${
                        expandedIndex === index ? 'rotate-180' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {expandedIndex === index && (
                    <div className="px-6 py-4 border-t border-white/10 bg-dark/50">
                      <div className="text-gray-400 leading-relaxed">
                        {typeof faq.answer === 'string' ? <p>{faq.answer}</p> : faq.answer}
                      </div>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="bg-dark-secondary rounded-xl border border-white/10 p-12 text-center">
                <svg className="w-16 h-16 text-gray-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <h3 className="text-xl font-semibold text-white mb-2">No Results Found</h3>
                <p className="text-gray-400">
                  Try different search terms or browse all topics
                </p>
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div className="bg-gradient-to-br from-primary/10 to-secondary/10 rounded-2xl p-8 border border-primary/20">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">Still Need Help?</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Link
                to="/contact"
                className="bg-dark-secondary hover:bg-dark-tertiary border border-white/10 hover:border-primary/30 rounded-xl p-6 transition-all duration-300 group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">Contact Us</h3>
                    <p className="text-gray-400 text-sm">Send us a message</p>
                  </div>
                </div>
              </Link>

              <a
                href="https://discord.com/invite/E8FBMQgpZ8"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-dark-secondary hover:bg-dark-tertiary border border-white/10 hover:border-secondary/30 rounded-xl p-6 transition-all duration-300 group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-secondary/20 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <svg className="w-6 h-6 text-secondary" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">Join Discord</h3>
                    <p className="text-gray-400 text-sm">Get instant help</p>
                  </div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default HelpPage;

