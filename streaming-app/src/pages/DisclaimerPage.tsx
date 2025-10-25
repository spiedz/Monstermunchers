import React from 'react';
import { Helmet } from 'react-helmet-async';

const DisclaimerPage: React.FC = () => {
  return (
    <>
      <Helmet>
        <title>Disclaimer - MonsterMunchers</title>
        <meta name="description" content="Important legal disclaimers about MonsterMunchers streaming service, content sources, and user responsibilities." />
        <meta name="robots" content="index, follow" />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-dark to-dark-secondary py-12" style={{marginTop: '80px'}}>
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-primary/20 rounded-2xl">
                <span className="text-4xl">⚠️</span>
              </div>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Disclaimer
            </h1>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              Important legal information about our service
            </p>
            <p className="text-sm text-gray-400 mt-4">
              Last Updated: January 2025
            </p>
          </div>

          {/* Main Content */}
          <div className="space-y-8">
            {/* General Disclaimer */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-yellow-500/20 rounded-xl">
                  <span className="text-yellow-400 text-2xl">📋</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">General Disclaimer</h2>
                  <p className="text-gray-300 leading-relaxed">
                    The information provided by MonsterMunchers ("we," "us," or "our") on our website is for general informational purposes only. All information on the site is provided in good faith; however, we make no representation or warranty of any kind, express or implied, regarding the accuracy, adequacy, validity, reliability, availability, or completeness of any information on the site.
                  </p>
                </div>
              </div>
            </div>

            {/* Content Disclaimer */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-red-500/20 rounded-xl">
                  <span className="text-red-400 text-2xl">🎬</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Content Disclaimer</h2>
                  <div className="space-y-4 text-gray-300">
                    <p className="leading-relaxed">
                      <strong className="text-white">MonsterMunchers is a content aggregation platform.</strong> We do not host, store, or upload any video files on our servers. All content is embedded from third-party sources via iframe embeds.
                    </p>
                    
                    <div className="bg-dark/50 border border-white/5 rounded-xl p-4 space-y-3">
                      <p className="flex items-start gap-2">
                        <span className="text-yellow-400 mt-1">⚠️</span>
                        <span>We do not own, operate, or control the video streaming servers</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <span className="text-yellow-400 mt-1">⚠️</span>
                        <span>We are not responsible for the content hosted on third-party platforms</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <span className="text-yellow-400 mt-1">⚠️</span>
                        <span>We cannot guarantee the availability, quality, or legality of embedded content</span>
                      </p>
                      <p className="flex items-start gap-2">
                        <span className="text-yellow-400 mt-1">⚠️</span>
                        <span>All content is provided "as is" without warranties of any kind</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Copyright Disclaimer */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-blue-500/20 rounded-xl">
                  <span className="text-blue-400 text-2xl">©️</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Copyright & Intellectual Property</h2>
                  <p className="text-gray-300 leading-relaxed mb-4">
                    All trademarks, logos, and brand names displayed on MonsterMunchers are the property of their respective owners. We do not claim ownership of any copyrighted materials.
                  </p>
                  <p className="text-gray-300 leading-relaxed">
                    If you believe your copyrighted work has been infringed, please review our <a href="/dmca" className="text-primary hover:underline">DMCA Policy</a> and submit a takedown notice. We take copyright infringement seriously and will respond promptly to valid claims.
                  </p>
                </div>
              </div>
            </div>

            {/* Third-Party Links */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-purple-500/20 rounded-xl">
                  <span className="text-purple-400 text-2xl">🔗</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Third-Party Links & Services</h2>
                  <p className="text-gray-300 leading-relaxed mb-4">
                    Our website contains links to third-party websites and services, including:
                  </p>
                  <ul className="space-y-2 text-gray-300 mb-4">
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span>Video streaming platforms (VidZee, VidKing, Mapple, VidLink, etc.)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span>Movie databases (TMDB, IMDB)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span>Affiliate partners and advertisers</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span>Social media platforms</span>
                    </li>
                  </ul>
                  <p className="text-gray-300 leading-relaxed">
                    <strong className="text-white">We have no control over</strong> and assume no responsibility for the content, privacy policies, or practices of any third-party websites or services. We strongly advise you to review the terms and privacy policies of any third-party sites you visit.
                  </p>
                </div>
              </div>
            </div>

            {/* Accuracy Disclaimer */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-green-500/20 rounded-xl">
                  <span className="text-green-400 text-2xl">📊</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Information Accuracy</h2>
                  <p className="text-gray-300 leading-relaxed">
                    While we strive to provide accurate and up-to-date information about movies, TV shows, and streaming content, we cannot guarantee the completeness or accuracy of all information displayed. Movie details, release dates, ratings, and availability are sourced from third-party databases and may contain errors or become outdated.
                  </p>
                </div>
              </div>
            </div>

            {/* No Endorsement */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-orange-500/20 rounded-xl">
                  <span className="text-orange-400 text-2xl">🤝</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">No Endorsement</h2>
                  <p className="text-gray-300 leading-relaxed">
                    The appearance of third-party advertisements, links, or embedded content on our website does not constitute an endorsement, guarantee, warranty, or recommendation by MonsterMunchers. We are not affiliated with, endorsed by, or officially connected with any movie studios, production companies, or streaming services mentioned on this site.
                  </p>
                </div>
              </div>
            </div>

            {/* Liability Disclaimer */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-red-500/20 rounded-xl">
                  <span className="text-red-400 text-2xl">⚖️</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Limitation of Liability</h2>
                  <p className="text-gray-300 leading-relaxed mb-4">
                    <strong className="text-white">Under no circumstances shall MonsterMunchers be liable for any:</strong>
                  </p>
                  <ul className="space-y-2 text-gray-300">
                    <li className="flex items-start gap-2">
                      <span className="text-red-400 mt-1">✗</span>
                      <span>Direct, indirect, incidental, consequential, or punitive damages</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-red-400 mt-1">✗</span>
                      <span>Loss of profits, revenue, data, or use</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-red-400 mt-1">✗</span>
                      <span>Damages arising from third-party content or services</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-red-400 mt-1">✗</span>
                      <span>Viruses, malware, or security breaches from third-party sources</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-red-400 mt-1">✗</span>
                      <span>Unauthorized access to or use of our servers</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* User Responsibility */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-cyan-500/20 rounded-xl">
                  <span className="text-cyan-400 text-2xl">👤</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">User Responsibility</h2>
                  <p className="text-gray-300 leading-relaxed mb-4">
                    By using MonsterMunchers, you acknowledge and agree that:
                  </p>
                  <ul className="space-y-2 text-gray-300">
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-1">✓</span>
                      <span>You are solely responsible for your use of our service</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-1">✓</span>
                      <span>You must comply with all applicable laws and regulations</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-1">✓</span>
                      <span>You understand the risks associated with streaming content from third parties</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-green-400 mt-1">✓</span>
                      <span>You should verify the legality of content in your jurisdiction</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Changes to Disclaimer */}
            <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
              <div className="flex items-start gap-4 mb-6">
                <div className="p-3 bg-pink-500/20 rounded-xl">
                  <span className="text-pink-400 text-2xl">🔄</span>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white mb-3">Changes to This Disclaimer</h2>
                  <p className="text-gray-300 leading-relaxed">
                    We reserve the right to modify this disclaimer at any time. Changes will be effective immediately upon posting to the website. Your continued use of MonsterMunchers after any changes constitutes acceptance of the updated disclaimer.
                  </p>
                </div>
              </div>
            </div>

            {/* Contact */}
            <div className="bg-gradient-to-r from-primary/20 to-secondary/20 border border-white/10 rounded-2xl p-8">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-4">Questions or Concerns?</h2>
                <p className="text-gray-300 mb-6">
                  If you have any questions about this disclaimer, please contact us.
                </p>
                <a
                  href="/contact"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl font-semibold transition-colors"
                >
                  <span>📧</span>
                  Contact Us
                </a>
              </div>
            </div>

            {/* Related Links */}
            <div className="bg-dark-secondary/30 border border-white/5 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Related Legal Pages</h3>
              <div className="flex flex-wrap gap-3">
                <a href="/terms" className="text-primary hover:text-primary-dark transition-colors">Terms of Service</a>
                <span className="text-gray-600">•</span>
                <a href="/privacy" className="text-primary hover:text-primary-dark transition-colors">Privacy Policy</a>
                <span className="text-gray-600">•</span>
                <a href="/dmca" className="text-primary hover:text-primary-dark transition-colors">DMCA Policy</a>
                <span className="text-gray-600">•</span>
                <a href="/cookie-policy" className="text-primary hover:text-primary-dark transition-colors">Cookie Policy</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default DisclaimerPage;




















