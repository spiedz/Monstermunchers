import React, { useState, useEffect } from 'react';

interface ConsentPreferences {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
}

interface ConsentBannerProps {
  onConsentChange: (consent: ConsentPreferences) => void;
  onAcceptAll: () => void;
  onRejectAll: () => void;
}

const ConsentBanner: React.FC<ConsentBannerProps> = ({
  onConsentChange,
  onAcceptAll,
  onRejectAll
}) => {
  const [showBanner, setShowBanner] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [preferences, setPreferences] = useState<ConsentPreferences>({
    necessary: true, // Always true, can't be disabled
    analytics: false,
    marketing: false
  });

  useEffect(() => {
    // Check if user has already given consent
    const savedConsent = localStorage.getItem('monster-munchers-consent');
    if (!savedConsent) {
      setShowBanner(true);
    }
  }, []);

  const handlePreferenceChange = (key: keyof ConsentPreferences, value: boolean) => {
    if (key === 'necessary') return; // Can't disable necessary cookies
    
    const newPreferences = { ...preferences, [key]: value };
    setPreferences(newPreferences);
  };

  const handleSavePreferences = () => {
    onConsentChange(preferences);
    localStorage.setItem('monster-munchers-consent', JSON.stringify({
      ...preferences,
      timestamp: Date.now()
    }));
    setShowBanner(false);
  };

  const handleAcceptAll = () => {
    const allAccepted = {
      necessary: true,
      analytics: true,
      marketing: true
    };
    setPreferences(allAccepted);
    onAcceptAll();
    localStorage.setItem('monster-munchers-consent', JSON.stringify({
      ...allAccepted,
      timestamp: Date.now()
    }));
    setShowBanner(false);
  };

  const handleRejectAll = () => {
    const onlyNecessary = {
      necessary: true,
      analytics: false,
      marketing: false
    };
    setPreferences(onlyNecessary);
    onRejectAll();
    localStorage.setItem('monster-munchers-consent', JSON.stringify({
      ...onlyNecessary,
      timestamp: Date.now()
    }));
    setShowBanner(false);
  };

  if (!showBanner) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-dark-secondary border border-white/10 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/20 rounded-xl">
              <span className="text-2xl">🍪</span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Cookie Preferences</h2>
              <p className="text-sm text-gray-400">We respect your privacy</p>
            </div>
          </div>
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="p-2 hover:bg-white/10 rounded-xl transition-colors"
          >
            <span className="text-gray-400 text-xl">⚙️</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {!showDetails ? (
            // Simple view
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="text-green-400 text-xl mt-1 flex-shrink-0">🛡️</span>
                <div>
                  <h3 className="font-semibold text-white mb-2">We use cookies to enhance your experience</h3>
                  <p className="text-gray-300 text-sm leading-relaxed">
                    Our streaming platform uses cookies to provide personalized content, analyze usage patterns, 
                    and improve your viewing experience. You can customize your preferences below.
                  </p>
                </div>
              </div>

              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-blue-400 text-lg">📊</span>
                  <span className="text-sm font-medium text-blue-400">Analytics & Performance</span>
                </div>
                <p className="text-xs text-gray-300">
                  We use Google Analytics to understand how you use our platform and improve our services.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  onClick={handleAcceptAll}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-xl hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-primary/25"
                >
                  Accept All
                </button>
                <button
                  onClick={handleRejectAll}
                  className="flex-1 px-6 py-3 bg-white/10 border border-white/20 text-white font-semibold rounded-xl hover:bg-white/20 transition-all duration-300"
                >
                  Reject All
                </button>
                <button
                  onClick={() => setShowDetails(true)}
                  className="flex-1 px-6 py-3 bg-transparent border border-primary/50 text-primary font-semibold rounded-xl hover:bg-primary/10 transition-all duration-300"
                >
                  Customize
                </button>
              </div>
            </div>
          ) : (
            // Detailed view
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-white mb-2">Customize Your Cookie Preferences</h3>
                <p className="text-sm text-gray-400">
                  Choose which types of cookies you want to allow
                </p>
              </div>

              {/* Necessary Cookies */}
              <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-green-400 text-xl">🛡️</span>
                    <div>
                      <h4 className="font-semibold text-white">Necessary Cookies</h4>
                      <p className="text-xs text-gray-300">Always active</p>
                    </div>
                  </div>
                  <div className="px-3 py-1 bg-green-500/20 text-green-400 text-xs font-medium rounded-full">
                    Required
                  </div>
                </div>
                <p className="text-sm text-gray-300">
                  These cookies are essential for the website to function properly. They enable basic functions 
                  like page navigation, access to secure areas, and remember your preferences.
                </p>
              </div>

              {/* Analytics Cookies */}
              <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-blue-400 text-xl">📊</span>
                    <div>
                      <h4 className="font-semibold text-white">Analytics Cookies</h4>
                      <p className="text-xs text-gray-300">Help us improve our service</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.analytics}
                      onChange={(e) => handlePreferenceChange('analytics', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                  </label>
                </div>
                <p className="text-sm text-gray-300">
                  These cookies help us understand how visitors interact with our website by collecting 
                  and reporting information anonymously. We use Google Analytics for this purpose.
                </p>
              </div>

              {/* Marketing Cookies */}
              <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="text-purple-400 text-xl">🍪</span>
                    <div>
                      <h4 className="font-semibold text-white">Marketing Cookies</h4>
                      <p className="text-xs text-gray-300">For personalized content</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferences.marketing}
                      onChange={(e) => handlePreferenceChange('marketing', e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-500"></div>
                  </label>
                </div>
                <p className="text-sm text-gray-300">
                  These cookies are used to deliver advertisements more relevant to you and your interests. 
                  They may also be used to limit the number of times you see an advertisement.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/10">
                <button
                  onClick={() => setShowDetails(false)}
                  className="flex-1 px-6 py-3 bg-white/10 border border-white/20 text-white font-semibold rounded-xl hover:bg-white/20 transition-all duration-300"
                >
                  Back
                </button>
                <button
                  onClick={handleSavePreferences}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-primary to-secondary text-white font-semibold rounded-xl hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-primary/25"
                >
                  Save Preferences
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConsentBanner;
