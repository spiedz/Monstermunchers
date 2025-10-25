import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';

const TermsPage: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <>
      <SEO
        title="Terms of Service - MonsterMunchers"
        description="Terms of Service and User Agreement for MonsterMunchers streaming platform."
        keywords="terms of service, terms, conditions, user agreement, legal"
      />

      <div className="min-h-screen py-12 px-4">
        <div className="container mx-auto max-w-4xl">
          {/* Header */}
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Terms of Service
            </h1>
            <p className="text-xl text-gray-400">
              Last updated: October {currentYear}
            </p>
          </div>

          {/* Content */}
          <div className="bg-dark-secondary rounded-2xl p-8 border border-white/10 space-y-8">
            
            {/* Section 1 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">1. Acceptance of Terms</h2>
              <div className="text-gray-400 space-y-3">
                <p>
                  By accessing and using MonsterMunchers ("the Service"), you accept and agree to be bound by the terms and provisions of this agreement.
                </p>
                <p>
                  If you do not agree to these Terms of Service, please do not use the Service.
                </p>
              </div>
            </section>

            {/* Section 2 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">2. Description of Service</h2>
              <div className="text-gray-400 space-y-3">
                <p>
                  MonsterMunchers is a content aggregation platform that provides links to third-party streaming sources. We do not host, upload, or store any video content on our servers.
                </p>
                <p>
                  The Service allows users to:
                </p>
                <ul className="list-disc list-inside pl-4 space-y-2">
                  <li>Browse and search for movies, TV series, and anime</li>
                  <li>Access streaming links from third-party sources</li>
                  <li>Track their watch progress locally</li>
                  <li>Receive AI-powered content recommendations</li>
                </ul>
              </div>
            </section>

            {/* Section 3 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">3. Content Disclaimer</h2>
              <div className="text-gray-400 space-y-3">
                <p className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 text-yellow-200">
                  <strong>Important:</strong> MonsterMunchers does not host, upload, or own any video content. All streaming links direct to third-party websites. We are not responsible for the content, accuracy, or availability of these external sites.
                </p>
                <p>
                  We respect intellectual property rights and comply with the Digital Millennium Copyright Act (DMCA). If you believe your copyright has been infringed, please refer to our{' '}
                  <Link to="/dmca" className="text-primary hover:underline">
                    DMCA Policy
                  </Link>.
                </p>
              </div>
            </section>

            {/* Section 4 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">4. User Responsibilities</h2>
              <div className="text-gray-400 space-y-3">
                <p>By using the Service, you agree to:</p>
                <ul className="list-disc list-inside pl-4 space-y-2">
                  <li>Use the Service only for lawful purposes</li>
                  <li>Not attempt to circumvent any security features</li>
                  <li>Not use automated systems (bots, scrapers) without permission</li>
                  <li>Not misuse or overload our servers</li>
                  <li>Respect the terms of service of third-party streaming sources</li>
                  <li>Not engage in any activity that could harm the Service or other users</li>
                </ul>
              </div>
            </section>

            {/* Section 5 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">5. Privacy</h2>
              <div className="text-gray-400 space-y-3">
                <p>
                  Your privacy is important to us. Please review our{' '}
                  <Link to="/privacy" className="text-primary hover:underline">
                    Privacy Policy
                  </Link>
                  {' '}to understand how we collect, use, and protect your information.
                </p>
                <p>
                  Key points:
                </p>
                <ul className="list-disc list-inside pl-4 space-y-2">
                  <li>We do not require user registration</li>
                  <li>Watch progress is stored locally in your browser</li>
                  <li>We use analytics to improve the Service</li>
                  <li>We use cookies for functionality and analytics</li>
                </ul>
              </div>
            </section>

            {/* Section 6 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">6. Age Restrictions</h2>
              <div className="text-gray-400 space-y-3">
                <p>
                  You must be at least 13 years old to use this Service. If you are under 18, you should have parental permission to use the Service.
                </p>
                <p>
                  Some content may not be suitable for all ages. Parental discretion is advised.
                </p>
              </div>
            </section>

            {/* Section 7 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">7. Disclaimer of Warranties</h2>
              <div className="text-gray-400 space-y-3">
                <p className="uppercase font-semibold text-white">
                  The Service is provided "as is" and "as available" without any warranties of any kind.
                </p>
                <p>
                  We do not guarantee that:
                </p>
                <ul className="list-disc list-inside pl-4 space-y-2">
                  <li>The Service will be uninterrupted or error-free</li>
                  <li>Streaming links will always be available or functional</li>
                  <li>Content information will be accurate or complete</li>
                  <li>The Service will meet your specific requirements</li>
                </ul>
              </div>
            </section>

            {/* Section 8 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">8. Limitation of Liability</h2>
              <div className="text-gray-400 space-y-3">
                <p>
                  To the fullest extent permitted by law, MonsterMunchers and its operators shall not be liable for any:
                </p>
                <ul className="list-disc list-inside pl-4 space-y-2">
                  <li>Indirect, incidental, special, or consequential damages</li>
                  <li>Loss of profits, data, or use</li>
                  <li>Damages arising from third-party content or websites</li>
                  <li>Interruption of service or loss of access</li>
                </ul>
              </div>
            </section>

            {/* Section 9 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">9. Third-Party Links</h2>
              <div className="text-gray-400 space-y-3">
                <p>
                  The Service contains links to third-party websites and services. We are not responsible for:
                </p>
                <ul className="list-disc list-inside pl-4 space-y-2">
                  <li>The content or practices of third-party sites</li>
                  <li>The availability or quality of streaming sources</li>
                  <li>Any damages or issues arising from your use of third-party sites</li>
                </ul>
                <p>
                  Your use of third-party sites is at your own risk and subject to their terms of service.
                </p>
              </div>
            </section>

            {/* Section 10 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">10. Changes to Terms</h2>
              <div className="text-gray-400 space-y-3">
                <p>
                  We reserve the right to modify these Terms of Service at any time. Changes will be effective immediately upon posting to this page.
                </p>
                <p>
                  Your continued use of the Service after changes constitutes acceptance of the modified terms.
                </p>
              </div>
            </section>

            {/* Section 11 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">11. Termination</h2>
              <div className="text-gray-400 space-y-3">
                <p>
                  We reserve the right to terminate or suspend access to the Service at any time, without notice, for any reason, including:
                </p>
                <ul className="list-disc list-inside pl-4 space-y-2">
                  <li>Violation of these Terms of Service</li>
                  <li>Abusive or harmful behavior</li>
                  <li>Technical or security reasons</li>
                </ul>
              </div>
            </section>

            {/* Section 12 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">12. Governing Law</h2>
              <div className="text-gray-400 space-y-3">
                <p>
                  These Terms of Service shall be governed by and construed in accordance with applicable laws, without regard to conflict of law principles.
                </p>
              </div>
            </section>

            {/* Section 13 */}
            <section>
              <h2 className="text-2xl font-bold text-white mb-4">13. Contact Information</h2>
              <div className="text-gray-400 space-y-3">
                <p>
                  If you have any questions about these Terms of Service, please contact us:
                </p>
                <div className="bg-dark border border-white/10 rounded-lg p-4 space-y-2">
                  <p className="flex items-center gap-2">
                    <span className="text-primary">📧</span>
                    <Link to="/contact" className="text-primary hover:underline">
                      Contact Form
                    </Link>
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="text-primary">💬</span>
                    <a
                      href="https://discord.gg/E8FBMQgpZ8"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      Discord Community
                    </a>
                  </p>
                </div>
              </div>
            </section>

            {/* Acknowledgment */}
            <section className="border-t border-white/10 pt-8">
              <div className="bg-primary/10 border border-primary/20 rounded-lg p-6">
                <p className="text-white font-semibold mb-2">
                  Acknowledgment
                </p>
                <p className="text-gray-400">
                  By using MonsterMunchers, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
                </p>
              </div>
            </section>
          </div>

          {/* Footer Navigation */}
          <div className="mt-8 flex flex-wrap gap-4 justify-center text-sm">
            <Link to="/privacy" className="text-gray-400 hover:text-primary transition-colors">
              Privacy Policy
            </Link>
            <span className="text-gray-600">•</span>
            <Link to="/dmca" className="text-gray-400 hover:text-primary transition-colors">
              DMCA Policy
            </Link>
            <span className="text-gray-600">•</span>
            <Link to="/contact" className="text-gray-400 hover:text-primary transition-colors">
              Contact Us
            </Link>
            <span className="text-gray-600">•</span>
            <Link to="/" className="text-gray-400 hover:text-primary transition-colors">
              Home
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};

export default TermsPage;






















