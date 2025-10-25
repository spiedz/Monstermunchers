/**
 * Description Generator Utilities
 * Generates unique, SEO-optimized descriptions for movies and series
 */

export const generateUniqueMovieDescription = (movie: any): string => {
  const { title, year, genre, plot, rating, director } = movie;

  // Create a unique description based on movie details
  let description = `Watch ${title} (${year}), a ${genre?.toLowerCase()} film`;

  if (director) {
    description += ` directed by ${director}`;
  }

  if (rating && rating > 7) {
    description += `. Rated ${rating}/10, this highly acclaimed movie`;
  }

  if (plot) {
    const shortPlot = plot.length > 100 ? plot.substring(0, 100) + '...' : plot;
    description += ` follows: ${shortPlot}`;
  }

  description += '. Stream now on MonsterMunchers.';

  return description;
};

export const generateSEOKeywords = (movie: any): string => {
  const keywords = [
    movie.title,
    movie.genre?.split(', ')[0] || 'movie',
    movie.director || 'director',
    'streaming',
    'watch online',
    'free movies'
  ];

  return keywords.join(', ');
};

export const generateShortDescription = (movie: any): string => {
  const { title, year, genre } = movie;

  return `${title} (${year}) - ${genre} movie available for streaming.`;
};

export const generateMovieMetaDescription = (movie: any): string => {
  return generateUniqueMovieDescription(movie);
};

export const generateMovieTitle = (movie: any): string => {
  return `${movie.title} (${movie.year}) - Watch Online | MonsterMunchers`;
};

/**
 * Series Description Generators
 */

export const generateUniqueSeriesDescription = (series: any): string => {
  const { title, year, genre, plot, rating, numberOfSeasons, numberOfEpisodes, status } = series;

  // Create a unique description based on series details
  let description = `Watch ${title} (${year}), a ${genre?.toLowerCase()} series`;

  if (status) {
    const statusText = status === 'Ended' ? 'completed' : 'ongoing';
    description += ` (${statusText})`;
  }

  if (numberOfSeasons) {
    description += ` with ${numberOfSeasons} season${numberOfSeasons > 1 ? 's' : ''} and ${numberOfEpisodes || 'multiple'} episodes`;
  }

  if (rating && rating > 7) {
    description += `. Rated ${rating}/10, this critically acclaimed series`;
  }
  if (plot) {
    const shortPlot = plot.length > 120 ? plot.substring(0, 120) + '...' : plot;
    description += ` tells the story: ${shortPlot}`;
  }

  description += '. Binge-watch all seasons now on MonsterMunchers.';

  return description;
};

export const generateShortSeriesDescription = (series: any): string => {
  const { title, year, genre, numberOfSeasons, status } = series;
  const statusText = status === 'Ended' ? 'Complete series' : 'Ongoing series';

  return `${title} (${year}) - ${genre} series with ${numberOfSeasons} season${numberOfSeasons > 1 ? 's' : ''}. ${statusText} available for streaming.`;
};

export const generateSeriesMetaDescription = (series: any): string => {
  return generateUniqueSeriesDescription(series);
};

export const generateSeriesTitle = (series: any): string => {
  return `${series.title} (${series.year}) - Watch All Seasons Online | MonsterMunchers`;
};
