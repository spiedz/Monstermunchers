import { Movie } from '../types/Movie';
import { TVSeries } from '../types/Series';

export const generateMovieAltText = (movie: Movie): string => {
  const baseAlt = movie.title;
  const details = [];

  if (movie.year) details.push(`${movie.year}`);
  if (movie.genre) details.push(movie.genre);
  if (movie.rating && movie.rating > 0) details.push(`Rated ${movie.rating}/10`);
  if (movie.director) details.push(`directed by ${movie.director}`);
  details.push('movie poster');
  details.push('MonsterMunchers streaming platform');

  return `${baseAlt} - ${details.join(', ')}`.replace(' - movie poster, MonsterMunchers streaming platform', ' movie poster on MonsterMunchers streaming platform');
};

export const generateSeriesAltText = (series: TVSeries): string => {
  const baseAlt = series.title;
  const details = [];

  if (series.firstAirDate) details.push(new Date(series.firstAirDate).getFullYear().toString());
  if (series.genre) details.push(series.genre);
  if (series.rating && series.rating > 0) details.push(`Rated ${series.rating}/10`);
  if (series.numberOfSeasons) details.push(`${series.numberOfSeasons} seasons`);
  details.push('TV series poster');
  details.push('MonsterMunchers streaming platform');

  return `${baseAlt} - ${details.join(', ')}`.replace(' - TV series poster, MonsterMunchers streaming platform', ' TV series poster on MonsterMunchers streaming platform');
};

export const generateGenericAltText = (title: string, type: string, additionalInfo?: string): string => {
  const altText = `${title} - ${type}`;
  return additionalInfo ? `${altText} - ${additionalInfo}` : altText;
};