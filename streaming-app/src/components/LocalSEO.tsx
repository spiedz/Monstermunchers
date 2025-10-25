import React, { useEffect } from 'react';

interface LocalSEOProps {
  businessName?: string;
  address?: {
    streetAddress: string;
    addressLocality: string;
    addressRegion: string;
    postalCode: string;
    addressCountry: string;
  };
  geo?: {
    latitude: number;
    longitude: number;
  };
  phone?: string;
  openingHours?: string[];
  serviceArea?: string[];
  businessType?: string;
  priceRange?: string;
}

/**
 * Local SEO Component
 * Adds local business structured data and geographic targeting
 */
export const LocalSEO: React.FC<LocalSEOProps> = ({
  businessName = "MonsterMunchers Streaming",
  address = {
    streetAddress: "123 Streaming Avenue",
    addressLocality: "Los Angeles",
    addressRegion: "CA",
    postalCode: "90001",
    addressCountry: "US"
  },
  geo = {
    latitude: 34.0522,
    longitude: -118.2437
  },
  phone = "+1-555-STREAM",
  openingHours = [
    "Mo-Su 00:00-23:59"
  ],
  serviceArea = [
    "United States",
    "Canada",
    "United Kingdom",
    "Australia"
  ],
  businessType = "EntertainmentService",
  priceRange = "$$"
}) => {
  useEffect(() => {
    // Local Business Structured Data
    const localBusinessSchema = {
      "@context": "https://schema.org",
      "@type": businessType,
      "name": businessName,
      "description": "Premium streaming service for movies and TV shows",
      "url": "https://monstermunchers.club",
      "telephone": phone,
      "address": {
        "@type": "PostalAddress",
        "streetAddress": address.streetAddress,
        "addressLocality": address.addressLocality,
        "addressRegion": address.addressRegion,
        "postalCode": address.postalCode,
        "addressCountry": address.addressCountry
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": geo.latitude,
        "longitude": geo.longitude
      },
      "openingHours": openingHours,
      "priceRange": priceRange,
      "areaServed": serviceArea.map(area => ({
        "@type": "Country",
        "name": area
      })),
      "sameAs": [
        "https://twitter.com/MonsterMunchers",
        "https://facebook.com/MonsterMunchers",
        "https://instagram.com/MonsterMunchers"
      ],
      "potentialAction": [
        {
          "@type": "WatchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": "https://monstermunchers.club/movie/{movie_id}",
            "inLanguage": "en",
            "actionPlatform": [
              "https://schema.org/DesktopWebPlatform",
              "https://schema.org/MobileWebPlatform"
            ]
          },
          "result": {
            "@type": "WatchAction",
            "name": "Watch Movie"
          }
        },
        {
          "@type": "SearchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": "https://monstermunchers.club/search?q={search_term_string}"
          },
          "query-input": "required name=search_term_string"
        }
      ]
    };

    // Add structured data to head
    let script = document.querySelector('script[data-local-seo]') as HTMLScriptElement;
    if (!script) {
      script = document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      script.setAttribute('data-local-seo', 'true');
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(localBusinessSchema);

    // Add geographic meta tags
    const updateMetaTag = (name: string, content: string) => {
      let metaTag = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement;
      if (!metaTag) {
        metaTag = document.createElement('meta');
        metaTag.setAttribute('name', name);
        document.head.appendChild(metaTag);
      }
      metaTag.setAttribute('content', content);
    };

    updateMetaTag('geo.region', `${address.addressCountry}-${address.addressRegion}`);
    updateMetaTag('geo.placename', address.addressLocality);
    updateMetaTag('geo.position', `${geo.latitude};${geo.longitude}`);
    updateMetaTag('ICBM', `${geo.latitude},${geo.longitude}`);

    // Add business contact meta tags
    updateMetaTag('business:contact_data:street_address', address.streetAddress);
    updateMetaTag('business:contact_data:locality', address.addressLocality);
    updateMetaTag('business:contact_data:region', address.addressRegion);
    updateMetaTag('business:contact_data:postal_code', address.postalCode);
    updateMetaTag('business:contact_data:country_name', address.addressCountry);
    updateMetaTag('business:contact_data:phone_number', phone);

    return () => {
      // Cleanup
      if (script && script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [businessName, address, geo, phone, openingHours, serviceArea, businessType, priceRange]);

  // This component doesn't render anything visible
  return null;
};

/**
 * Geo Targeting Component
 * Adds geographic targeting for international SEO
 */
export const GeoTargeting: React.FC<{
  targetCountries: string[];
  defaultCountry?: string;
}> = ({ targetCountries, defaultCountry = "US" }) => {
  useEffect(() => {
    // Geo targeting structured data
    const geoTargetingSchema = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "MonsterMunchers",
      "url": "https://monstermunchers.club",
      "audience": {
        "@type": "Audience",
        "audienceType": "Global Streaming Audience",
        "geographicArea": targetCountries.map(country => ({
          "@type": "Country",
          "name": country
        }))
      },
      "availableLanguage": [
        {
          "@type": "Language",
          "name": "English",
          "alternateName": "en"
        },
        {
          "@type": "Language",
          "name": "Spanish",
          "alternateName": "es"
        }
      ]
    };

    let script = document.querySelector('script[data-geo-targeting]') as HTMLScriptElement;
    if (!script) {
      script = document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      script.setAttribute('data-geo-targeting', 'true');
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(geoTargetingSchema);

    return () => {
      if (script && script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [targetCountries, defaultCountry]);

  return null;
};

export default LocalSEO;