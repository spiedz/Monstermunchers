import { Movie } from './Movie';

// Episode interface
export interface Episode {
  id: string;
  episodeNumber: number;
  seasonNumber: number;
  title: string;
  overview?: string;
  airDate?: string;
  runtime?: number;
  stillPath?: string;
  voteAverage?: number;
  voteCount?: number;
  // Streaming URLs for this specific episode
  streamingUrls?: {
    movies111: string;
    vidzee: string;
    alternative: string;
    vidlink: string | null;
  };
}

// Season interface
export interface Season {
  id: string;
  seasonNumber: number;
  name: string;
  overview?: string;
  airDate?: string;
  episodeCount: number;
  posterPath?: string;
  episodes: Episode[];
}

// TV Series interface extending Movie
export interface TVSeries extends Omit<Movie, 'type'> {
  type: 'tv';
  // TV-specific properties
  numberOfSeasons: number;
  numberOfEpisodes: number;
  firstAirDate?: string;
  lastAirDate?: string;
  status?: 'Returning Series' | 'Planned' | 'In Production' | 'Ended' | 'Canceled' | 'Pilot';
  seasons: Season[];
  // Network information
  networks?: Array<{
    id: number;
    name: string;
    logoPath?: string;
    originCountry: string;
  }>;
  // Episode run time (can vary per episode)
  episodeRunTime?: number[];
  // Series streaming URLs (for the show overall)
  seriesStreamingUrls?: {
    movies111: string;
    vidzee: string;
    alternative: string;
    vidlink: string | null;
  };
}

// Watch progress tracking
export interface EpisodeWatchProgress {
  seriesId: string;
  seasonNumber: number;
  episodeNumber: number;
  progress: number; // 0-100 percentage
  watchedAt: string; // ISO timestamp
  duration: number; // total episode duration in seconds
}

export interface SeriesWatchProgress {
  seriesId: string;
  lastWatchedSeason: number;
  lastWatchedEpisode: number;
  totalWatchedEpisodes: number;
  totalEpisodes: number;
  completionPercentage: number;
  lastWatchedAt: string;
  episodes: EpisodeWatchProgress[];
}

// Series search and filtering
export interface SeriesFilters {
  year?: {
    from?: number;
    to?: number;
  };
  rating?: {
    min?: number;
    max?: number;
  };
  genre?: string[];
  status?: string[];
  sortBy?: 'relevance' | 'popularity' | 'vote_average' | 'year' | 'title' | 'first_air_date' | 'revenue';
  sortOrder?: 'asc' | 'desc';
  firstAirDateGte?: number;
  firstAirDateLte?: number;
  voteAverageGte?: number;
  voteCountGte?: number;
  withGenres?: string[];
}

export interface SeriesSearchState {
  query: string;
  results: TVSeries[];
  filters: SeriesFilters;
  loading: boolean;
  error: string | null;
  hasSearched: boolean;
  totalResults: number;
  currentPage: number;
  totalPages: number;
}

// Navigation state for series detail page
export interface SeriesNavigationState {
  selectedSeason: number;
  selectedEpisode: number | null;
  autoPlay: boolean;
  showSeasonSelector: boolean;
}


