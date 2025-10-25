import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Header from './components/Header';
import Footer from './components/Footer';
import FloatingDonateButton from './components/FloatingDonateButton';
import MobileErrorBoundary from './components/MobileErrorBoundary';
import ErrorBoundaryWithRetry from './components/ErrorBoundaryWithRetry';
import MobileBottomNav from './components/MobileBottomNav';
import ScrollToTop from './components/ScrollToTop';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import { analyticsService } from './services/analyticsService';
import { pwaService } from './services/pwaService';
import ConsentBanner from './components/ConsentBanner';
import ShareModal from './components/ShareModal';
import { logger } from './utils/logger';
import { Toaster } from './services/toastService';
import { ServerUpgradeBanner } from './components/AnnouncementBanner';

// Lazy load pages for better performance and code splitting
const HomePage = lazy(() => import('./pages/HomePage'));
const MovieDetailPage = lazy(() => import('./pages/MovieDetailPage'));
const SeriesDetailPage = lazy(() => import('./pages/SeriesDetailPage'));
const SearchResultsPage = lazy(() => import('./pages/SearchResultsPage'));
const FilmsPage = lazy(() => import('./pages/FilmsPage'));
const SeriesPage = lazy(() => import('./pages/SeriesPage'));
const AnimePage = lazy(() => import('./pages/AnimePage'));
const AIChatbotPage = lazy(() => import('./pages/AIChatbotPage'));
const DMCAPage = lazy(() => import('./pages/DMCAPage'));
const PrivacyPolicyPage = lazy(() => import('./pages/PrivacyPolicyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const CookiePolicyPage = lazy(() => import('./pages/CookiePolicyPage'));
const DisclaimerPage = lazy(() => import('./pages/DisclaimerPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const HelpPage = lazy(() => import('./pages/HelpPage'));
const WatchlistPage = lazy(() => import('./pages/WatchlistPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const BlogPostPage = lazy(() => import('./pages/BlogPostPage'));
const DonatePage = lazy(() => import('./pages/DonatePage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
// const WatchPartyPage = lazy(() => import('./pages/WatchPartyPage')); // Temporarily disabled

// Loading fallback component
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      <p className="mt-4 text-xl text-gray-300">Loading...</p>
    </div>
  </div>
);

// Analytics test removed - using built-in analytics service

function App() {
  logger.log('🚀 App component rendering');
  logger.log('🚀 App - Current URL:', window.location.href);
  
  // Track initial page view
  React.useEffect(() => {
    analyticsService.trackPageView(
      document.title,
      window.location.pathname
    );
  }, []);

  // Initialize PWA
  React.useEffect(() => {
    pwaService.trackUsage();
    
    // Listen for PWA events
    pwaService.on('installed', () => {
      logger.log('🎉 PWA installed successfully!');
    });
    
    pwaService.on('updateAvailable', () => {
      logger.log('🔄 PWA update available');
      // You could show an update notification here
    });
    
    pwaService.on('offline', () => {
      logger.log('📱 App went offline');
    });
    
    pwaService.on('online', () => {
      logger.log('🌐 App back online');
    });
    
    // Check if user previously accepted analytics
    const savedConsent = localStorage.getItem('monstermunchers_consent');
    if (savedConsent) {
      try {
        const consent = JSON.parse(savedConsent);
        // Update GA consent if user previously accepted
        if (consent.analytics && (window as any).gtag) {
          (window as any).gtag('consent', 'update', {
            'analytics_storage': 'granted',
            'ad_storage': consent.marketing ? 'granted' : 'denied',
          });
          logger.log('📊 Google Analytics consent restored from previous session');
        }
      } catch (error) {
        console.error('Failed to parse saved consent:', error);
      }
    }
  }, []);

  // Handle consent changes
  const handleConsentChange = (consent: any) => {
    // Store consent in localStorage
    localStorage.setItem('monstermunchers_consent', JSON.stringify(consent));
    
    // Update Google Analytics consent
    if ((window as any).gtag) {
      (window as any).gtag('consent', 'update', {
        'analytics_storage': consent.analytics ? 'granted' : 'denied',
        'ad_storage': consent.marketing ? 'granted' : 'denied',
      });
      logger.log('📊 Google Analytics consent updated:', consent);
    }
  };

  const handleAcceptAll = () => {
    const consent = {
      necessary: true,
      analytics: true,
      marketing: true
    };
    localStorage.setItem('monstermunchers_consent', JSON.stringify(consent));
    
    // Update Google Analytics consent
    if ((window as any).gtag) {
      (window as any).gtag('consent', 'update', {
        'analytics_storage': 'granted',
        'ad_storage': 'granted',
      });
      logger.log('📊 Google Analytics consent: ALL GRANTED');
    }
  };

  const handleRejectAll = () => {
    const consent = {
      necessary: true,
      analytics: false,
      marketing: false
    };
    localStorage.setItem('monstermunchers_consent', JSON.stringify(consent));
    
    // Update Google Analytics consent
    if ((window as any).gtag) {
      (window as any).gtag('consent', 'update', {
        'analytics_storage': 'denied',
        'ad_storage': 'denied',
      });
      logger.log('📊 Google Analytics consent: DENIED');
    }
  };

  return (
    <HelmetProvider>
      <Router>
        <ErrorBoundaryWithRetry>
          <ScrollToTop />
          <Toaster />
          <PWAInstallPrompt />
          <ShareModal />
          <div className="h-auto bg-gradient-to-br from-dark to-dark-secondary overflow-x-hidden max-w-full flex flex-col">
            <ServerUpgradeBanner />
            <Header />
          <FloatingDonateButton />
          <main className="container mx-auto px-4 py-8 max-w-full overflow-x-hidden flex-grow">
            <MobileErrorBoundary>
              <Suspense fallback={<LoadingFallback />}>
                <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/movie/:id" element={<MovieDetailPage />} />
                <Route path="/movie/:id-:slug" element={<MovieDetailPage />} />
                <Route path="/series/:id" element={<SeriesDetailPage />} />
                <Route path="/series/:id-:slug" element={<SeriesDetailPage />} />
                <Route path="/search" element={<SearchResultsPage />} />
                <Route path="/films" element={<FilmsPage />} />
                <Route path="/series" element={<SeriesPage />} />
                <Route path="/anime" element={<AnimePage />} />
                <Route path="/ai-chatbot" element={<AIChatbotPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/dmca" element={<DMCAPage />} />
                <Route path="/privacy" element={<PrivacyPolicyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/cookie-policy" element={<CookiePolicyPage />} />
                <Route path="/disclaimer" element={<DisclaimerPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/help" element={<HelpPage />} />
                <Route path="/watchlist" element={<WatchlistPage />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/blog/:slug" element={<BlogPostPage />} />
                <Route path="/donate" element={<DonatePage />} />
                {/* Temporarily disabled watch party routes */}
                {/* 404 Catch-all route - must be last */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </MobileErrorBoundary>
        </main>
        <Footer />

        {/* Mobile Bottom Navigation */}
        <MobileBottomNav />

        {/* Cookie Consent Banner */}
        <ConsentBanner
          onConsentChange={handleConsentChange}
          onAcceptAll={handleAcceptAll}
          onRejectAll={handleRejectAll}
        />
      </div>
        </ErrorBoundaryWithRetry>
      </Router>
    </HelmetProvider>
  );
}

export default App;