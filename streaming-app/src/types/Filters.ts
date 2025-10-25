export interface FilterOptions {
  page?: number;
  year?: number;
  genre?: string;
  rating?: number;
  sortBy?: 'popularity' | 'vote_average' | 'release_date' | 'first_air_date' | 'title' | 'revenue';
  sortOrder?: 'asc' | 'desc';
  primaryReleaseYearGte?: number;
  primaryReleaseYearLte?: number;
  voteAverageGte?: number;
  voteCountGte?: number;
  withGenres?: string[];
}

export interface Genre {
  id: number;
  name: string;
}