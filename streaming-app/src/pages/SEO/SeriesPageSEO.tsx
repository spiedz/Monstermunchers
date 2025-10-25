import React from 'react';
import { SEO } from '../../components/SEO';
import { LocalSEO } from '../../components/LocalSEO';
import { generateTVSeriesSchema } from '../../utils/schemaGenerator';
import { generateVideoSchema, generateTVClipSchema } from '../../utils/videoSchemaGenerator';

interface SeriesPageSEOProps {
  series: {
    id: number;
    title: string;
    plot: string;
    poster: string;
    backdrop?: string;
    firstAirDate?: string;
    lastAirDate?: string;
    rating?: number;
    numberOfSeasons?: number;
    numberOfEpisodes?: number;
    genre?: string[];
    cast?: string[];
    creator?: string[];
    networks?: string[];
    keywords?: string[];
  };
  seriesUrl: string;
  seasons?: Array<{
    seasonNumber: number;
    episodeCount: number;
    airDate?: string;
  }>;
  currentSeason?: number;
  currentEpisode?: number;
}

/**
 * Enhanced TV Series Page SEO Component
 * Comprehensive SEO optimization for TV series detail pages
 */
export const SeriesPageSEO: React.FC<SeriesPageSEOProps> = ({
  series,
  seriesUrl,
  seasons = [],
  currentSeason,
  currentEpisode
}) => {
  const {
    id,
    title,
    plot,
    poster,
    backdrop,
    firstAirDate,
    lastAirDate,
    rating,
    numberOfSeasons,
    numberOfEpisodes,
    genre,
    cast,
    creator,
    networks,
    keywords
  } = series;

  // Generate enhanced SEO title
  const seoTitle = `Watch ${title} All Seasons Online Free | Complete Series | MonsterMunchers`;

  // Generate enhanced description
  const seoDescription = `Stream all ${numberOfSeasons} seasons of ${title} in stunning 4K. ${plot?.substring(0, 150)}... Created by ${creator?.slice(0, 2).join(', ')}. All episodes, no ads, instant streaming.`;

  // Generate keywords
  const seoKeywords = [
    title,
    `${title} series`,
    `watch ${title} online`,
    `stream ${title}`,
    `${title} all seasons`,
    `${title} episodes`,
    `${title} free`,
    `${title} tv show`,
    ...(genre || []),
    ...(cast || []),
    ...(creator || []),
    'tv series streaming',
    'complete series',
    'online tv shows',
    'free streaming'
  ].join(', ');

  // Generate structured data
  const seriesSchema = generateTVSeriesSchema({
    ...series,
    id: series.id.toString(),
    type: 'tv',
    numberOfSeasons: series.numberOfSeasons || (seasons?.length || 1),
    numberOfEpisodes: series.numberOfEpisodes || seasons?.reduce((sum, s) => sum + s.episodeCount, 0) || 1,
    seasons: seasons?.map(s => ({
      id: s.seasonNumber.toString(),
      seasonNumber: s.seasonNumber,
      name: `Season ${s.seasonNumber}`,
      episodeCount: s.episodeCount,
      episodes: Array.from({ length: s.episodeCount }, (_, i) => ({
        id: `${series.id}-${s.seasonNumber}-${i + 1}`,
        episodeNumber: i + 1,
        seasonNumber: s.seasonNumber,
        title: `Episode ${i + 1}`
      }))
    })) || [],
    year: series.firstAirDate ? new Date(series.firstAirDate).getFullYear() : new Date().getFullYear(),
    rating: series.rating || 0,
    genre: series.genre?.join(', ') || 'Drama',
    networks: series.networks?.map((network, index) => ({
      id: index + 1,
      name: network,
      originCountry: 'US'
    })) || []
  }, seriesUrl);

  // Add TV episode schema if specific episode
  let episodeSchema = null;
  if (currentSeason && currentEpisode) {
    episodeSchema = generateTVClipSchema(series, currentSeason, currentEpisode);
  }

  // Add video schema for streaming
  const videoSchema = generateVideoSchema({
    name: title,
    description: seoDescription,
    thumbnailUrl: backdrop || poster,
    uploadDate: firstAirDate || new Date().toISOString(),
    embedUrl: `https://monstermunchers.embedseek.xyz/#series_${id}`,
    videoId: `series_${id}`,
    genre: genre,
    keywords: keywords,
    actor: cast,
    director: creator,
    contentRating: rating ? `Rated ${rating}/10` : 'Not Rated',
    productionCompany: networks?.[0] || 'MonsterMunchers',
    requiresSubscription: false,
    regionsAllowed: ['US', 'GB', 'CA', 'AU', 'IN', 'PH']
  }, seriesUrl);

  // Combine structured data
  const allStructuredData = [
    seriesSchema,
    videoSchema,
    ...(episodeSchema ? [episodeSchema] : [])
  ];

  // Hreflang for international versions
  const hreflang = {
    'en': seriesUrl,
    'en-us': `${seriesUrl}?country=us`,
    'en-gb': `${seriesUrl}?country=gb`,
    'es': `${seriesUrl}?lang=es`,
    'fr': `${seriesUrl}?lang=fr`,
    'de': `${seriesUrl}?lang=de`
  };

  // Alternate URLs
  const alternateUrls = {
    'amp': `${seriesUrl}?amp`,
    'm': `${seriesUrl}?mobile`
  };

  // Generate season-specific URLs for better crawling
  const seasonUrls = seasons.map(season =>
    `${seriesUrl}/season/${season.seasonNumber}`
  );

  return (
    <>
      <SEO
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        image={backdrop || poster}
        url={seriesUrl}
        type="tv_show"
        structuredData={allStructuredData}
        canonical={seriesUrl}
        enableIndexNow={true}
        lastModified={new Date().toISOString()}
        hreflang={hreflang}
        alternateUrls={alternateUrls}
        organizationData={{
          name: 'MonsterMunchers',
          url: 'https://monstermunchers.club',
          logo: 'https://monstermunchers.club/logo512.webp',
          description: 'Premium streaming platform for movies and TV shows'
        }}
      />

      {/* Local SEO for better geographic targeting */}
      <LocalSEO
        businessName="MonsterMunchers Streaming"
        serviceArea={['United States', 'Canada', 'United Kingdom', 'Australia', 'India', 'Philippines']}
        businessType="EntertainmentService"
        priceRange="Free"
      />

      {/* Series-specific structured data */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "AggregateRating",
          "itemReviewed": {
            "@type": "TVSeries",
            "name": title
          },
          "ratingValue": rating || "0",
          "reviewCount": "1",
          "bestRating": "10",
          "worstRating": "1"
        })
      }} />

      {/* Season navigation structured data */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ItemList",
          "name": `${title} - All Seasons`,
          "description": `All seasons of ${title} available for streaming`,
          "numberOfItems": seasons.length,
          "itemListElement": seasons.map((season, index) => ({
            "@type": "ListItem",
            "position": index + 1,
            "name": `Season ${season.seasonNumber}`,
            "url": `${seriesUrl}/season/${season.seasonNumber}`
          }))
        })
      }} />

      {/* Series watch action */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WatchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": seriesUrl,
            "inLanguage": "en",
            "actionPlatform": [
              "https://schema.org/DesktopWebPlatform",
              "https://schema.org/MobileWebPlatform",
              "https://schema.org/IOSPlatform",
              "https://schema.org/AndroidPlatform"
            ]
          },
          "actionStatus": "ActiveActionStatus",
          "object": {
            "@type": "TVSeries",
            "name": title,
            "numberOfEpisodes": numberOfEpisodes,
            "numberOfSeasons": numberOfSeasons
          },
          "result": {
            "@type": "WatchAction",
            "name": "Watch All Episodes"
          }
        })
      }} />

      {/* Broadcast event for live streaming */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BroadcastEvent",
          "name": `Stream ${title}`,
          "description": `Live streaming of ${title}`,
          "startDate": new Date().toISOString(),
          "endDate": new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          "isLiveBroadcast": false,
          "workPresented": {
            "@type": "TVSeries",
            "name": title,
            "url": seriesUrl
          }
        })
      }} />
    </>
  );
};

export default SeriesPageSEO;