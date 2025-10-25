
/**
 * SEO Service
 * Generates rich metadata, structured data, and unique content for movies
 */

interface MovieSEOData {
  title: string;
  description: string;
  keywords: string[];
  structuredData: any;
  openGraph: {
    title: string;
    description: string;
    image: string;
    type: string;
    url: string;
  };
  twitterCard: {
    card: string;
    title: string;
    description: string;
    image: string;
  };
  faqSchema: any[];
  breadcrumbs: Array<{
    name: string;
    url: string;
  }>;
}

interface MovieData {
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
  director?: string;
  writer?: string;
  producer?: string;
}

interface SeriesData {
  id: string;
  title: string;
  year: number;
  plot: string; // overview from seriesService
  genre: string; // single genre string from seriesService
  rating: number;
  poster: string;
  backdrop?: string;
  imdbId?: string;
  tmdbId: string;
  country?: string;
  language?: string;
  director?: string;
  cast: string[]; // array of strings from seriesService
  duration?: string; // runtime as string from seriesService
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
  // Additional fields that might be available
  overview?: string;
  genres?: Array<{ name: string }>;
  crew?: Array<{ name: string; job: string }>;
  createdBy?: Array<{ name: string }>;
}

class SEOService {
  private readonly SITE_NAME = 'MonsterMunchers';
  private readonly SITE_URL = 'https://monstermunchers.club';
  private readonly DEFAULT_IMAGE = '/logo.png';

  /**
   * Generate comprehensive SEO data for a movie
   */
  generateMovieSEO(movie: MovieData): MovieSEOData {
    const title = this.generateMovieTitle(movie);
    const description = this.generateMovieDescription(movie);
    const keywords = this.generateKeywords(movie);
    const structuredData = this.generateStructuredData(movie);
    const openGraph = this.generateOpenGraph(movie, title, description);
    const twitterCard = this.generateTwitterCard(movie, title, description);
    const faqSchema = this.generateFAQSchema(movie);
    const breadcrumbs = this.generateBreadcrumbs(movie);

    return {
      title,
      description,
      keywords,
      structuredData,
      openGraph,
      twitterCard,
      faqSchema,
      breadcrumbs
    };
  }

  /**
   * Generate comprehensive SEO data for a TV series
   */
  generateSeriesSEO(series: SeriesData, season?: number, episode?: number): MovieSEOData {
    const title = this.generateSeriesTitle(series, season, episode);
    const description = this.generateSeriesDescription(series, season, episode);
    const keywords = this.generateSeriesKeywords(series, season, episode);
    const structuredData = this.generateSeriesStructuredData(series, season, episode);
    const openGraph = this.generateSeriesOpenGraph(series, title, description, season, episode);
    const twitterCard = this.generateSeriesTwitterCard(series, title, description, season, episode);
    const faqSchema = this.generateSeriesFAQSchema(series, season, episode);
    const breadcrumbs = this.generateSeriesBreadcrumbs(series, season, episode);

    return {
      title,
      description,
      keywords,
      structuredData,
      openGraph,
      twitterCard,
      faqSchema,
      breadcrumbs
    };
  }

  /**
   * Generate SEO-optimized movie title
   */
  private generateMovieTitle(movie: MovieData): string {
    const year = movie.year;
    const genre = movie.genres[0]?.name || 'Movie';
    
    return `${movie.title} (${year}) - Watch Online Free | ${this.SITE_NAME}`;
  }

  /**
   * Generate unique, rich movie description - SEO optimized for "where to watch" intent
   */
  private generateMovieDescription(movie: MovieData): string {
    const baseDescription = movie.overview || '';
    const year = movie.year;
    const runtime = this.formatRuntime(movie.runtime);
    const genres = movie.genres.map(g => g.name).join(', ');
    const director = movie.director || movie.crew.find(c => c.job === 'Director')?.name || 'Unknown';
    const rating = movie.rating ? `${movie.rating}/10` : 'Not rated';
    
    // Create a unique, SEO-rich description with high-value keywords
    let description = `Where to watch ${movie.title} (${year}) online free? Stream ${movie.title} in HD quality with no sign up. `;
    description += `${movie.title} is a ${genres.toLowerCase()} film directed by ${director}. `;
    
    if (baseDescription && baseDescription.length > 50) {
      description += baseDescription.substring(0, 80) + '... ';
    }
    
    description += `Watch ${movie.title} free online with multiple streaming sources. `;
    description += `No registration required. HD quality available.`;
    
    return description.substring(0, 160); // Keep under 160 characters for SEO
  }

