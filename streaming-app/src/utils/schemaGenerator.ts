import { Movie } from '../types/Movie';
import { TVSeries } from '../types/Series';

export const generateMovieSchema = (movie: Movie, url: string) => ({
  "@context": "https://schema.org",
  "@type": "Movie",
  "name": movie.title,
  "description": movie.plot || `Watch ${movie.title} in stunning 4K quality on MonsterMunchers`,
  "url": url,
  "image": movie.poster,
  "datePublished": movie.year ? `${movie.year}-01-01` : undefined,
  "genre": movie.genre,
  "contentRating": movie.rating ? `Rated ${movie.rating}/10` : "Not Rated",
  "duration": movie.duration ? `PT${movie.duration}` : undefined,
  "actor": movie.cast?.slice(0, 5).map(actor => ({
    "@type": "Person",
    "name": actor
  })),
  "director": movie.director ? [{
    "@type": "Person",
    "name": movie.director
  }] : [],
  "inLanguage": "en",
  "isAccessibleForFree": true,
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock"
  },
  "potentialAction": {
    "@type": "WatchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": url
    }
  }
});

export const generateTVSeriesSchema = (series: TVSeries, url: string) => ({
  "@context": "https://schema.org",
  "@type": "TVSeries",
  "name": series.title,
  "description": series.plot || `Watch ${series.title} in stunning 4K quality on MonsterMunchers`,
  "url": url,
  "image": series.poster,
  "datePublished": series.firstAirDate,
  "genre": series.genre,
  "contentRating": series.rating ? `Rated ${series.rating}/10` : "Not Rated",
  "numberOfEpisodes": series.numberOfEpisodes,
  "numberOfSeasons": series.numberOfSeasons,
  "actor": series.cast?.slice(0, 5).map(actor => ({
    "@type": "Person",
    "name": actor
  })),
    "inLanguage": "en",
  "isAccessibleForFree": true,
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock"
  },
  "potentialAction": {
    "@type": "WatchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": url
    }
  }
});

export const generateBreadcrumbSchema = (breadcrumbs: Array<{name: string, url: string}>) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": breadcrumbs.map((breadcrumb, index) => ({
    "@type": "ListItem",
    "position": index + 1,
    "name": breadcrumb.name,
    "item": breadcrumb.url
  }))
});

export const generateWebSiteSchema = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "MonsterMunchers",
  "description": "Stream 100,000+ movies and TV shows online in 4K quality. No ads, no registration required. Your ultimate streaming destination.",
  "url": "https://monstermunchers.club",
  "potentialAction": {
    "@type": "SearchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": "https://monstermunchers.club/search?q={search_term_string}"
    },
    "query-input": "required name=search_term_string"
  },
  "publisher": {
    "@type": "Organization",
    "name": "MonsterMunchers",
    "url": "https://monstermunchers.club",
    "logo": {
      "@type": "ImageObject",
      "url": "https://monstermunchers.club/logo.png",
      "width": 512,
      "height": 512
    }
  },
  "sameAs": [
    "https://www.facebook.com/monstermunchers",
    "https://www.twitter.com/monstermunchers",
    "https://www.instagram.com/monstermunchers"
  ]
});

export const generateFAQSchema = (faqs: Array<{question: string, answer: string}>) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": faqs.map(faq => ({
    "@type": "Question",
    "name": faq.question,
    "acceptedAnswer": {
      "@type": "Answer",
      "text": faq.answer
    }
  }))
});