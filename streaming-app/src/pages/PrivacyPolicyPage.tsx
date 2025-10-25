/**
 * Privacy Policy Page
 * Displays the website's privacy policy
 */

import React from 'react';
import SEO from '../components/SEO';

const PrivacyPolicyPage: React.FC = () => {
  return (
    <>
      <SEO
        title="Privacy Policy - MonsterMunchers"
        description="Privacy policy for MonsterMunchers streaming platform. Learn how we protect your personal information and data."
        keywords="privacy policy, data protection, personal information, streaming platform"
      />

      <div className="min-h-screen bg-gradient-to-br from-dark to-dark-secondary">
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl font-bold text-white mb-8">Privacy Policy</h1>

            <div className="bg-dark-secondary rounded-lg p-8 space-y-8">
              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">Information We Collect</h2>
                <p className="text-gray-300 leading-relaxed mb-4">
                  We collect information you provide directly to us, such as when you create an account, make a purchase, or contact us for support.
                </p>
                <ul className="text-gray-300 list-disc list-inside mb-4 space-y-2">
                  <li>Account information (email, username)</li>
                  <li>Payment information for premium features</li>
                  <li>Watch history and preferences (stored locally)</li>
                  <li>Comments and feedback you submit</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">How We Use Your Information</h2>
                <p className="text-gray-300 leading-relaxed mb-4">
                  We use the information we collect to:
                </p>
                <ul className="text-gray-300 list-disc list-inside mb-4 space-y-2">
                  <li>Provide and maintain our streaming services</li>
                  <li>Process payments for premium features</li>
                  <li>Improve our recommendations and user experience</li>
                  <li>Communicate with you about updates and features</li>
                  <li>Ensure platform security and prevent abuse</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">Data Storage and Security</h2>
                <p className="text-gray-300 leading-relaxed mb-4">
                  Your personal data is stored securely using industry-standard encryption. Watch progress and user preferences are maintained in browser storage for your convenience.
                </p>
                <p className="text-gray-300 leading-relaxed">
                  We implement appropriate security measures to protect against unauthorized access, alteration, disclosure, or destruction of your personal information.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">Third-Party Services</h2>
                <p className="text-gray-300 leading-relaxed mb-4">
                  We may use third-party services for:
                </p>
                <ul className="text-gray-300 list-disc list-inside mb-4 space-y-2">
                  <li>Payment processing (secure and PCI compliant)</li>
                  <li>Analytics and performance monitoring</li>
                  <li>Content delivery and streaming optimization</li>
                </ul>
                <p className="text-gray-300 leading-relaxed">
                  These services have their own privacy policies and we encourage you to review them.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">Your Rights</h2>
                <p className="text-gray-300 leading-relaxed mb-4">
                  You have the right to:
                </p>
                <ul className="text-gray-300 list-disc list-inside mb-4 space-y-2">
                  <li>Access and update your personal information</li>
                  <li>Delete your account and associated data</li>
                  <li>Opt out of non-essential communications</li>
                  <li>Request data portability</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">Contact Us</h2>
                <p className="text-gray-300 leading-relaxed">
                  If you have any questions about this Privacy Policy or our data practices, please contact us through our support channels or by email.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">Updates to This Policy</h2>
                <p className="text-gray-300 leading-relaxed">
                  We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last Updated" date.
                </p>
              </section>

              <div className="text-gray-400 text-sm pt-8 border-t border-gray-700">
                <p>Last Updated: {new Date().toLocaleDateString()}</p>
                <p>This privacy policy is effective as of the date listed above.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PrivacyPolicyPage;


