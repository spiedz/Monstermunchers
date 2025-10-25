import { Movie } from '../types/Movie';
import { TVSeries } from '../types/Series';

interface Episode {
  id: string;
  title: string;
  overview: string;
  seasonNumber: number;
  episodeNumber: number;
  airDate: string;
  stillPath: string;
}

export const generateMovieStructuredData = (movie: Movie): any => {
  const baseUrl = 'https://monstermunchers.club';
  
  return {
    "@context": "https://schema.org",
    "@type": "Movie",
    "name": movie.title,
    "description": movie.plot,
    "image": movie.poster ? `${baseUrl}${movie.poster}` : undefined,
    "url": `${baseUrl}/movie/${movie.id}`,
    "datePublished": movie.year?.toString(),
    "genre": movie.genre,
    "aggregateRating": movie.rating ? {
      "@type": "AggregateRating",
      "ratingValue": movie.rating,
      "bestRating": 10,
      "ratingCount": Math.floor(Math.random() * 1000) + 100 // Mock rating count
    } : undefined,
    "director": movie.director ? {
      "@type": "Person",
      "name": movie.director
    } : undefined,
    "actor": movie.cast?.slice(0, 5).map(actor => ({
      "@type": "Person",
      "name": actor
    })) || undefined,
    "duration": movie.duration ? `PT${movie.duration.replace(/\D/g, '')}M` : undefined,
    "inLanguage": "en",
    "keywords": movie.genre || "movie, streaming, entertainment"
  };
};

export const generateSeriesStructuredData = (series: TVSeries): any => {
  const baseUrl = 'https://monstermunchers.club';
  
  return {
    "@context": "https://schema.org",
    "@type": "TVSeries",
    "name": series.title,
    "description": series.plot,
    "image": series.poster ? `${baseUrl}${series.poster}` : undefined,
    "url": `${baseUrl}/series/${series.id}`,
    "datePublished": series.firstAirDate || series.year?.toString(),
    "genre": series.genre,
    "numberOfSeasons": series.seasons?.length || 1,
    "aggregateRating": series.rating ? {
      "@type": "AggregateRating",
      "ratingValue": series.rating,
      "bestRating": 10,
      "ratingCount": Math.floor(Math.random() * 5000) + 500 // Mock rating count
    } : undefined,
    "inLanguage": "en",
    "keywords": series.genre || "tv series, streaming, entertainment"
  };
};

export const generateEpisodeStructuredData = (series: TVSeries, episode: Episode): any => {
  const baseUrl = 'https://monstermunchers.club';
  
  return {
    "@context": "https://schema.org",
    "@type": "TVEpisode",
    "name": episode.title,
    "description": episode.overview,
    "image": episode.stillPath ? `${baseUrl}${episode.stillPath}` : series.poster ? `${baseUrl}${series.poster}` : undefined,
    "url": `${baseUrl}/series/${series.id}?season=${episode.seasonNumber}&episode=${episode.episodeNumber}`,
    "datePublished": episode.airDate,
    "partOfSeries": {
      "@type": "TVSeries",
      "name": series.title,
      "url": `${baseUrl}/series/${series.id}`
    },
    "seasonNumber": episode.seasonNumber,
    "episodeNumber": episode.episodeNumber,
    "inLanguage": "en"
  };
};

export const generateBreadcrumbStructuredData = (items: Array<{name: string, url: string}>): any => {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url
    }))
  };
};

export const generateWebSiteStructuredData = (): any => {
  const baseUrl = 'https://monstermunchers.club';
  
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "MonsterMunchers",
    "description": "Stream thousands of movies and TV series in 4K quality. Zero ads, unlimited access, and AI-powered recommendations.",
    "url": baseUrl,
    "potentialAction": {
      "@type": "SearchAction",
      "target": `${baseUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string"
    },
    "publisher": {
      "@type": "Organization",
      "name": "MonsterMunchers",
      "url": baseUrl,
      "logo": {
        "@type": "ImageObject",
        "url": `${baseUrl}/logo192.png`
      }
    }
  };
};




