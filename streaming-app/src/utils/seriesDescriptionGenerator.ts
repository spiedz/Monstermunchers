/**
 * Series Description Generator Utilities
 * Generates unique, SEO-optimized descriptions for TV series and content
 */

export const generateUniqueSeriesDescription = (series: any): string => {
  const { title, year, genre, plot, rating, creator, numberOfSeasons } = series;

  // Create a unique description based on series details
  let description = `Watch ${title} (${year}), a ${genre?.toLowerCase()} TV series`;

  if (creator) {
    description += ` created by ${creator}`;
  }

  if (numberOfSeasons) {
    description += `. ${numberOfSeasons} seasons available`;
  }

  if (rating && rating > 7) {
    description += `. Rated ${rating}/10, this highly acclaimed series`;
  }

  if (plot) {
    const shortPlot = plot.length > 100 ? plot.substring(0, 100) + '...' : plot;
    description += ` follows: ${shortPlot}`;
  }

  description += '. Stream all episodes now on MonsterMunchers.';

  return description;
};

export const generateSeriesSEOKeywords = (series: any): string => {
  const keywords = [
    series.title,
    series.genre?.split(', ')[0] || 'TV series',
    series.creator || 'creator',
    'streaming',
    'watch online',
    'TV shows',
    'episodes'
  ];

  return keywords.join(', ');
};

export const generateSeriesShortDescription = (series: any): string => {
  const { title, year, genre, numberOfSeasons } = series;

  return `${title} (${year}) - ${genre} TV series with ${numberOfSeasons} seasons available for streaming.`;
};

export const generateSeriesMetaDescription = (series: any): string => {
  return generateUniqueSeriesDescription(series);
};

export const generateSeriesTitle = (series: any): string => {
  return `${series.title} (${series.year}) - Watch TV Series Online | MonsterMunchers`;
};

