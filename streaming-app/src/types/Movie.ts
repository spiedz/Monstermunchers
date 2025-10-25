export interface Movie {
  id: string;
  title: string;
  year: number;
  rating: number;
  genre: string;
  poster: string;
  backdrop?: string;
  plot?: string;
  director?: string;
  cast?: string[];
  duration?: string;
  country?: string;
  language?: string;
  imdbId?: string;
  tmdbId?: string;
  type?: 'movie' | 'tv';
  // Updated streaming URLs - only working services
  streamingUrls?: {
    movies111: string;
    vidzee: string;
    alternative: string;
    vidlink: string | null;
  };
}

// Search-specific types
export interface SearchResult extends Movie {
  // Additional fields that might be useful for search
  originalTitle?: string;
  popularity?: number;
  voteCount?: number;
  adult?: boolean;
  video?: boolean;
}

export interface SearchFilters {
  type: 'movie' | 'tv' | 'multi';
  year?: {
    from?: number;
    to?: number;
  };
  rating?: {
    min?: number;
    max?: number;
  };
  genre?: string[];
  sortBy?: 'relevance' | 'popularity' | 'rating' | 'year' | 'title';
  sortOrder?: 'asc' | 'desc';
}

export interface SearchState {
  query: string;
  results: SearchResult[];
  filters: SearchFilters;
  loading: boolean;
  error: string | null;
  hasSearched: boolean;
  totalResults: number;
  currentPage: number;
  totalPages: number;
}