  /**
   * Generate relevant keywords - Optimized for "where to watch" searches
   */
  private generateKeywords(movie: MovieData): string[] {
    const keywords = new Set<string>();
    
    // High-value "where to watch" keywords (Google's most searched)
    keywords.add(`where to watch ${movie.title}`);
    keywords.add(`where to watch ${movie.title} free`);
    keywords.add(`where to watch ${movie.title} online`);
    keywords.add(`where to watch ${movie.title} online free`);
    keywords.add(`${movie.title} where to watch`);
    keywords.add(`${movie.title} watch online free`);
    keywords.add(`${movie.title} stream free`);
    keywords.add(`${movie.title} free streaming`);
    keywords.add(`${movie.title} full movie free`);
    keywords.add(`${movie.title} watch free online`);
    keywords.add(`${movie.title} no sign up`);
    keywords.add(`${movie.title} no registration`);
    
    // Basic movie info
    keywords.add(movie.title.toLowerCase());
    keywords.add(movie.title.toLowerCase().replace(/\s+/g, ''));
    keywords.add(`${movie.title} ${movie.year}`);
    keywords.add(`watch ${movie.title}`);
    keywords.add(`${movie.title} online`);
    keywords.add(`${movie.title} free`);
    keywords.add(`${movie.title} streaming`);
    keywords.add(`${movie.title} HD`);
    keywords.add(`${movie.title} 1080p`);
    
    // Genres with watch intent
    movie.genres.forEach(genre => {
      keywords.add(genre.name.toLowerCase());
      keywords.add(`${genre.name.toLowerCase()} movies`);
      keywords.add(`watch ${genre.name.toLowerCase()} movies free`);
    });
    
    // Cast
    movie.cast.slice(0, 3).forEach(actor => {
      keywords.add(actor.name.toLowerCase());
    });
    
    // Director
    if (movie.director) {
      keywords.add(movie.director.toLowerCase());
      keywords.add(`movies by ${movie.director.toLowerCase()}`);
    }
    
    // Year
    keywords.add(movie.year.toString());
    keywords.add(`${movie.year} movies`);
    
    // Quality
    keywords.add('hd');
    keywords.add('4k');
    keywords.add('streaming');
    keywords.add('online movies');
    keywords.add('free movies');
    
    return Array.from(keywords);
  }

  /**
   * Generate structured data (JSON-LD)
   */
  private generateStructuredData(movie: MovieData): any {
    const cast = movie.cast.slice(0, 10).map(actor => ({
      "@type": "Person",
      "name": actor.name,
      "characterName": actor.character
    }));

    const director = movie.director || movie.crew.find(c => c.job === 'Director')?.name;
    const writer = movie.writer || movie.crew.find(c => c.job === 'Writer')?.name;
    const producer = movie.producer || movie.crew.find(c => c.job === 'Producer')?.name;

    return {
      "@context": "https://schema.org",
      "@type": "Movie",
      "name": movie.title,
      "description": movie.overview,
      "datePublished": `${movie.year}-01-01`,
      "duration": `PT${movie.runtime}M`,
      "genre": movie.genres.map(g => g.name),
      "actor": cast,
      "director": director ? { "@type": "Person", "name": director } : undefined,
      "writer": writer ? { "@type": "Person", "name": writer } : undefined,
      "producer": producer ? { "@type": "Person", "name": producer } : undefined,
      "aggregateRating": movie.rating ? {
        "@type": "AggregateRating",
        "ratingValue": movie.rating,
        "bestRating": 10,
        "worstRating": 1,
        "ratingCount": 1000
      } : undefined,
      "image": movie.poster ? `https://image.tmdb.org/t/p/w500${movie.poster}` : this.DEFAULT_IMAGE,
      "url": `${this.SITE_URL}/movie/${movie.tmdbId}`,
      "sameAs": movie.imdbId ? `https://www.imdb.com/title/${movie.imdbId}/` : undefined
    };
  }

  /**
   * Generate Open Graph data
   */
  private generateOpenGraph(movie: MovieData, title: string, description: string): any {
    return {
      title,
      description,
      image: movie.poster ? `https://image.tmdb.org/t/p/w500${movie.poster}` : this.DEFAULT_IMAGE,
      type: 'video.movie',
      url: `${this.SITE_URL}/movie/${movie.tmdbId}`,
      site_name: this.SITE_NAME
    };
  }

