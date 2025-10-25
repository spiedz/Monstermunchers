/**
 * Enhanced SEO Component
 * Comprehensive SEO implementation with structured data, affiliate integration, and rich content
 */

import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { seoService } from '../services/seoService';
import { affiliateService } from '../services/affiliateService';
import { enhancedWatchProgressService } from '../services/enhancedWatchProgressService';

interface EnhancedSEOProps {
  movie?: {
    id: string;
    title: string;
    year: number;
    overview: string;
    genres: Array<{ name: string }>;
    cast: Array<{ name: string; character: string }>;
    crew: Array<{ name: string; job: string }>;
    runtime: number;
    rating: number;
    poster: string;
    backdrop: string;
    imdbId?: string;
    tmdbId: string;
    country: string;
    language: string;
  };
  series?: {
    id: string;
    title: string;
    year: number;
    plot: string;
    genre: string;
    rating: number;
    poster: string;
    backdrop?: string;
    imdbId?: string;
    tmdbId: string;
    country?: string;
    language?: string;
    director?: string;
    cast: string[];
    duration?: string;
    numberOfSeasons: number;
    numberOfEpisodes: number;
    status?: 'Returning Series' | 'Planned' | 'In Production' | 'Ended' | 'Canceled' | 'Pilot';
    firstAirDate?: string;
    lastAirDate?: string;
    networks?: Array<{
      id: number;
      name: string;
      logoPath?: string;
      originCountry: string;
    }>;
    // Additional fields for compatibility
    overview?: string;
    genres?: Array<{ name: string }>;
    crew?: Array<{ name: string; job: string }>;
    createdBy?: Array<{ name: string }>;
  };
  season?: number;
  episode?: number;
  episodeTitle?: string;
  type?: 'movie' | 'tv';
}

const EnhancedSEO: React.FC<EnhancedSEOProps> = ({ 
  movie, 
  series, 
  season, 
  episode, 
  episodeTitle,
  type = 'movie' 
}) => {
  const seoData = movie 
    ? seoService.generateMovieSEO(movie)
    : series 
    ? seoService.generateSeriesSEO(series, season, episode)
    : null;

  const affiliateOffers = affiliateService.getRecommendedOffers(3);
  const continueWatching = enhancedWatchProgressService.getContinueWatching(5);

  useEffect(() => {
    // Track page view for analytics
    if (process.env.NODE_ENV === 'development') {
      console.log('📊 SEO data generated:', seoData);
    }
  }, [seoData]);

  if (!seoData) return null;

  return (
    <Helmet>
      {/* Basic Meta Tags */}
      <title>{seoData.title}</title>
      <meta name="description" content={seoData.description} />
      <meta name="keywords" content={seoData.keywords.join(', ')} />
      <meta name="robots" content="index, follow" />
      <link rel="canonical" href={`https://monstermunchers.club${window.location.pathname}`} />

      {/* Open Graph Tags */}
      <meta property="og:title" content={seoData.openGraph.title} />
      <meta property="og:description" content={seoData.openGraph.description} />
      <meta property="og:image" content={seoData.openGraph.image} />
      <meta property="og:type" content={seoData.openGraph.type} />
      <meta property="og:url" content={seoData.openGraph.url} />
      <meta property="og:site_name" content="MonsterMunchers" />

      {/* Twitter Card Tags */}
      <meta name="twitter:card" content={seoData.twitterCard.card} />
      <meta name="twitter:title" content={seoData.twitterCard.title} />
      <meta name="twitter:description" content={seoData.twitterCard.description} />
      <meta name="twitter:image" content={seoData.twitterCard.image} />
      <meta name="twitter:site" content="@monstermunchers" />
      <meta name="twitter:creator" content="@monstermunchers" />

      {/* Structured Data */}
      <script type="application/ld+json">
        {JSON.stringify(seoData.structuredData)}
      </script>

      {/* FAQ Schema */}
      {seoData.faqSchema.length > 0 && (
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": seoData.faqSchema
          })}
        </script>
      )}

      {/* Breadcrumb Schema */}
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": seoData.breadcrumbs.map((item, index) => ({
            "@type": "ListItem",
            "position": index + 1,
            "name": item.name,
            "item": `https://monstermunchers.club${item.url}`
          }))
        })}
      </script>

      {/* Website Schema */}
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "MonsterMunchers",
          "url": "https://monstermunchers.club",
          "description": "Watch movies and TV shows online free in HD quality. Multiple streaming sources including VidZee, 111Movies, and more.",
          "potentialAction": {
            "@type": "SearchAction",
            "target": "https://monstermunchers.club/search?q={search_term_string}",
            "query-input": "required name=search_term_string"
          }
        })}
      </script>

      {/* Organization Schema */}
      <script type="application/ld+json">
        {JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": "MonsterMunchers",
          "url": "https://monstermunchers.club",
          "logo": "https://monstermunchers.club/logo.png",
          "description": "Free online movie and TV show streaming platform",
          "sameAs": [
            "https://twitter.com/monstermunchers",
            "https://discord.gg/E8FBMQgpZ8"
          ]
        })}
      </script>
    </Helmet>
  );
};

export default EnhancedSEO;
