import React, { useEffect } from 'react';
import { IndexNow } from './IndexNow';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'movie' | 'tv_show' | 'article';
  structuredData?: any;
  canonical?: string;
  noindex?: boolean;
  enableIndexNow?: boolean;
  lastModified?: string;
  hreflang?: { [key: string]: string };
  alternateUrls?: { [key: string]: string };
  organizationData?: {
    name: string;
    url: string;
    logo: string;
    description: string;
  };
}

const SEO: React.FC<SEOProps> = ({
  title = 'MonsterMunchers - Stream Movies & TV Shows in 4K',
  description = 'Stream thousands of movies and TV series in 4K quality. Zero ads, unlimited access, and AI-powered recommendations. Your ultimate streaming destination!',
  keywords = 'streaming, movies, tv shows, 4K, HD, online movies, free streaming, entertainment, MonsterMunchers',
  image = '/movie-posters-collection.jpg',
  url = 'https://monstermunchers.club',
  type = 'website',
  structuredData,
  canonical,
  noindex = false,
  enableIndexNow = true,
  lastModified,
  hreflang = {},
  alternateUrls = {},
  organizationData = {
    name: 'MonsterMunchers',
    url: 'https://monstermunchers.club',
    logo: 'https://monstermunchers.club/logo512.webp',
    description: 'Premium streaming platform for movies and TV shows'
  }
}) => {
  const fullTitle = title.includes('MonsterMunchers') ? title : `${title} | MonsterMunchers`;
  const fullUrl = canonical || `${url}${window.location.pathname}`;
  const fullImage = image.startsWith('http') ? image : `${url}${image}`;

  useEffect(() => {
    // Update document title
    document.title = fullTitle;

    // Update or create meta tags
    const updateMetaTag = (property: string, content: string, isProperty = false) => {
      const selector = isProperty ? `meta[property="${property}"]` : `meta[name="${property}"]`;
      let metaTag = document.querySelector(selector) as HTMLMetaElement;
      
      if (!metaTag) {
        metaTag = document.createElement('meta');
        if (isProperty) {
          metaTag.setAttribute('property', property);
        } else {
          metaTag.setAttribute('name', property);
        }
        document.head.appendChild(metaTag);
      }
      metaTag.setAttribute('content', content);
    };

    // Basic Meta Tags
    updateMetaTag('description', description);
    updateMetaTag('keywords', keywords);
    updateMetaTag('author', 'MonsterMunchers');
    updateMetaTag('robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    updateMetaTag('theme-color', '#1a1a2e');
    updateMetaTag('viewport', 'width=device-width, initial-scale=1.0');
    updateMetaTag('language', 'en');
    updateMetaTag('revisit-after', '1 days');
    updateMetaTag('distribution', 'global');
    updateMetaTag('rating', 'general');
    updateMetaTag('rating', 'General audiences');

    // Open Graph Meta Tags
    updateMetaTag('og:title', fullTitle, true);
    updateMetaTag('og:description', description, true);
    updateMetaTag('og:image', fullImage, true);
    updateMetaTag('og:image:width', '1200', true);
    updateMetaTag('og:image:height', '630', true);
    updateMetaTag('og:image:alt', 'MonsterMunchers - Streaming Platform', true);
    updateMetaTag('og:type', type, true);
    updateMetaTag('og:url', fullUrl, true);
    updateMetaTag('og:site_name', 'MonsterMunchers', true);
    updateMetaTag('og:locale', 'en_US', true);
    updateMetaTag('og:video', fullUrl, true);
    updateMetaTag('og:video:type', 'video.other', true);
    updateMetaTag('article:section', 'Entertainment', true);
    updateMetaTag('article:tag', 'Streaming', true);

    // Twitter Card Meta Tags
    updateMetaTag('twitter:card', 'summary_large_image');
    updateMetaTag('twitter:title', fullTitle);
    updateMetaTag('twitter:description', description);
    updateMetaTag('twitter:image', fullImage);
    updateMetaTag('twitter:image:alt', 'MonsterMunchers - Streaming Platform');
    updateMetaTag('twitter:site', '@MonsterMunchers');
    updateMetaTag('twitter:creator', '@MonsterMunchers');
    updateMetaTag('twitter:domain', 'monstermunchers.club');
    updateMetaTag('twitter:app:name:iphone', 'MonsterMunchers');
    updateMetaTag('twitter:app:name:ipad', 'MonsterMunchers');
    updateMetaTag('twitter:app:name:googleplay', 'MonsterMunchers');

    // Canonical URL
    if (canonical) {
      let canonicalTag = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
      if (!canonicalTag) {
        canonicalTag = document.createElement('link');
        canonicalTag.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalTag);
      }
      canonicalTag.setAttribute('href', canonical);
    }

    // Organization Structured Data
    const organizationSchema = {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": organizationData.name,
      "url": organizationData.url,
      "logo": organizationData.logo,
      "description": organizationData.description,
      "sameAs": [
        "https://twitter.com/MonsterMunchers",
        "https://facebook.com/MonsterMunchers",
        "https://instagram.com/MonsterMunchers"
      ],
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "customer service",
        "availableLanguage": "English"
      }
    };

    // Website Structured Data
    const websiteSchema = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": organizationData.name,
      "url": url,
      "description": description,
      "potentialAction": {
        "@type": "SearchAction",
        "target": {
          "@type": "EntryPoint",
          "urlTemplate": `${url}/search?q={search_term_string}`
        },
        "query-input": "required name=search_term_string"
      },
      "publisher": {
        "@type": "Organization",
        "name": organizationData.name,
        "url": organizationData.url,
        "logo": organizationData.logo
      }
    };

    // Combine all structured data
    const allStructuredData = [
      websiteSchema,
      organizationSchema,
      ...(structuredData ? [structuredData] : [])
    ];

    // Add combined structured data
    let structuredDataScript = document.querySelector('script[type="application/ld+json"]') as HTMLScriptElement;
    if (!structuredDataScript) {
      structuredDataScript = document.createElement('script');
      structuredDataScript.setAttribute('type', 'application/ld+json');
      document.head.appendChild(structuredDataScript);
    }
    structuredDataScript.textContent = JSON.stringify(allStructuredData);

    // Add hreflang tags
    Object.entries(hreflang).forEach(([lang, hreflangUrl]) => {
      const selector = `link[rel="alternate"][hreflang="${lang}"]`;
      let hreflangTag = document.querySelector(selector) as HTMLLinkElement;
      if (!hreflangTag) {
        hreflangTag = document.createElement('link');
        hreflangTag.setAttribute('rel', 'alternate');
        hreflangTag.setAttribute('hreflang', lang);
        document.head.appendChild(hreflangTag);
      }
      hreflangTag.setAttribute('href', hreflangUrl);
    });

    // Add alternate URLs for different formats
    Object.entries(alternateUrls).forEach(([rel, alternateUrl]) => {
      const selector = `link[rel="${rel}"]`;
      let alternateTag = document.querySelector(selector) as HTMLLinkElement;
      if (!alternateTag) {
        alternateTag = document.createElement('link');
        alternateTag.setAttribute('rel', rel);
        document.head.appendChild(alternateTag);
      }
      alternateTag.setAttribute('href', alternateUrl);
    });

    // Additional SEO meta tags
    updateMetaTag('application-name', 'MonsterMunchers');
    updateMetaTag('apple-mobile-web-app-title', 'MonsterMunchers');
    updateMetaTag('apple-mobile-web-app-capable', 'yes');
    updateMetaTag('apple-mobile-web-app-status-bar-style', 'black-translucent');
    updateMetaTag('mobile-web-app-capable', 'yes');
    updateMetaTag('msapplication-TileColor', '#1a1a2e');
    updateMetaTag('msapplication-config', '/browserconfig.xml');
    updateMetaTag('format-detection', 'telephone=no');
    updateMetaTag('referrer', 'no-referrer-when-downgrade');
    updateMetaTag('x-ua-compatible', 'ie=edge');

    // Performance and loading optimization
    updateMetaTag('dns-prefetch', '//www.googletagmanager.com', false);
    updateMetaTag('dns-prefetch', '//www.google-analytics.com', false);
    updateMetaTag('preconnect', 'https://fonts.googleapis.com', false);
    updateMetaTag('preconnect', 'https://fonts.gstatic.com', false);

  }, [fullTitle, description, keywords, fullImage, fullUrl, type, canonical, noindex, structuredData, hreflang, alternateUrls, organizationData]);

  // IndexNow submission component
  const indexNowComponent = enableIndexNow && !noindex && process.env.NODE_ENV === 'production' ? (
    <IndexNow
      url={fullUrl}
      lastModified={lastModified}
      autoSubmit={true}
    />
  ) : null;

  // This component doesn't render anything visible except IndexNow
  return indexNowComponent;
};

export { SEO };
export default SEO;




