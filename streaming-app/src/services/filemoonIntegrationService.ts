/**
 * FileMoon Integration Service - Public API Access
 * Uses HTTPS domain to avoid mixed content errors
 * Production: Uses https://monstermunchers.embedseek.xyz
 * Development: Direct access to API
 */

// * Public API for browsing shows/movies
// * Use HTTPS domain (working): https://monstermunchers.xyz
const PUBLIC_API_BASE = process.env.REACT_APP_FILEMOON_PUBLIC_API || 'https://monstermunchers.xyz/public';

// * Embed API for getting video sources  
// * Use HTTPS domain (working): https://monstermunchers.xyz
const EMBED_API_BASE = process.env.REACT_APP_FILEMOON_EMBED_API || 'https://monstermunchers.xyz/api/embed';

// ============================================================================
// * Type Definitions
// ============================================================================

export interface FileMoonVideoSource {
  name: string;
  url: string;
  provider: string;
  quality?: string;
  file_size_mb?: number;
  video_id?: number;
  completed_at?: string;
}

interface FileMoonMovie {
  id: number;
  title: string;
  tmdb_id: number;
  embed_url: string;
  stream_url?: string;
  completed_at?: string;
}

interface FileMoonTVEpisode {
  id: number;
  title: string;
  tmdb_id: number;
  season: number;
  episode: number;
  embed_url: string;
  stream_url?: string;
  completed_at?: string;
}

// ============================================================================
// * PUBLIC API METHODS (No Auth Required)
// ============================================================================