  /**
   * Generate Twitter Card data
   */
  private generateTwitterCard(movie: MovieData, title: string, description: string): any {
    return {
      card: 'summary_large_image',
      title,
      description,
      image: movie.poster ? `https://image.tmdb.org/t/p/w500${movie.poster}` : this.DEFAULT_IMAGE,
      site: '@monstermunchers',
      creator: '@monstermunchers'
    };
  }

  /**
   * Generate FAQ schema
   */
  private generateFAQSchema(movie: MovieData): any[] {
    const faqs = [
      {
        "@type": "Question",
        "name": `Is ${movie.title} available on Netflix?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${movie.title} (${movie.year}) may be available on Netflix depending on your region. Check your local Netflix library or use our streaming sources to watch it online.`
        }
      },
      {
        "@type": "Question",
        "name": `How long is ${movie.title}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${movie.title} has a runtime of ${this.formatRuntime(movie.runtime)}.`
        }
      },
      {
        "@type": "Question",
        "name": `Who stars in ${movie.title}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${movie.title} stars ${movie.cast.slice(0, 3).map(actor => actor.name).join(', ')}${movie.cast.length > 3 ? ' and more' : ''}.`
        }
      }
    ];

    if (movie.director) {
      faqs.push({
        "@type": "Question",
        "name": `Who directed ${movie.title}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${movie.title} was directed by ${movie.director}.`
        }
      });
    }

    return faqs;
  }

  /**
   * Generate breadcrumbs
   */
  private generateBreadcrumbs(movie: MovieData): Array<{ name: string; url: string }> {
    return [
      { name: 'Home', url: '/' },
      { name: 'Movies', url: '/movies' },
      { name: movie.title, url: `/movie/${movie.tmdbId}` }
    ];
  }



  /**
   * Generate SEO-optimized series title
   */
  private generateSeriesTitle(series: SeriesData, season?: number, episode?: number): string {
    const year = series.year;
    const status = series.status === 'Ended' ? ' (Ended)' : '';
    
    if (episode && season) {
      return `${series.title} S${season}E${episode} - Watch Online Free | ${this.SITE_NAME}`;
    } else if (season) {
      return `${series.title} Season ${season} - Watch Online Free | ${this.SITE_NAME}`;
    } else {
      return `${series.title} (${year})${status} - Watch Online Free | ${this.SITE_NAME}`;
    }
  }

  /**
   * Generate unique, rich series description - SEO optimized for "where to watch" intent
   */
  private generateSeriesDescription(series: SeriesData, season?: number, episode?: number): string {
    const baseDescription = series.plot || series.overview || '';
    const year = series.year;
    const seasons = series.numberOfSeasons;
    const episodes = series.numberOfEpisodes;
    const genres = series.genres ? series.genres.map(g => g.name).join(', ') : series.genre || 'TV Series';
    const status = series.status === 'Ended' ? ' (Ended)' : ' (Ongoing)';
    const networks = series.networks ? series.networks.map(n => n.name).join(', ') : '';
    
    let description = '';
    
    if (episode && season) {
      description = `Where to watch ${series.title} Season ${season} Episode ${episode} online free? Stream ${series.title} S${season}E${episode} in HD quality with no sign up. `;
    } else if (season) {
      description = `Where to watch ${series.title} Season ${season} online free? Stream all episodes of ${series.title} Season ${season} in HD quality with no sign up. `;
    } else {
      description = `Where to watch ${series.title} (${year})${status} online free? Stream all ${seasons} seasons and ${episodes} episodes of ${series.title} in HD quality with no sign up. `;
    }
    
    description += `${series.title} is a ${genres.toLowerCase()} series${networks ? ` on ${networks}` : ''}. `;
    
    if (baseDescription && baseDescription.length > 50) {
      description += baseDescription.substring(0, 80) + '... ';
    }
    
    description += `Watch ${series.title} free online with multiple streaming sources. `;
    description += `No registration required. HD quality available.`;
    
    return description.substring(0, 160); // Keep under 160 characters for SEO
  }

  /**
   * Generate relevant keywords for series - Optimized for "where to watch" searches
   */
  private generateSeriesKeywords(series: SeriesData, season?: number, episode?: number): string[] {
    const keywords = new Set<string>();
    
    // High-value "where to watch" keywords for series
    keywords.add(`where to watch ${series.title}`);
    keywords.add(`where to watch ${series.title} free`);
    keywords.add(`where to watch ${series.title} online`);
    keywords.add(`where to watch ${series.title} online free`);
    keywords.add(`${series.title} where to watch`);
    keywords.add(`${series.title} watch online free`);
    keywords.add(`${series.title} stream free`);
    keywords.add(`${series.title} free streaming`);
    keywords.add(`${series.title} full episodes free`);
    keywords.add(`${series.title} watch free online`);
    keywords.add(`${series.title} no sign up`);
    keywords.add(`${series.title} no registration`);
    keywords.add(`${series.title} binge watch`);
    keywords.add(`${series.title} all seasons`);
    
    // Season-specific keywords
    if (season) {
      keywords.add(`${series.title} season ${season}`);
      keywords.add(`${series.title} season ${season} free`);
      keywords.add(`watch ${series.title} season ${season} online`);
      keywords.add(`${series.title} s${season}`);
      keywords.add(`${series.title} s${season} free`);
    }
    
    // Episode-specific keywords
    if (episode && season) {
      keywords.add(`${series.title} s${season}e${episode}`);
      keywords.add(`${series.title} season ${season} episode ${episode}`);
      keywords.add(`watch ${series.title} s${season}e${episode} free`);
      keywords.add(`${series.title} episode ${episode} season ${season}`);
    }
    
    // Basic series info
    keywords.add(series.title.toLowerCase());
    keywords.add(series.title.toLowerCase().replace(/\s+/g, ''));
    keywords.add(`${series.title} ${series.year}`);
    keywords.add(`watch ${series.title}`);
    keywords.add(`${series.title} online`);
    keywords.add(`${series.title} free`);
    keywords.add(`${series.title} streaming`);
    keywords.add(`${series.title} HD`);
    keywords.add(`${series.title} 1080p`);
    keywords.add(`${series.title} tv show`);
    keywords.add(`${series.title} series`);
    
    // Genres with watch intent
    if (series.genres) {
      series.genres.forEach(genre => {
        keywords.add(genre.name.toLowerCase());
        keywords.add(`${genre.name.toLowerCase()} series`);
        keywords.add(`watch ${genre.name.toLowerCase()} series free`);
      });
    } else if (series.genre) {
      keywords.add(series.genre.toLowerCase());
      keywords.add(`${series.genre.toLowerCase()} series`);
      keywords.add(`watch ${series.genre.toLowerCase()} series free`);
    }
    
    // Cast
    if (series.cast) {
      series.cast.slice(0, 3).forEach(actor => {
        keywords.add(actor.toLowerCase());
      });
    }
    
    // Creator
    if (series.createdBy && series.createdBy.length > 0) {
      keywords.add(series.createdBy[0].name.toLowerCase());
      keywords.add(`series by ${series.createdBy[0].name.toLowerCase()}`);
    }
    
    // Year
    keywords.add(series.year.toString());
    keywords.add(`${series.year} series`);
    
    // Status
    if (series.status === 'Ended') {
      keywords.add(`${series.title} complete series`);
      keywords.add(`${series.title} all episodes`);
    }
    
    return Array.from(keywords);
  }

  private generateSeriesStructuredData(series: SeriesData, season?: number, episode?: number): any {
    const cast = series.cast ? series.cast.slice(0, 5).map(actor => ({
      "@type": "Person",
      "name": actor
    })) : [];
    
    const creator = series.createdBy && series.createdBy.length > 0 ? {
      "@type": "Person",
      "name": series.createdBy[0].name
    } : undefined;
    
    const director = series.director;
    const writer = series.crew ? series.crew.find(c => c.job === 'Writer')?.name : undefined;
    
    const genres = series.genres ? series.genres.map(g => g.name) : (series.genre ? [series.genre] : []);
    const networks = series.networks ? series.networks.map(n => ({ "@type": "Organization", "name": n.name })) : [];
    
    return {
      "@context": "https://schema.org",
      "@type": "TVSeries",
      "name": series.title,
      "description": series.plot || series.overview,
      "datePublished": series.firstAirDate,
      "dateModified": series.lastAirDate,
      "numberOfSeasons": series.numberOfSeasons,
      "numberOfEpisodes": series.numberOfEpisodes,
      "duration": series.duration || "PT45M", // Default 45 minutes if not available
      "genre": genres,
      "actor": cast,
      "creator": creator,
      "director": director ? { "@type": "Person", "name": director } : undefined,
      "writer": writer ? { "@type": "Person", "name": writer } : undefined,
      "aggregateRating": series.rating ? {
        "@type": "AggregateRating",
        "ratingValue": series.rating,
        "bestRating": 10,
        "worstRating": 1,
        "ratingCount": 1000
      } : undefined,
      "image": series.poster ? `https://image.tmdb.org/t/p/w500${series.poster}` : this.DEFAULT_IMAGE,
      "url": `${this.SITE_URL}/series/${series.tmdbId || series.id}`,
      "sameAs": series.imdbId ? `https://www.imdb.com/title/${series.imdbId}/` : undefined,
      "inLanguage": series.language,
      "countryOfOrigin": series.country,
      "publisher": networks,
      "contentRating": series.rating ? `${series.rating}/10` : undefined
    };
  }

  /**
   * Generate Open Graph data for series
   */
  private generateSeriesOpenGraph(series: SeriesData, title: string, description: string, season?: number, episode?: number): any {
    return {
      title,
      description,
      image: series.poster ? `https://image.tmdb.org/t/p/w500${series.poster}` : this.DEFAULT_IMAGE,
      type: 'video.tv_show',
      url: `${this.SITE_URL}/series/${series.tmdbId || series.id}${season ? `?season=${season}` : ''}${episode ? `&episode=${episode}` : ''}`,
      site_name: this.SITE_NAME
    };
  }

  /**
   * Generate Twitter Card data for series
   */
  private generateSeriesTwitterCard(series: SeriesData, title: string, description: string, season?: number, episode?: number): any {
    return {
      card: 'summary_large_image',
      title,
      description,
      image: series.poster ? `https://image.tmdb.org/t/p/w500${series.poster}` : this.DEFAULT_IMAGE,
      site: '@monstermunchers',
      creator: '@monstermunchers'
    };
  }

  /**
   * Generate FAQ schema for series
   */
  private generateSeriesFAQSchema(series: SeriesData, season?: number, episode?: number): any[] {
    const faqs = [
      {
        "@type": "Question",
        "name": `Is ${series.title} on Netflix?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${series.title} may be available on Netflix depending on your region. Check your local Netflix library or use our streaming sources to watch it online.`
        }
      },
      {
        "@type": "Question",
        "name": `How many seasons of ${series.title} are there?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${series.title} has ${series.numberOfSeasons} season${series.numberOfSeasons > 1 ? 's' : ''} with a total of ${series.numberOfEpisodes} episodes.`
        }
      },
      {
        "@type": "Question",
        "name": `Who stars in ${series.title}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": series.cast ? `${series.title} stars ${series.cast.slice(0, 3).join(', ')}${series.cast.length > 3 ? ' and more' : ''}.` : `${series.title} features a talented cast.`
        }
      }
    ];

    if (season) {
      faqs.push({
        "@type": "Question",
        "name": `How many episodes are in ${series.title} Season ${season}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `Season ${season} of ${series.title} has multiple episodes. Check our episode guide for the complete list.`
        }
      });
    }

    if (episode && season) {
      faqs.push({
        "@type": "Question",
        "name": `What happens in ${series.title} Season ${season} Episode ${episode}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `Watch ${series.title} S${season}E${episode} to find out what happens in this episode.`
        }
      });
    }

    if (series.createdBy && series.createdBy.length > 0) {
      faqs.push({
        "@type": "Question",
        "name": `Who created ${series.title}?`,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": `${series.title} was created by ${series.createdBy[0].name}.`
        }
      });
    }

    return faqs;
  }

  /**
   * Generate breadcrumbs for series
   */
  private generateSeriesBreadcrumbs(series: SeriesData, season?: number, episode?: number): Array<{ name: string; url: string }> {
    const seriesId = series.tmdbId || series.id;
    const breadcrumbs = [
      { name: 'Home', url: '/' },
      { name: 'TV Series', url: '/series' },
      { name: series.title, url: `/series/${seriesId}` }
    ];

    if (season) {
      breadcrumbs.push({ name: `Season ${season}`, url: `/series/${seriesId}?season=${season}` });
    }

    if (episode && season) {
      breadcrumbs.push({ name: `Episode ${episode}`, url: `/series/${seriesId}?season=${season}&episode=${episode}` });
    }

    return breadcrumbs;
  }


  /**
   * Format runtime in human-readable format
   */
  private formatRuntime(minutes: number): string {
    if (minutes < 60) {
      return `${minutes}m`;
    }
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    
    return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
  }
}

// Export singleton instance
export const seoService = new SEOService();
export default seoService;








