import React from 'react';
import { SEO } from '../../components/SEO';
import { LocalSEO } from '../../components/LocalSEO';
import { generateMovieSchema } from '../../utils/schemaGenerator';
import { generateVideoSchema } from '../../utils/videoSchemaGenerator';

interface MoviePageSEOProps {
  movie: {
    id: number;
    title: string;
    plot: string;
    poster: string;
    backdrop?: string;
    year?: number;
    rating?: number;
    duration?: string;
    genre?: string[];
    cast?: string[];
    director?: string;
    releaseDate?: string;
    trailerUrl?: string;
    keywords?: string[];
  };
  movieUrl: string;
  hasTrailer?: boolean;
  isStreamable?: boolean;
}

/**
 * Enhanced Movie Page SEO Component
 * Comprehensive SEO optimization for movie detail pages
 */
export const MoviePageSEO: React.FC<MoviePageSEOProps> = ({
  movie,
  movieUrl,
  hasTrailer = false,
  isStreamable = true
}) => {
  const {
    id,
    title,
    plot,
    poster,
    backdrop,
    year,
    rating,
    duration,
    genre,
    cast,
    director,
    releaseDate,
    trailerUrl,
    keywords
  } = movie;

  // Generate enhanced SEO title
  const seoTitle = `Watch ${title} (${year}) Online Free | 4K Streaming | MonsterMunchers`;

  // Generate enhanced description
  const seoDescription = `Watch ${title} (${year}) in stunning 4K quality. ${plot?.substring(0, 150)}... Starring ${cast?.slice(0, 3).join(', ')}. Directed by ${director}. No ads, instant streaming.`;

  // Generate keywords
  const seoKeywords = [
    title,
    `${title} movie`,
    `watch ${title} online`,
    `stream ${title}`,
    `${title} free`,
    `${title} ${year}`,
    `${director} movies`,
    ...(genre || []),
    ...(cast || []),
    '4k streaming',
    'hd movies',
    'online movies',
    'free streaming'
  ].join(', ');

  // Generate structured data
  const movieSchema = generateMovieSchema({
    ...movie,
    id: movie.id.toString(),
    year: movie.year || new Date().getFullYear(),
    rating: movie.rating || 0,
    genre: movie.genre?.join(', ') || 'Action'
  }, movieUrl);

  // Add video schema if streamable
  let videoSchema = null;
  if (isStreamable) {
    videoSchema = generateVideoSchema({
      name: title,
      description: seoDescription,
      thumbnailUrl: backdrop || poster,
      uploadDate: releaseDate || new Date().toISOString(),
      duration: duration?.replace(/[hm]/g, (match) => match === 'h' ? 'H' : 'M').replace(/(\d+)([HM])/g, 'PT$1$2'),
      embedUrl: `https://monstermunchers.embedseek.xyz/#movie_${id}`,
      videoId: `movie_${id}`,
      genre: genre,
      keywords: keywords,
      actor: cast,
      director: director ? [director] : [],
      contentRating: rating ? `Rated ${rating}/10` : 'Not Rated',
      productionCompany: 'MonsterMunchers',
      requiresSubscription: false,
      regionsAllowed: ['US', 'GB', 'CA', 'AU', 'IN', 'PH']
    }, movieUrl);
  }

  // Combine structured data
  const allStructuredData = videoSchema
    ? [movieSchema, videoSchema]
    : [movieSchema];

  // Hreflang for international versions
  const hreflang = {
    'en': movieUrl,
    'en-us': `${movieUrl}?country=us`,
    'en-gb': `${movieUrl}?country=gb`,
    'es': `${movieUrl}?lang=es`,
    'fr': `${movieUrl}?lang=fr`,
    'de': `${movieUrl}?lang=de`
  };

  // Alternate URLs
  const alternateUrls = {
    'amp': `${movieUrl}?amp`,
    'm': `${movieUrl}?mobile`
  };

  return (
    <>
      <SEO
        title={seoTitle}
        description={seoDescription}
        keywords={seoKeywords}
        image={backdrop || poster}
        url={movieUrl}
        type="movie"
        structuredData={allStructuredData}
        canonical={movieUrl}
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

      {/* Additional movie-specific meta tags */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "AggregateRating",
          "itemReviewed": {
            "@type": "Movie",
            "name": title
          },
          "ratingValue": rating || "0",
          "reviewCount": "1",
          "bestRating": "10",
          "worstRating": "1"
        })
      }} />

      {/* Rich snippet for watch action */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WatchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": movieUrl,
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
            "@type": "Movie",
            "name": title,
            "url": movieUrl
          },
          "result": {
            "@type": "WatchAction",
            "name": "Watch Now"
          }
        })
      }} />
    </>
  );
};

export default MoviePageSEO;