const filemoonIntegrationService = {
  
  /**
   * Get movie embed URL by TMDB ID
   * Uses /api/embed/{tmdb_id}?type=movie endpoint
   */
  async getMovieSource(tmdbId: number | string): Promise<FileMoonVideoSource | null> {
    try {
      const response = await fetch(
        `${EMBED_API_BASE}/${tmdbId}?type=movie`,
        {
          signal: AbortSignal.timeout(5000)
        }
      );
      
      if (!response.ok) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`⚠️ FileMoon: Movie ${tmdbId} not available (HTTP ${response.status})`);
        }
        return null;
      }
      
      const data = await response.json();
      
      if (data.embed_url) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`✅ FileMoon: Found movie (TMDB: ${tmdbId})`);
          console.log(`✅ Embed URL: ${data.embed_url}`);
        }
        
        // * Handle different embed URL formats
        let finalEmbedUrl = data.embed_url;
        
        // * FALLBACK: Convert SeekStreaming URL to MonsterMunchers embed URL
        if (data.embed_url.includes('seekstreaming.com/v/')) {
          const fileCode = data.embed_url.split('/v/')[1];
          finalEmbedUrl = `https://monstermunchers.embedseek.xyz/#${fileCode}`;
          
          if (process.env.NODE_ENV === 'development') {
            console.log(`🔄 FALLBACK: Converting SeekStreaming URL to MonsterMunchers embed`);
            console.log(`   Original: ${data.embed_url}`);
            console.log(`   Converted: ${finalEmbedUrl}`);
          }
        }
        
        // * Check if the final URL is a valid MonsterMunchers embed
        const isMonsterMunchersEmbed = finalEmbedUrl.includes('monstermunchers.embedseek.xyz') ||
                                      finalEmbedUrl.includes('monstermunchers.xyz') ||
                                      finalEmbedUrl.includes('embedseek.xyz');
        
        if (isMonsterMunchersEmbed) {
          if (process.env.NODE_ENV === 'development') {
            console.log(`🏠 MonsterMunchers embed URL confirmed: ${finalEmbedUrl}`);
          }
          
          return {
            name: 'monstermunchers-filemoon',
            url: finalEmbedUrl,
            provider: 'MonsterMunchers (Premium HD)',
            quality: data.quality || 'HD',
            video_id: data.id,
            completed_at: data.completed_at,
            file_size_mb: data.file_size_mb
          };
        } else {
          if (process.env.NODE_ENV === 'development') {
            console.log(`⚠️ FileMoon: Movie ${tmdbId} exists but points to external service, not MonsterMunchers hosted`);
          }
          return null;
        }
      }
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`⚠️ FileMoon: Movie ${tmdbId} not found in library`);
      }
      return null;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.log('⚠️ FileMoon movie source check failed:', error);
      }
      return null;
    }
  },
  
  /**
   * Get TV episode embed URL by TMDB ID
   * Uses /public/tv/{tmdb_id}/{season}/{episode} endpoint
   * Returns direct embed URL from MonsterMunchers
   */
  async getSeriesSource(
    tmdbId: number | string,
    season: number,
    episode: number
  ): Promise<FileMoonVideoSource | null> {
    try {
      // * Use public TV endpoint: /public/tv/{tmdb_id}/{season}/{episode}
      const response = await fetch(
        `${PUBLIC_API_BASE}/tv/${tmdbId}/${season}/${episode}`,
        {
          signal: AbortSignal.timeout(5000)
        }
      );
      
      if (!response.ok) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`⚠️ FileMoon: S${season}E${episode} for TMDB ${tmdbId} not available (HTTP ${response.status})`);
        }
        return null;
      }
      
      const data = await response.json();
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔍 FileMoon API Response for S${season}E${episode} (TMDB: ${tmdbId}):`, data);
      }
      
      if (data && data.embed_url) {
        if (process.env.NODE_ENV === 'development') {
          console.log(`✅ FileMoon: Found S${season}E${episode} (TMDB: ${tmdbId})`);
          console.log(`✅ Embed URL: ${data.embed_url}`);
        }
        
        // * Handle different embed URL formats
        let finalEmbedUrl = data.embed_url;
        
        // * FALLBACK: Convert SeekStreaming URL to MonsterMunchers embed URL
        if (data.embed_url.includes('seekstreaming.com/v/')) {
          const fileCode = data.embed_url.split('/v/')[1];
          finalEmbedUrl = `https://monstermunchers.embedseek.xyz/#${fileCode}`;
          
          if (process.env.NODE_ENV === 'development') {
            console.log(`🔄 FALLBACK: Converting SeekStreaming URL to MonsterMunchers embed`);
            console.log(`   Original: ${data.embed_url}`);
            console.log(`   Converted: ${finalEmbedUrl}`);
          }
        }
        
        // * Check if the final URL is a valid MonsterMunchers embed
        const isMonsterMunchersEmbed = finalEmbedUrl.includes('monstermunchers.embedseek.xyz') ||
                                      finalEmbedUrl.includes('monstermunchers.xyz') ||
                                      finalEmbedUrl.includes('embedseek.xyz');
        
        if (process.env.NODE_ENV === 'development') {
          console.log(`🔍 URL Validation for S${season}E${episode}:`);
          console.log(`   Final URL: ${finalEmbedUrl}`);
          console.log(`   Contains monstermunchers.embedseek.xyz: ${finalEmbedUrl.includes('monstermunchers.embedseek.xyz')}`);
          console.log(`   Contains monstermunchers.xyz: ${finalEmbedUrl.includes('monstermunchers.xyz')}`);
          console.log(`   Contains embedseek.xyz: ${finalEmbedUrl.includes('embedseek.xyz')}`);
          console.log(`   Is MonsterMunchers embed: ${isMonsterMunchersEmbed}`);
        }
        
        if (isMonsterMunchersEmbed) {
          if (process.env.NODE_ENV === 'development') {
            console.log(`🏠 MonsterMunchers embed URL confirmed: ${finalEmbedUrl}`);
          }
          
          return {
            name: 'monstermunchers-filemoon',
            url: finalEmbedUrl,
            provider: 'MonsterMunchers (Premium HD)',
            quality: data.quality || 'HD',
            video_id: data.id,
            completed_at: data.completed_at,
            file_size_mb: data.file_size_mb
          };
        } else {
          if (process.env.NODE_ENV === 'development') {
            console.log(`⚠️ FileMoon: S${season}E${episode} exists but points to external service, not MonsterMunchers hosted`);
          }
          return null;
        }
      }
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`⚠️ FileMoon: S${season}E${episode} for TMDB ${tmdbId} not found in library`);
      }
      return null;
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.log(`⚠️ FileMoon series source check failed:`, error);
      }
      return null;
    }
  },
  
  /**
   * Get all available movies with pagination
   * Uses /public/movies endpoint
   */
  async getAllMovies(page: number = 1, limit: number = 20): Promise<{ movies: FileMoonMovie[]; total: number; page: number; totalPages: number }> {
    try {
      const response = await fetch(`${PUBLIC_API_BASE}/movies?page=${page}&limit=${limit}`);
      if (!response.ok) {
        return { movies: [], total: 0, page: 1, totalPages: 0 };
      }
      const data = await response.json();
      return {
        movies: data.movies || [],
        total: data.total || 0,
        page: data.page || 1,
        totalPages: data.totalPages || 0
      };
    } catch (error) {
      console.warn('FileMoon getAllMovies failed:', error);
      return { movies: [], total: 0, page: 1, totalPages: 0 };
    }
  },
  
  /**
   * Get all available TV shows with pagination
   * Uses /public/shows endpoint - gives poster images, seasons, episodes
   */
  async getAllShows(page: number = 1, limit: number = 20): Promise<{ shows: any[]; total: number; page: number; totalPages: number }> {
    try {
      const response = await fetch(`${PUBLIC_API_BASE}/shows?page=${page}&limit=${limit}`);
      if (!response.ok) {
        return { shows: [], total: 0, page: 1, totalPages: 0 };
      }
      const data = await response.json();
      return {
        shows: data.shows || data.series || [],
        total: data.total || 0,
        page: data.page || 1,
        totalPages: data.totalPages || 0
      };
    } catch (error) {
      console.warn('FileMoon getAllShows failed:', error);
      return { shows: [], total: 0, page: 1, totalPages: 0 };
    }
  },
  
  /**
   * Check if API is online
   * Tests by fetching the movies endpoint
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${PUBLIC_API_BASE}/movies?page=1&limit=1`, {
        signal: AbortSignal.timeout(3000)
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  },
  
  /**
   * Get specific show details with all seasons and episodes
   * Uses /public/shows/{tmdb_id} endpoint
   */
  async getShowDetails(tmdbId: number | string): Promise<any | null> {
    try {
      const response = await fetch(`${PUBLIC_API_BASE}/shows/${tmdbId}`);
      if (!response.ok) return null;
      const data = await response.json();
      return data;
    } catch (error) {
      console.warn('FileMoon getShowDetails failed:', error);
      return null;
    }
  }
};

export default filemoonIntegrationService;
