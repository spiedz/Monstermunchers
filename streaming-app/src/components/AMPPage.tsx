import React, { useEffect } from 'react';
import { SEO } from './SEO';

interface AMPPageProps {
  title: string;
  description: string;
  image?: string;
  url?: string;
  type?: 'movie' | 'series' | 'home';
  children: React.ReactNode;
}

/**
 * AMP Page Component
 * Generates AMP-compatible pages for mobile performance optimization
 */
export const AMPPage: React.FC<AMPPageProps> = ({
  title,
  description,
  image,
  url = 'https://monstermunchers.club',
  type = 'home',
  children
}) => {
  // This component would be used in a separate AMP build process
  // For now, it adds AMP-specific meta tags

  const ampStructuredData = {
    "@context": "https://schema.org",
    "@type": type === 'movie' ? 'Movie' : type === 'series' ? 'TVSeries' : 'WebPage',
    "name": title,
    "description": description,
    "image": image,
    "url": url,
    "publisher": {
      "@type": "Organization",
      "name": "MonsterMunchers",
      "url": "https://monstermunchers.club",
      "logo": "https://monstermunchers.club/logo512.webp"
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": url
    }
  };

  return (
    <>
      <SEO
        title={title}
        description={description}
        image={image}
        url={url}
        structuredData={ampStructuredData}
        enableIndexNow={false} // AMP pages have different indexing strategy
      />

      {/* AMP-specific meta tags */}
      <script
        async
        custom-element="amp-analytics"
        src="https://cdn.ampproject.org/v0/amp-analytics-0.1.js"
      />
      <script
        async
        custom-element="amp-iframe"
        src="https://cdn.ampproject.org/v0/amp-iframe-0.1.js"
      />

      <style>{`
        /* AMP-specific styles */
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
          line-height: 1.6;
          color: #333;
        }

        .amp-container {
          max-width: 100vw;
          margin: 0 auto;
          padding: 1rem;
        }

        .amp-iframe {
          max-width: 100%;
          height: 400px;
          border: none;
        }

        .amp-image {
          max-width: 100%;
          height: auto;
        }
      `}</style>

      <div className="amp-container">
        {children}
      </div>
    </>
  );
};

/**
 * AMP Video Component
 * Optimized video component for AMP pages
 */
export const AMPVideo: React.FC<{
  src: string;
  poster: string;
  title: string;
  width?: string;
  height?: string;
}> = ({ src, poster, title, width = "640", height = "360" }) => {
  return (
    <iframe
      width={width}
      height={height}
      src={src}
      title={title}
      style={{ width: '100%', maxWidth: '640px', height: 'auto', aspectRatio: '16/9' }}
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      allowFullScreen
    />
  );
};

/**
 * AMP Analytics Component
 * Tracking for AMP pages
 */
export const AMPAnalytics: React.FC = () => {
  useEffect(() => {
    // Initialize Google Analytics
    if (typeof window !== 'undefined' && (window as any).gtag) {
      (window as any).gtag('config', 'GA_MEASUREMENT_ID', {
        page_title: document.title,
        page_location: window.location.href
      });
    }
  }, []);

  return null;
};

export default AMPPage;