/**
 * Advanced Video Structured Data Generator
 * Enhanced Schema.org markup for video content to improve rich snippets
 */

export interface VideoSchemaData {
  name: string;
  description: string;
  thumbnailUrl: string;
  uploadDate: string;
  duration?: string;
  contentUrl?: string;
  embedUrl?: string;
  videoId?: string;
  genre?: string[];
  keywords?: string[];
  actor?: string[];
  director?: string[];
  contentRating?: string;
  productionCompany?: string;
  datePublished?: string;
  expires?: string;
  requiresSubscription?: boolean;
  regionsAllowed?: string[];
}

export const generateVideoSchema = (videoData: VideoSchemaData, pageUrl: string) => ({
  "@context": "https://schema.org",
  "@type": "VideoObject",
  "name": videoData.name,
  "description": videoData.description,
  "thumbnailUrl": videoData.thumbnailUrl,
  "uploadDate": videoData.uploadDate,
  "duration": videoData.duration,
  "contentUrl": videoData.contentUrl,
  "embedUrl": videoData.embedUrl,
  "videoId": videoData.videoId,
  "genre": videoData.genre,
  "keywords": videoData.keywords?.join(", "),
  "actor": videoData.actor?.map(actor => ({
    "@type": "Person",
    "name": actor
  })),
  "director": videoData.director?.map(director => ({
    "@type": "Person",
    "name": director
  })),
  "contentRating": videoData.contentRating,
  "productionCompany": videoData.productionCompany ? [{
    "@type": "Organization",
    "name": videoData.productionCompany
  }] : [],
  "datePublished": videoData.datePublished,
  "expires": videoData.expires,
  "requiresSubscription": videoData.requiresSubscription || false,
  "regionsAllowed": videoData.regionsAllowed || ["US", "GB", "CA", "AU"],
  "potentialAction": {
    "@type": "WatchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": pageUrl,
      "inLanguage": "en",
      "actionPlatform": [
        "https://schema.org/DesktopWebPlatform",
        "https://schema.org/MobileWebPlatform"
      ]
    }
  },
  "mainEntityOfPage": {
    "@type": "WebPage",
    "@id": pageUrl
  }
});

export const generateMovieClipSchema = (movieData: any, trailerUrl?: string) => ({
  "@context": "https://schema.org",
  "@type": "MovieClip",
  "name": `${movieData.title} - Official Trailer`,
  "description": `Watch the official trailer for ${movieData.title}`,
  "thumbnailUrl": movieData.poster,
  "embedUrl": trailerUrl,
  "uploadDate": movieData.releaseDate || new Date().toISOString(),
  "duration": movieData.trailerDuration || "PT2M30S",
  "partOfSeason": {
    "@type": "Movie",
    "name": movieData.title,
    "director": movieData.director ? [{
      "@type": "Person",
      "name": movieData.director
    }] : [],
    "genre": movieData.genre
  }
});

export const generateTVClipSchema = (seriesData: any, seasonNumber: number, episodeNumber: number) => ({
  "@context": "https://schema.org",
  "@type": "TVEpisode",
  "name": `${seriesData.title} - S${seasonNumber}E${episodeNumber}`,
  "description": seriesData.plot || `Watch ${seriesData.title} Season ${seasonNumber} Episode ${episodeNumber}`,
  "thumbnailUrl": seriesData.poster,
  "datePublished": seriesData.airDate || new Date().toISOString(),
  "duration": seriesData.episodeDuration || "PT45M",
  "partOfSeason": {
    "@type": "TVSeason",
    "seasonNumber": seasonNumber,
    "partOfSeries": {
      "@type": "TVSeries",
      "name": seriesData.title,
      "genre": seriesData.genre
    }
  },
  "position": episodeNumber
});

export const generateBroadcastEventSchema = (videoData: VideoSchemaData, startTime: string) => ({
  "@context": "https://schema.org",
  "@type": "BroadcastEvent",
  "name": `Stream ${videoData.name}`,
  "description": `Live streaming of ${videoData.name}`,
  "startDate": startTime,
  "endDate": new Date(new Date(startTime).getTime() + (parseInt(videoData.duration?.replace(/[PTMS]/g, '') || '0') * 1000)).toISOString(),
  "isLiveBroadcast": false,
  "workPresented": {
    "@type": "MediaObject",
    "name": videoData.name,
    "description": videoData.description,
    "thumbnailUrl": videoData.thumbnailUrl
  }
});