import React from 'react';

const DMCAPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-dark to-dark-secondary py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-primary/20 rounded-2xl">
              <span className="text-4xl">🛡️</span>
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            DMCA Policy
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            We take copyright infringement seriously and respect the rights of content creators
          </p>
        </div>

        {/* Main Content */}
        <div className="space-y-8">
          {/* Overview Section */}
          <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-blue-500/20 rounded-xl">
                <span className="text-blue-400 text-2xl">📄</span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">Our Commitment</h2>
                <p className="text-gray-300 leading-relaxed mb-4">
                  At MonsterMunchers, we take copyright infringement seriously. We do not host, upload, or store any media content on our servers. All content on MonsterMunchers is sourced from publicly available third-party websites.
                </p>
                <p className="text-gray-300 leading-relaxed">
                  MonsterMunchers operates as a metadata aggregator. We simply provide links to content hosted on other platforms, allowing users to access streaming options available across the web.
                </p>
              </div>
            </div>
          </div>

          {/* Content Ownership Section */}
          <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-green-500/20 rounded-xl">
                <span className="text-green-400 text-2xl">✅</span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">Content Ownership</h2>
                <p className="text-gray-300 leading-relaxed">
                  All trademarks, videos, and content are the property of their respective owners. If you are the copyright holder of any material linked on our platform and wish to have it removed, we respect your rights and will comply promptly with valid takedown requests.
                </p>
              </div>
            </div>
          </div>

          {/* Takedown Request Section */}
          <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 bg-orange-500/20 rounded-xl">
                <span className="text-orange-400 text-2xl">⚠️</span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-4">How to Submit a Takedown Request</h2>
                <p className="text-gray-300 leading-relaxed mb-6">
                  If you believe your copyrighted work has been linked improperly, please contact us with the following information:
                </p>
                
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-primary text-sm font-bold">1</span>
                    </div>
                    <p className="text-gray-300">A physical or electronic signature of the copyright owner or authorized agent.</p>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-primary text-sm font-bold">2</span>
                    </div>
                    <p className="text-gray-300">A description of the copyrighted work claimed to be infringed.</p>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-primary text-sm font-bold">3</span>
                    </div>
                    <p className="text-gray-300">The exact URL(s) of the infringing material.</p>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-primary text-sm font-bold">4</span>
                    </div>
                    <p className="text-gray-300">Your contact details, including email address and phone number.</p>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-primary text-sm font-bold">5</span>
                    </div>
                    <p className="text-gray-300">A statement of good faith belief that use of the material is not authorized.</p>
                  </div>
                  
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-primary text-sm font-bold">6</span>
                    </div>
                    <p className="text-gray-300">A statement, under penalty of perjury, that the information in your notice is accurate.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Section */}
          <div className="bg-gradient-to-r from-primary/10 to-secondary/10 border border-primary/20 rounded-2xl p-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="p-3 bg-primary/20 rounded-xl">
                <span className="text-primary text-2xl">📧</span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Contact Information</h2>
                <p className="text-gray-300">
                  You can send your DMCA notice to us via email at:
                </p>
              </div>
            </div>
            
            <div className="bg-dark-secondary/50 border border-white/10 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-primary text-xl">📧</span>
                <span className="text-lg font-semibold text-white">Email Address</span>
              </div>
              <a 
                href="mailto:Contact@monstermunchers.com"
                className="text-primary hover:text-secondary transition-colors text-xl font-mono break-all"
              >
                Contact@monstermunchers.com
              </a>
              <p className="text-sm text-gray-400 mt-2">
                We typically respond to DMCA requests within 24-48 hours during business days.
              </p>
            </div>
          </div>

          {/* Additional Information */}
          <div className="bg-dark-secondary/50 border border-white/10 rounded-2xl p-8">
            <h2 className="text-2xl font-bold text-white mb-4">Additional Information</h2>
            <div className="space-y-4 text-gray-300">
              <p>
                <strong className="text-white">Response Time:</strong> We typically process valid DMCA takedown requests within 24-48 hours during business days.
              </p>
              <p>
                <strong className="text-white">Counter-Notifications:</strong> If you believe your content was removed in error, you may submit a counter-notification following the same process.
              </p>
              <p>
                <strong className="text-white">Repeat Infringers:</strong> We reserve the right to terminate accounts of users who repeatedly infringe copyrights.
              </p>
              <p>
                <strong className="text-white">False Claims:</strong> Please note that making false claims of copyright infringement may result in liability for damages.
              </p>
            </div>
          </div>

          {/* Footer Note */}
          <div className="text-center py-8">
            <p className="text-gray-400 text-sm">
              This DMCA policy is effective as of {new Date().toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })} and may be updated from time to time.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DMCAPage;
