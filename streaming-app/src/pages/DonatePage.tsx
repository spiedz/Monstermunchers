import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';

const DonatePage: React.FC = () => {
  const [copiedAddress, setCopiedAddress] = useState<string | null>(null);

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAddress(type);
    setTimeout(() => setCopiedAddress(null), 2000);
  };

  // * Donation platforms
  const donationPlatforms = [
    {
      name: 'Buy Me a Coffee',
      icon: '☕',
      description: 'Support us with a one-time coffee donation',
      url: 'https://buymeacoffee.com/monstermunchers', // TODO: Replace with your actual link
      color: 'from-yellow-500 to-orange-500',
      buttonColor: 'bg-yellow-500 hover:bg-yellow-600',
      popular: true,
    },
    {
      name: 'Ko-fi',
      icon: '🎨',
      description: 'Support our work on Ko-fi',
      url: 'https://ko-fi.com/monstermunchers', // TODO: Replace with your actual link
      color: 'from-pink-500 to-red-500',
      buttonColor: 'bg-pink-500 hover:bg-pink-600',
      popular: false,
    },
    {
      name: 'Patreon',
      icon: '🎭',
      description: 'Become a patron with monthly support',
      url: 'https://patreon.com/monstermunchers', // TODO: Replace with your actual link
      color: 'from-orange-500 to-red-500',
      buttonColor: 'bg-orange-500 hover:bg-orange-600',
      popular: false,
    },
  ];

  // * Crypto addresses (optional)
  const cryptoAddresses = [
    {
      name: 'Bitcoin (BTC)',
      symbol: '₿',
      address: 'bc1prnxp9qzymdsu2wvhvh39y3c3vq7mzv27easjc8pwcvp8ln44jf2qf28law', // TODO: Replace with your actual address
      color: 'text-orange-400',
    },
    {
      name: 'Ethereum (ETH)',
      symbol: 'Ξ',
      address: '0x25EEBa2B2c87C7ceE7E3A54836A1033c40d80F9e', // TODO: Replace with your actual address
      color: 'text-blue-400',
    },
    {
      name: 'Solana (SOL)',
      symbol: '◎',
      address: '7Q7zfvoxkPHNKzoMSFjmVsiRDKvko1wwMeXa9LLX58mg', // TODO: Replace with your actual Solana address
      color: 'text-purple-400',
    },
  ];

  return (
    <>
      <SEO
        title="Support MonsterMunchers - Donate & Help Us Grow"
        description="Love MonsterMunchers? Support us to keep the platform free and ad-free. Every donation helps us maintain servers, add features, and improve your experience."
        keywords="donate, support, buy me a coffee, ko-fi, patreon, crypto, bitcoin, ethereum, contribute"
      />

      <div className="min-h-screen py-12 px-4">
        <div className="container mx-auto max-w-6xl">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-block mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center">
                <span className="text-4xl">❤️</span>
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Support MonsterMunchers
            </h1>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Help us keep MonsterMunchers free, fast, and ad-free for everyone. Your support makes a huge difference! 🎉
            </p>
          </div>

          {/* Monthly Funding Goal - NEW */}
          <div className="bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-2xl p-8 mb-8 border border-green-500/30">
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-white mb-2">💰 Monthly Funding Goal</h2>
              <p className="text-gray-400">Help us cover our hosting costs and keep MonsterMunchers running!</p>
            </div>
            
            <div className="max-w-2xl mx-auto">
              {/* Progress Bar */}
              <div className="bg-dark-secondary rounded-full h-8 overflow-hidden mb-4 border border-white/10">
                <div 
                  className="bg-gradient-to-r from-green-500 to-emerald-500 h-full flex items-center justify-center transition-all duration-1000 ease-out"
                  style={{ width: '0%' }} // TODO: Update this dynamically based on actual donations
                >
                  <span className="text-white font-bold text-sm">£0 / £10</span>
                </div>
              </div>
              
              {/* Goal Details */}
              <div className="grid md:grid-cols-2 gap-4 mb-6">
                <div className="bg-dark-secondary rounded-xl p-4 border border-white/5 text-center">
                  <p className="text-gray-400 text-sm mb-1">Monthly Goal</p>
                  <p className="text-white font-bold text-2xl">£10</p>
                  <p className="text-gray-500 text-xs mt-1">Server hosting costs</p>
                </div>
                <div className="bg-dark-secondary rounded-xl p-4 border border-white/5 text-center">
                  <p className="text-gray-400 text-sm mb-1">Current Progress</p>
                  <p className="text-green-400 font-bold text-2xl">£0</p>
                  <p className="text-gray-500 text-xs mt-1">0% of goal reached</p>
                </div>
              </div>
              
              {/* Transparency Message */}
              <div className="bg-dark rounded-xl p-6 border border-white/5">
                <div className="flex items-start gap-3">
                  <span className="text-2xl flex-shrink-0">💡</span>
                  <div>
                    <h3 className="text-white font-semibold mb-2">100% Transparency</h3>
                    <p className="text-gray-400 text-sm leading-relaxed">
                      Our hosting costs are <strong className="text-white">just £10/month</strong>. That's it! 
                      Every penny you donate goes directly to keeping the servers running and the site free for everyone. 
                      Any extra donations will be saved for future improvements and features. 
                      We'll update this progress bar monthly so you can see exactly where your support goes.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Supporter Perks Section */}
          <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-2xl p-8 mb-8 border border-purple-500/30">
            <h2 className="text-2xl font-bold text-white mb-2 text-center">💎 Supporter Perks</h2>
            <p className="text-gray-400 text-center mb-8">Get exclusive benefits when you support MonsterMunchers!</p>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-dark-secondary/50 rounded-xl p-6 border border-purple-500/20 hover:border-purple-500/40 transition-colors">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">💎</span>
                </div>
                <h3 className="text-white font-bold mb-2">Discord Role</h3>
                <p className="text-gray-400 text-sm">
                  Get the exclusive <span className="text-purple-400 font-semibold">💎 Supporter</span> role in our Discord server
                </p>
              </div>

              <div className="bg-dark-secondary/50 rounded-xl p-6 border border-pink-500/20 hover:border-pink-500/40 transition-colors">
                <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-red-500 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">🎬</span>
                </div>
                <h3 className="text-white font-bold mb-2">Early Access</h3>
                <p className="text-gray-400 text-sm">
                  Be the first to test new features before they launch to everyone
                </p>
              </div>

              <div className="bg-dark-secondary/50 rounded-xl p-6 border border-red-500/20 hover:border-red-500/40 transition-colors">
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-orange-500 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">🏆</span>
                </div>
                <h3 className="text-white font-bold mb-2">Supporter Wall</h3>
                <p className="text-gray-400 text-sm">
                  Get your name featured on our website (optional, if you want!)
                </p>
              </div>

              <div className="bg-dark-secondary/50 rounded-xl p-6 border border-orange-500/20 hover:border-orange-500/40 transition-colors">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-yellow-500 rounded-lg flex items-center justify-center mb-4">
                  <span className="text-2xl">🎁</span>
                </div>
                <h3 className="text-white font-bold mb-2">Community Events</h3>
                <p className="text-gray-400 text-sm">
                  Priority access to movie nights, giveaways, and special events
                </p>
              </div>
            </div>

            <div className="mt-6 text-center">
              <p className="text-gray-400 text-sm">
                💡 <span className="text-white font-semibold">Plus:</span> Access to supporters-only Discord channel, feature polls, and direct feedback to the dev team!
              </p>
            </div>
          </div>

          {/* Why Support Section */}
          <div className="bg-gradient-to-br from-primary/10 to-secondary/10 rounded-2xl p-8 mb-12 border border-primary/20">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">Why Support Us?</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-primary/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">🚀</span>
                </div>
                <h3 className="text-white font-semibold mb-2">Keep It Free</h3>
                <p className="text-gray-400 text-sm">
                  Help us maintain a completely free streaming platform for everyone
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-secondary/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">⚡</span>
                </div>
                <h3 className="text-white font-semibold mb-2">Faster Servers</h3>
                <p className="text-gray-400 text-sm">
                  Better infrastructure means faster loading and less buffering
                </p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-accent/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <span className="text-3xl">✨</span>
                </div>
                <h3 className="text-white font-semibold mb-2">New Features</h3>
                <p className="text-gray-400 text-sm">
                  Fund development of new features and improvements
                </p>
              </div>
            </div>
          </div>

          {/* Donation Platforms */}
          <div className="mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">Choose Your Platform</h2>
            <div className="grid md:grid-cols-2 gap-6">
              {donationPlatforms.map((platform, index) => (
                <div
                  key={index}
                  className={`relative bg-dark-secondary rounded-2xl p-6 border border-white/10 hover:border-white/20 transition-all duration-300 ${
                    platform.popular ? 'ring-2 ring-primary/50' : ''
                  }`}
                >
                  {platform.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary px-4 py-1 rounded-full text-white text-xs font-semibold">
                      Popular
                    </div>
                  )}
                  <div className="flex items-start gap-4 mb-4">
                    <div className={`w-16 h-16 bg-gradient-to-br ${platform.color} rounded-xl flex items-center justify-center flex-shrink-0`}>
                      <span className="text-3xl">{platform.icon}</span>
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-white mb-2">{platform.name}</h3>
                      <p className="text-gray-400 text-sm">{platform.description}</p>
                    </div>
                  </div>
                  <a
                    href={platform.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`block w-full ${platform.buttonColor} text-white text-center py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-[1.02]`}
                  >
                    Donate via {platform.name}
                  </a>
                </div>
              ))}
            </div>
          </div>

          {/* Crypto Donations (Optional) */}
          <div className="mb-12">
            <div className="bg-dark-secondary rounded-2xl p-8 border border-white/10">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">Cryptocurrency Donations</h2>
                <p className="text-gray-400">Prefer crypto? We accept Bitcoin and Ethereum</p>
              </div>
              <div className="grid md:grid-cols-2 gap-6">
                {cryptoAddresses.map((crypto, index) => (
                  <div key={index} className="bg-dark rounded-xl p-6 border border-white/10">
                    <div className="flex items-center gap-3 mb-4">
                      <span className={`text-3xl ${crypto.color}`}>{crypto.symbol}</span>
                      <h3 className="text-white font-semibold text-lg">{crypto.name}</h3>
                    </div>
                    <div className="bg-black/30 rounded-lg p-3 mb-3">
                      <p className="text-gray-300 text-sm font-mono break-all">{crypto.address}</p>
                    </div>
                    <button
                      onClick={() => copyToClipboard(crypto.address, crypto.name)}
                      className="w-full bg-white/10 hover:bg-white/20 text-white py-2 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2"
                    >
                      {copiedAddress === crypto.name ? (
                        <>
                          <svg className="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          Copied!
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                          Copy Address
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Other Ways to Support */}
          <div className="bg-dark-secondary rounded-2xl p-8 border border-white/10 mb-12">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">Other Ways to Support</h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-purple-400" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                  </svg>
                </div>
                <h3 className="text-white font-semibold mb-2">Join Discord</h3>
                <p className="text-gray-400 text-sm mb-4">
                  Join our community and help others
                </p>
                <a
                  href="https://discord.com/invite/E8FBMQgpZ8"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Join Now
                </a>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-green-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                </div>
                <h3 className="text-white font-semibold mb-2">Share the Site</h3>
                <p className="text-gray-400 text-sm mb-4">
                  Tell your friends about MonsterMunchers
                </p>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText('https://monstermunchers.club');
                    setCopiedAddress('url');
                    setTimeout(() => setCopiedAddress(null), 2000);
                  }}
                  className="inline-block bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  {copiedAddress === 'url' ? 'Copied!' : 'Copy Link'}
                </button>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-500/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                  </svg>
                </div>
                <h3 className="text-white font-semibold mb-2">Give Feedback</h3>
                <p className="text-gray-400 text-sm mb-4">
                  Help us improve with your suggestions
                </p>
                <Link
                  to="/contact"
                  className="inline-block bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Send Feedback
                </Link>
              </div>
            </div>
          </div>

          {/* Thank You Message */}
          <div className="text-center bg-gradient-to-r from-primary/20 to-secondary/20 rounded-2xl p-8 border border-primary/30">
            <h2 className="text-3xl font-bold text-white mb-4">Thank You! 💖</h2>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto mb-6">
              Every contribution, no matter how small, helps us keep MonsterMunchers running and improving. 
              We're grateful for your support and for being part of our community!
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-sm text-gray-400">
              <span>🎬 Free Streaming</span>
              <span>•</span>
              <span>🚀 Fast Servers</span>
              <span>•</span>
              <span>✨ New Features</span>
              <span>•</span>
              <span>❤️ Community Driven</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default DonatePage;
